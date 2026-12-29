import React, { useEffect, useRef } from 'react';

// Finalized background mode: Pure ASCII Matrix
export type BackgroundMode = 'ascii-matrix';

interface BackgroundGridProps {
  className?: string;
}

const PRELOADER_COMPLETE_EVENT = 'sujal:preloader-complete';
const GRID_SPACE = 50; // Airy, spacious 50px pitch
const HOVER_RADIUS = 160;
const HOVER_RADIUS_SQ = HOVER_RADIUS * HOVER_RADIUS;
const RING_THICKNESS = 75;
const THROTTLE_MS = 12;

const MATRIX_GLYPHS = [
  '0', '1', 'λ', '∂', '∑', '∇', '∫', '≈', 'W', 'b',
  'x', 'σ', 'μ', '0x', 'FF', '7F', 'AI', '::', '->', 'θ'
];

const MATRIX_BRAND_COLORS = [
  '255, 222, 89',  // Neo-Yellow #FFDE59
  '255, 102, 196', // Neo-Pink #FF66C4
  '126, 217, 87',  // Neo-Green #7ED957
  '92, 225, 230',  // Neo-Cyan #5CE1E6
  '140, 82, 255',  // Neo-Purple #8C52FF
  '255, 145, 77',  // Neo-Orange #FF914D
];

interface ActiveRippleWave {
  x: number;
  y: number;
  startTime: number;
  maxRadius: number;
  duration: number;
}

