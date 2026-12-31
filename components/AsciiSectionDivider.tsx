import React, { useRef, useEffect, useState } from 'react';

interface AsciiSectionDividerProps {
  sectionNumber?: string;
  sectionTitle?: string;
  targetSectionId?: string;
  onChipClick?: () => void;
  className?: string;
}

const PRELOADER_COMPLETE_EVENT = 'sujal:preloader-complete';
const DIVIDER_HIGHLIGHT_EVENT = 'sujal:divider-highlight';
const AUTO_HOVER_DURATION_MS = 1300;
const SEAM_HEIGHT = 16; // 16px slim seam line

// ── Website Brand Colors Palette ─────────────────────────────────────────────
const BRAND_COLORS = [
  '#FFDE59', // Neo-Yellow
  '#FF66C4', // Neo-Pink
  '#7ED957', // Neo-Green
  '#5CE1E6', // Neo-Cyan / Blue
  '#8C52FF', // Neo-Purple
  '#FF914D', // Neo-Orange
];

const INTERACTIVE_CHARS = ['┼', '═', '─', '░', '▒', '▓', 'λ', '0', '1', '§', 'θ', 'σ', '#', '+', '★', '▲'];

/**
 * AsciiSectionDivider (Finalized: Original Punchy Sticker Baseline + Synchronized Seam Wave)
 *
 * Edge-to-edge 16px interactive ASCII canvas seam that scrambles in brand colors on cursor proximity,
 * with speed-synchronized outward wave on chip click (matching the background matrix wave speed)
 * and adjacent seam scramble on chip hover.
 */