export const BackgroundGrid: React.FC<BackgroundGridProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const coarseMql = window.matchMedia('(pointer: coarse)');
    let isCoarsePointer = coarseMql.matches;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Offscreen cache for static ambient glyphs (rebuilt only on resize, theme change, or font load)
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d');
    if (!offCtx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let offsetX = 0;
    let offsetY = 0;
    let cols = 0;
    let rows = 0;
    let cachedIsDark = document.documentElement.classList.contains('dark');
    let cacheValid = false;
    let hasStarted = false;
    let cancelled = false;

    const mouse = { x: -1000, y: -1000 };
    let isMouseInWindow = false;
    let rafId: number | null = null;
    let frameRequested = false;
    let idleId: number | null = null;
    let timeoutId: number | null = null;

    let handleMouseMove: ((e: MouseEvent) => void) | null = null;
    let handleMouseLeave: (() => void) | null = null;
    let handleMouseEnter: (() => void) | null = null;

    const activeWaves: ActiveRippleWave[] = [];

    const isPaused = () =>
      document.hidden ||
      document.documentElement.dataset.preloading === 'true' ||
      document.body.style.overflow === 'hidden';

    const cancelScheduledDraw = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      frameRequested = false;
    };

    const rebuildAmbientCache = () => {
      cachedIsDark = document.documentElement.classList.contains('dark');
      const baseAlpha = cachedIsDark ? 0.08 : 0.09;

      offCanvas.width = Math.max(1, Math.floor(width * dpr));
      offCanvas.height = Math.max(1, Math.floor(height * dpr));
      offCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      offCtx.clearRect(0, 0, width, height);

      offCtx.font = '11px "Space Mono", monospace';
      offCtx.textAlign = 'center';
      offCtx.textBaseline = 'middle';

      const glyphCount = MATRIX_GLYPHS.length;
      const colorCount = MATRIX_BRAND_COLORS.length;

      // Batch ambient fills by brand color to minimize fillStyle assignments
      const ambientStyles = MATRIX_BRAND_COLORS.map((rgb) => `rgba(${rgb}, ${baseAlpha})`);

      for (let colorIdx = 0; colorIdx < colorCount; colorIdx++) {
        offCtx.fillStyle = ambientStyles[colorIdx];
        for (let r = 0; r <= rows; r++) {
          const y = offsetY + r * GRID_SPACE;
          for (let c = 0; c <= cols; c++) {
            if ((c * 7 + r * 11) % colorCount !== colorIdx) continue;
            const x = offsetX + c * GRID_SPACE;
            const baseIndex = (c * 13 + r * 29) % glyphCount;
            offCtx.fillText(MATRIX_GLYPHS[baseIndex], x, y);
          }
        }
      }

      cacheValid = true;
    };

    const init = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      offsetX = (width % GRID_SPACE) / 2;
      offsetY = (height % GRID_SPACE) / 2;
      cols = Math.floor(width / GRID_SPACE);
      rows = Math.floor(height / GRID_SPACE);

      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cacheValid = false;
    };

    const draw = () => {
      frameRequested = false;
      rafId = null;

      if (cancelled || !hasStarted || isPaused()) return;

      const isDark = document.documentElement.classList.contains('dark');
      if (!cacheValid || isDark !== cachedIsDark) {
        rebuildAmbientCache();
      }

      // Single GPU blit of cached static ambient grid
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(offCanvas, 0, 0, width, height);

      const now = performance.now();

      // Prune expired ripple waves before rendering active ones
      for (let i = activeWaves.length - 1; i >= 0; i--) {
        if (now - activeWaves[i].startTime > activeWaves[i].duration) {
          activeWaves.splice(i, 1);
        }
      }

      const hasHover = isMouseInWindow && mouse.x > -500 && mouse.y > -500;
      const hasWaves = activeWaves.length > 0;

      if (!hasHover && !hasWaves) {
        return;
      }

      const baseAlpha = cachedIsDark ? 0.08 : 0.09;
      const glyphCount = MATRIX_GLYPHS.length;
      const colorCount = MATRIX_BRAND_COLORS.length;
      const clearSize = GRID_SPACE - 4;
      const clearHalf = clearSize / 2;

      ctx.font = '11px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Track cells already redrawn this frame to avoid double-drawing hover/wave overlap
      let drawnStamp: Uint8Array | null = null;
      const totalCols = cols + 1;
      if (hasHover && hasWaves) {
        drawnStamp = new Uint8Array((rows + 1) * totalCols);
      }

      // 1. Dirty-cell pass: cursor hover bounding box ONLY
      if (hasHover) {
        const rMin = Math.max(0, Math.floor((mouse.y - HOVER_RADIUS - offsetY) / GRID_SPACE));
        const rMax = Math.min(rows, Math.ceil((mouse.y + HOVER_RADIUS - offsetY) / GRID_SPACE));
        const cMin = Math.max(0, Math.floor((mouse.x - HOVER_RADIUS - offsetX) / GRID_SPACE));
        const cMax = Math.min(cols, Math.ceil((mouse.x + HOVER_RADIUS - offsetX) / GRID_SPACE));

        for (let r = rMin; r <= rMax; r++) {
          const y = offsetY + r * GRID_SPACE;
          const dy = mouse.y - y;
          const dySq = dy * dy;
          if (dySq >= HOVER_RADIUS_SQ) continue;

          for (let c = cMin; c <= cMax; c++) {
            const x = offsetX + c * GRID_SPACE;
            const dx = mouse.x - x;
            const distSq = dx * dx + dySq;
            if (distSq >= HOVER_RADIUS_SQ) continue;

            const dist = Math.sqrt(distSq);
            const intensity = 1 - dist / HOVER_RADIUS;
            const alpha = baseAlpha + intensity * 0.45;
            const baseIndex = (c * 13 + r * 29) % glyphCount;
            const colorIndex = (c * 7 + r * 11) % colorCount;
            const dynamicIndex = Math.floor(baseIndex + now * 0.005 + c * 3 + r * 7) % glyphCount;

            if (drawnStamp) {
              drawnStamp[r * totalCols + c] = 1;
            }

            ctx.clearRect(x - clearHalf, y - clearHalf, clearSize, clearSize);
            ctx.fillStyle = `rgba(${MATRIX_BRAND_COLORS[colorIndex]}, ${alpha})`;
            ctx.fillText(MATRIX_GLYPHS[dynamicIndex], x, y);
          }
        }
      }

      // 2. Dirty-cell pass: ripple ring band ONLY
      if (hasWaves) {
        const waveCount = activeWaves.length;
        // Compute row bounds spanning active waves
        for (let w = 0; w < waveCount; w++) {
          const wave = activeWaves[w];
          const elapsed = now - wave.startTime;
          const progress = elapsed / wave.duration;
          const currentRadius = progress * wave.maxRadius;
          const outerR = currentRadius + RING_THICKNESS;
          const innerR = Math.max(0, currentRadius - RING_THICKNESS);
          const innerRSq = innerR * innerR;
          const outerRSq = outerR * outerR;
          const waveFade = Math.max(0, 1 - progress);
          if (waveFade <= 0.05) continue;

          const rMin = Math.max(0, Math.floor((wave.y - outerR - offsetY) / GRID_SPACE));
          const rMax = Math.min(rows, Math.ceil((wave.y + outerR - offsetY) / GRID_SPACE));

          for (let r = rMin; r <= rMax; r++) {
            const y = offsetY + r * GRID_SPACE;
            const dy = y - wave.y;
            const dySq = dy * dy;
            if (dySq > outerRSq) continue;

            const outerHalfX = Math.sqrt(outerRSq - dySq);
            const cOuterMin = Math.max(0, Math.floor((wave.x - outerHalfX - offsetX) / GRID_SPACE));
            const cOuterMax = Math.min(cols, Math.ceil((wave.x + outerHalfX - offsetX) / GRID_SPACE));

            // Skip empty hole strictly inside the ring chord when possible
            let skipStart = cOuterMax + 1;
            let skipEnd = -1;
            if (dySq < innerRSq) {
              const innerHalfX = Math.sqrt(innerRSq - dySq);
              skipStart = Math.ceil((wave.x - innerHalfX - offsetX) / GRID_SPACE) + 1;
              skipEnd = Math.floor((wave.x + innerHalfX - offsetX) / GRID_SPACE) - 1;
            }

            for (let c = cOuterMin; c <= cOuterMax; c++) {
              if (c >= skipStart && c <= skipEnd) {
                c = skipEnd;
                continue;
              }

              const stampIdx = r * totalCols + c;
              if (drawnStamp && drawnStamp[stampIdx] === 1) continue;

              const x = offsetX + c * GRID_SPACE;
              const dx = x - wave.x;
              const distToCenter = Math.sqrt(dx * dx + dySq);
              const distFromRing = Math.abs(distToCenter - currentRadius);
              if (distFromRing >= RING_THICKNESS) continue;

              const ringProximity = 1 - distFromRing / RING_THICKNESS;
              const waveIntensity = ringProximity * waveFade;
              if (waveIntensity <= 0.05) continue;

              if (drawnStamp) drawnStamp[stampIdx] = 1;

              const alpha = Math.min(0.85, baseAlpha + waveIntensity * 0.7);
              const baseIndex = (c * 13 + r * 29) % glyphCount;
              const colorIndex = (c * 7 + r * 11) % colorCount;
              const dynamicIndex = Math.floor(baseIndex + now * 0.008 + c * 3 + r * 7) % glyphCount;

              ctx.clearRect(x - clearHalf, y - clearHalf, clearSize, clearSize);
              ctx.fillStyle = `rgba(${MATRIX_BRAND_COLORS[colorIndex]}, ${alpha})`;
              ctx.fillText(MATRIX_GLYPHS[dynamicIndex], x, y);
            }
          }
        }

        // Keep animating while active waves are still propagating
        requestDraw();
      }
    };

    const requestDraw = () => {
      if (cancelled || !hasStarted || isPaused() || frameRequested) return;
      frameRequested = true;
      rafId = window.requestAnimationFrame(draw);
    };

    const startGrid = () => {
      if (cancelled || hasStarted) return;
      if (document.documentElement.dataset.preloading === 'true') return;
      hasStarted = true;
      init();
      requestDraw();
    };

    const handlePreloaderComplete = () => {
      startGrid();
    };

    const handleMatrixRipple = (e: Event) => {
      const ce = e as CustomEvent<{ x: number; y: number }>;
      if (!ce.detail || isPaused()) return;
      activeWaves.push({
        x: ce.detail.x,
        y: ce.detail.y,
        startTime: performance.now(),
        maxRadius: Math.max(width, height) * 0.95,
        duration: 900,
      });
      requestDraw();
    };

    const handleResize = () => {
      init();
      if (hasStarted) requestDraw();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        cancelScheduledDraw();
      } else if (hasStarted && (activeWaves.length > 0 || !cacheValid)) {
        requestDraw();
      }
    };

    // Rebuild ambient cache on theme class toggle (dark/light)
    const themeObserver = new MutationObserver(() => {
      const isDark = document.documentElement.classList.contains('dark');
      if (isDark !== cachedIsDark) {
        cacheValid = false;
        if (hasStarted) requestDraw();
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    // Rebuild once web fonts finish loading so Space Mono is baked into offscreen cache
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (cancelled) return;
        cacheValid = false;
        if (hasStarted) requestDraw();
      });
    }

    // Prepare canvas sizing without drawing while preloader curtain is active
    init();

    // Defer initial draw until sujal:preloader-complete or idle fallback when preloader isn't active
    window.addEventListener(PRELOADER_COMPLETE_EVENT, handlePreloaderComplete);
    if (document.documentElement.dataset.preloading !== 'true') {
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleId = win.requestIdleCallback(
          () => {
            idleId = null;
            startGrid();
          },
          { timeout: 600 }
        );
      } else {
        timeoutId = window.setTimeout(() => {
          timeoutId = null;
          startGrid();
        }, 16);
      }
    }

    window.addEventListener('canvas-matrix-ripple', handleMatrixRipple);
    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let lastMoveTime = 0;

    const bindPointerListeners = () => {
      if (handleMouseMove) window.removeEventListener('mousemove', handleMouseMove);
      if (handleMouseLeave) document.removeEventListener('mouseleave', handleMouseLeave);
      if (handleMouseEnter) document.removeEventListener('mouseenter', handleMouseEnter);
      handleMouseMove = null;
      handleMouseLeave = null;
      handleMouseEnter = null;

      if (isCoarsePointer) return;

      handleMouseMove = (e: MouseEvent) => {
        if (!hasStarted || isPaused()) return;

        const now = performance.now();
        if (now - lastMoveTime < THROTTLE_MS) return;
        lastMoveTime = now;

        mouse.x = e.clientX;
        mouse.y = e.clientY;
        isMouseInWindow = true;
        requestDraw();
      };

      handleMouseLeave = () => {
        isMouseInWindow = false;
        mouse.x = -1000;
        mouse.y = -1000;
        if (hasStarted) requestDraw();
      };

      handleMouseEnter = () => {
        isMouseInWindow = true;
      };

      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      document.addEventListener('mouseleave', handleMouseLeave);
      document.addEventListener('mouseenter', handleMouseEnter);
    };

    bindPointerListeners();

    const handlePointerModeChange = () => {
      isCoarsePointer = coarseMql.matches;
      mouse.x = -1000;
      mouse.y = -1000;
      isMouseInWindow = false;
      init();
      if (hasStarted) requestDraw();
      bindPointerListeners();
    };

    coarseMql.addEventListener('change', handlePointerModeChange);

    return () => {
      cancelled = true;
      themeObserver.disconnect();
      window.removeEventListener(PRELOADER_COMPLETE_EVENT, handlePreloaderComplete);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('canvas-matrix-ripple', handleMatrixRipple);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (handleMouseMove) window.removeEventListener('mousemove', handleMouseMove);
      if (handleMouseLeave) document.removeEventListener('mouseleave', handleMouseLeave);
      if (handleMouseEnter) document.removeEventListener('mouseenter', handleMouseEnter);
      coarseMql.removeEventListener('change', handlePointerModeChange);

      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleId);
      }
      if (timeoutId !== null) {
        window.clearTimeout(timeoutId);
      }
      cancelScheduledDraw();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none z-0 ${className}`}
      style={{
        width: '100vw',
        height: '100vh',
      }}
    />
  );
};

export default React.memo(BackgroundGrid);