export const AsciiSectionDivider: React.FC<AsciiSectionDividerProps> = ({
  sectionNumber = '01',
  sectionTitle = 'SECTION',
  targetSectionId,
  onChipClick,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mouseXRef = useRef<number>(-999);
  const isHoveredRef = useRef(false);
  const isChipHoveredRef = useRef(false);
  const autoHoverRef = useRef(false);
  const autoHoverTimerRef = useRef<number | null>(null);
  const [isAutoHovered, setIsAutoHovered] = useState(false);
  const isInViewRef = useRef(false);
  const clickWaveRef = useRef<{ active: boolean; startTime: number }>({
    active: false,
    startTime: 0,
  });

  const requestRenderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let cssWidth = 0;
    let cachedRect: DOMRect | null = null;

    const isPaused = () =>
      document.hidden ||
      !isInViewRef.current ||
      document.documentElement.dataset.preloading === 'true';

    const cancelFrame = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    const updateRectAndSize = () => {
      const rect = canvas.getBoundingClientRect();
      cachedRect = rect;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      cssWidth = rect.width;

      const targetW = Math.max(1, Math.floor(cssWidth * dpr));
      const targetH = Math.max(1, Math.floor(SEAM_HEIGHT * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const render = () => {
      rafId = null;

      if (cssWidth === 0 || isPaused()) return;

      const width = cssWidth;
      const height = SEAM_HEIGHT;

      ctx.fillStyle = '#08080C';
      ctx.fillRect(0, 0, width, height);

      const cellW = 12;
      const cols = Math.floor(width / cellW);
      ctx.font = 'bold 9px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const now = performance.now();
      const mouseX = mouseXRef.current;
      const interactionRadius = 75;
      const centerX = width / 2;

      const viewportH = window.innerHeight || 900;
      const matrixSpeed = (Math.max(width, viewportH) * 0.95) / 900;

      let waveRadius = 0;
      let waveProgress = 0;
      const isClickWaveActive = clickWaveRef.current.active;

      if (isClickWaveActive) {
        const elapsed = now - clickWaveRef.current.startTime;
        waveRadius = elapsed * matrixSpeed;
        waveProgress = Math.min(1, waveRadius / (width / 2));

        if (waveRadius > width / 2 + 80) {
          clickWaveRef.current.active = false;
        }
      }

      const isChipHoverActive = isChipHoveredRef.current || autoHoverRef.current;

      for (let c = 0; c < cols; c++) {
        const x = c * cellW + cellW / 2;
        const distToMouse = Math.abs(x - mouseX);
        const distFromCenter = Math.abs(x - centerX);

        let isExcited = isHoveredRef.current && distToMouse < interactionRadius;
        let excitationFactor = isExcited ? 1 - distToMouse / interactionRadius : 0;

        if (isChipHoverActive) {
          const chipActivationRadius = 150;
          if (distFromCenter < chipActivationRadius) {
            const factor = 1 - distFromCenter / chipActivationRadius;
            if (factor > excitationFactor) {
              isExcited = true;
              excitationFactor = factor;
            }
          }
        }

        if (isClickWaveActive) {
          const distFromWaveFront = Math.abs(distFromCenter - waveRadius);
          const waveBand = 65;
          if (distFromWaveFront < waveBand) {
            const factor = (1 - distFromWaveFront / waveBand) * (1 - waveProgress * 0.35);
            if (factor > excitationFactor) {
              isExcited = true;
              excitationFactor = factor;
            }
          }
        }

        if (isExcited) {
          const charIdx = (c + Math.floor(now * 0.045)) % INTERACTIVE_CHARS.length;
          const colorIdx =
            (c * 2 + Math.floor(now * 0.007) + Math.floor(excitationFactor * 4)) % BRAND_COLORS.length;
          ctx.fillStyle = BRAND_COLORS[colorIdx];
          ctx.fillText(INTERACTIVE_CHARS[charIdx], x, height / 2);
        } else {
          const sym = c % 4 === 0 ? '┼' : '─';
          ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
          ctx.fillText(sym, x, height / 2);
        }
      }

      if (
        (isHoveredRef.current ||
          isChipHoveredRef.current ||
          autoHoverRef.current ||
          clickWaveRef.current.active) &&
        !isPaused()
      ) {
        rafId = requestAnimationFrame(render);
      }
    };

    const scheduleRender = () => {
      if (rafId !== null || isPaused()) return;
      rafId = requestAnimationFrame(render);
    };

    requestRenderRef.current = scheduleRender;

    updateRectAndSize();

    const handleResize = () => {
      updateRectAndSize();
      if (!isPaused()) scheduleRender();
    };

    const handleMouseEnter = () => {
      isHoveredRef.current = true;
      cachedRect = canvas.getBoundingClientRect();
      scheduleRender();
    };

    const handleMouseLeave = () => {
      isHoveredRef.current = false;
      mouseXRef.current = -999;
      scheduleRender();
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!cachedRect) return;
      mouseXRef.current = e.clientX - cachedRect.left;
      scheduleRender();
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        cancelFrame();
      } else if (isInViewRef.current) {
        scheduleRender();
      }
    };

    const handlePreloaderComplete = () => {
      if (isInViewRef.current && !document.hidden) {
        updateRectAndSize();
        scheduleRender();
      }
    };

    const el = containerRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visibleNow = !!entry?.isIntersecting;
        isInViewRef.current = visibleNow;

        if (!visibleNow) {
          cancelFrame();
          return;
        }

        updateRectAndSize();
        scheduleRender();
      },
      { threshold: 0 }
    );

    if (el) {
      observer.observe(el);
      el.addEventListener('mouseenter', handleMouseEnter);
      el.addEventListener('mouseleave', handleMouseLeave);
      el.addEventListener('mousemove', handleMouseMove, { passive: true });
    }

    const handleDividerHighlight = (e: Event) => {
      const detail = (e as CustomEvent<{ sectionId?: string }>).detail;
      if (!targetSectionId || detail?.sectionId !== targetSectionId) return;

      if (autoHoverTimerRef.current !== null) {
        window.clearTimeout(autoHoverTimerRef.current);
      }

      const rect = el?.getBoundingClientRect();
      if (rect && rect.bottom > 0 && rect.top < window.innerHeight) {
        isInViewRef.current = true;
      }

      autoHoverRef.current = true;
      setIsAutoHovered(true);
      updateRectAndSize();
      scheduleRender();

      autoHoverTimerRef.current = window.setTimeout(() => {
        autoHoverTimerRef.current = null;
        autoHoverRef.current = false;
        setIsAutoHovered(false);
        // Repaint one clean frame so the seam settles back to static ─┼─
        scheduleRender();
      }, AUTO_HOVER_DURATION_MS);
    };

    window.addEventListener('resize', handleResize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener(PRELOADER_COMPLETE_EVENT, handlePreloaderComplete);
    window.addEventListener(DIVIDER_HIGHLIGHT_EVENT, handleDividerHighlight);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener(PRELOADER_COMPLETE_EVENT, handlePreloaderComplete);
      window.removeEventListener(DIVIDER_HIGHLIGHT_EVENT, handleDividerHighlight);
      if (autoHoverTimerRef.current !== null) {
        window.clearTimeout(autoHoverTimerRef.current);
        autoHoverTimerRef.current = null;
      }
      if (el) {
        el.removeEventListener('mouseenter', handleMouseEnter);
        el.removeEventListener('mouseleave', handleMouseLeave);
        el.removeEventListener('mousemove', handleMouseMove);
      }
      requestRenderRef.current = null;
      cancelFrame();
    };
  }, [targetSectionId]);

  const handleChipMouseEnter = () => {
    isChipHoveredRef.current = true;
    requestRenderRef.current?.();
  };

  const handleChipMouseLeave = () => {
    isChipHoveredRef.current = false;
    requestRenderRef.current?.();
  };

  const handleChipClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    clickWaveRef.current = {
      active: true,
      startTime: performance.now(),
    };
    requestRenderRef.current?.();

    if (onChipClick) {
      onChipClick();
    } else if (targetSectionId) {
      const el = document.getElementById(targetSectionId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  return (
    <div
      ref={containerRef}
      data-section-divider={targetSectionId}
      className={`w-full relative flex items-center justify-center cursor-crosshair py-3.5 select-none ${className}`}
      aria-hidden="true"
    >
      {/* 16px slim interactive seam line */}
      <div className="w-full h-4 bg-[#08080C] border-y border-black overflow-hidden relative">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* ── Finalized Original Punchy Sticker Baseline ─────────────────── */}
      <div
        onClick={handleChipClick}
        onMouseEnter={handleChipMouseEnter}
        onMouseLeave={handleChipMouseLeave}
        className={`absolute z-10 flex items-stretch border-2 border-black overflow-hidden transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[5px_5px_0px_0px_#000000] cursor-pointer ${
          isAutoHovered
            ? '-translate-y-0.5 shadow-[5px_5px_0px_0px_#000000]'
            : 'shadow-[4px_4px_0px_0px_#000000]'
        }`}
        title={`Navigate to ${sectionTitle}`}
      >
        <div className="bg-black text-[#FFDE59] px-2.5 py-1 font-mono text-xs font-black flex items-center border-r-2 border-black">
          #{sectionNumber}
        </div>
        <div className="bg-[#FFDE59] text-black px-3.5 py-1 font-mono text-xs font-black uppercase tracking-wider flex items-center gap-2">
          <span>{sectionTitle}</span>
          <span className="text-black/60 text-[9px] font-mono">.SYS</span>
        </div>
      </div>
    </div>
  );
};

export default AsciiSectionDivider;
