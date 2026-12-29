import React, { useRef, useEffect, useState } from 'react';
import { PERSONAL_INFO } from '../constants';

export type PhotoColorMode = 'classic' | 'chromatic' | 'photo-rgb' | 'multi-glitch';

interface AsciiPhotoProps {
  src?: string;
  alt?: string;
  isHeroFace?: boolean;
  colorMode?: PhotoColorMode;
  className?: string;
  grayscaleHero?: boolean;
}

const PRELOADER_COMPLETE_EVENT = 'sujal:preloader-complete';
const ASCII_RAMP = ' .:-=+*#%@';
const GLITCH_SYMBOLS = ['0', '1', 'λ', '§', '%', '*', '?', '#', 'θ', '+'];
const FRONTIER_PALETTE = ['#00FF7F', '#FFE600', '#FF0055', '#00E5FF'];
const BLOB_CUTOFF_SQ = 4.5; // matches exp(-distSq/(2*r^2)) closely with zero edge discontinuity
const BLOB_CUTOFF_RAD = Math.sqrt(BLOB_CUTOFF_SQ);

interface SampledCacheEntry {
  pixels: Uint8ClampedArray;
  cols: number;
  rows: number;
}

// Module-level caches so duplicate mounts never re-decode or re-sample the same image
const imagePromiseCache = new Map<string, Promise<HTMLImageElement>>();
const sampledPixelCache = new Map<string, SampledCacheEntry>();

const loadImageCached = (src: string): Promise<HTMLImageElement> => {
  const existing = imagePromiseCache.get(src);
  if (existing) return existing;

  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      imagePromiseCache.delete(src);
      reject(err);
    };
    img.src = src;
  });

  imagePromiseCache.set(src, promise);
  return promise;
};

interface BlobNode {
  baseX: number;
  baseY: number;
  curX: number;
  curY: number;
  speedX: number;
  speedY: number;
  phaseX: number;
  phaseY: number;
  radius: number;
  weight: number;
}

const createBlobSeeds = (): BlobNode[] => [
  // Blob 0: Mouse tracker / focal core
  { baseX: 0.5, baseY: 0.5, curX: 0.5, curY: 0.5, speedX: 0, speedY: 0, phaseX: 0, phaseY: 0, radius: 0.34, weight: 1.15 },
  // Blob 1: Upper-right quadrant
  { baseX: 0.70, baseY: 0.28, curX: 0.70, curY: 0.28, speedX: 0.75, speedY: 0.95, phaseX: 0.4, phaseY: 1.2, radius: 0.32, weight: 1.0 },
  // Blob 2: Middle-left quadrant
  { baseX: 0.28, baseY: 0.48, curX: 0.28, curY: 0.48, speedX: 0.85, speedY: 0.65, phaseX: 2.1, phaseY: 0.8, radius: 0.30, weight: 0.95 },
  // Blob 3: Lower-center / bottom-left
  { baseX: 0.52, baseY: 0.74, curX: 0.52, curY: 0.74, speedX: 0.65, speedY: 0.80, phaseX: 1.5, phaseY: 2.7, radius: 0.35, weight: 1.05 },
  // Blob 4: Upper-center / top
  { baseX: 0.46, baseY: 0.18, curX: 0.46, curY: 0.18, speedX: 0.90, speedY: 0.70, phaseX: 3.2, phaseY: 1.9, radius: 0.28, weight: 0.90 },
];

/**
 * Computes static opaque rgb(...) string once per cell when sampling/colorMode changes,
 * eliminating per-frame rgba(...) string allocations in the animation loop.
 */
const computeCellRgb = (
  mode: PhotoColorMode,
  r: number,
  g: number,
  b: number,
  luma: number
): string => {
  if (mode === 'chromatic') {
    if (luma < 65) {
      return luma < 38 ? 'rgb(138, 43, 226)' : 'rgb(0, 255, 127)';
    }
    if (luma < 150) {
      const yellowGlow = Math.min(255, Math.floor(luma * 1.45 + 35));
      return `rgb(255, ${yellowGlow}, 0)`;
    }
    if (luma < 210) {
      const cyanGlow = Math.min(255, Math.floor(luma * 1.1 + 40));
      return `rgb(0, ${cyanGlow}, 255)`;
    }
    return 'rgb(255, 255, 255)';
  }

  if (mode === 'photo-rgb') {
    const maxChannel = Math.max(r, g, b);
    const minChannel = Math.min(r, g, b);
    const delta = maxChannel - minChannel;
    const satBoost = delta > 15 ? 1.45 : 1.15;
    let nr = Math.min(255, Math.floor(r * satBoost * 1.25 + 10));
    let ng = Math.min(255, Math.floor(g * satBoost * 1.20 + 12));
    let nb = Math.min(255, Math.floor(b * satBoost * 1.15 + 5));

    if (nr > ng && nr > nb) {
      nr = Math.min(255, nr + 25);
      ng = Math.min(255, Math.floor(ng * 1.1));
    } else if (nb > nr && nb > ng) {
      ng = Math.min(255, ng + 20);
      nb = Math.min(255, nb + 30);
    }
    return `rgb(${nr}, ${ng}, ${nb})`;
  }

  // Default 'classic' & 'multi-glitch' interior: luminous amber-green phosphor
  const green = Math.min(255, Math.floor(luma * 1.22 + 18));
  const red = Math.min(255, Math.floor(luma * 0.96 + 10));
  const blue = Math.min(255, Math.floor(luma * 0.42 + 5));
  return `rgb(${red}, ${green}, ${blue})`;
};

export const AsciiPhoto: React.FC<AsciiPhotoProps> = ({
  src = PERSONAL_INFO.profilePic,
  alt = PERSONAL_INFO.profilePicAlt,
  isHeroFace = false,
  colorMode = 'photo-rgb',
  className = '',
  grayscaleHero = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isHoveredRef = useRef(false);
  const isInViewRef = useRef(true);
  const [imageLoaded, setImageLoaded] = useState(false);
  const imgElementRef = useRef<HTMLImageElement | null>(null);

  const mousePosRef = useRef<{ x: number; y: number }>({ x: 0.5, y: 0.5 });
  const blobsRef = useRef<BlobNode[]>(createBlobSeeds());
  const transitionProgressRef = useRef(0.0);
  const rafIdRef = useRef<number | null>(null);
  const renderLoopRef = useRef<(() => void) | null>(null);

  const gridRef = useRef<{ cols: number; rows: number }>({ cols: 48, rows: 54 });
  const sampledDataRef = useRef<Uint8ClampedArray | null>(null);
  const cellColorsRef = useRef<string[]>([]);
  const cellCharsRef = useRef<string[]>([]);
  const cellVisibleRef = useRef<Uint8Array>(new Uint8Array(0));

  // Pre-load and cache the image across duplicate mounts
  useEffect(() => {
    let active = true;
    loadImageCached(src)
      .then((img) => {
        if (!active) return;
        imgElementRef.current = img;
        setImageLoaded(true);
      })
      .catch(() => {
        // Leave imageLoaded false if network fails
      });
    return () => {
      active = false;
    };
  }, [src]);

  // Main canvas organic ASCII blob engine
  useEffect(() => {
    if (!imageLoaded || !imgElementRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // No willReadFrequently on display canvas for hardware-accelerated compositing
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Keep willReadFrequently ONLY on offscreen sampling canvas where getImageData runs
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;

    const isPaused = () =>
      document.hidden ||
      !isInViewRef.current ||
      document.documentElement.dataset.preloading === 'true';

    const buildCellLookup = (pixels: Uint8ClampedArray, sampleCols: number, sampleRows: number) => {
      const total = sampleCols * sampleRows;
      const colors = new Array<string>(total);
      const chars = new Array<string>(total);
      const visible = new Uint8Array(total);

      for (let i = 0; i < total; i++) {
        const idx = i * 4;
        const r = pixels[idx];
        const g = pixels[idx + 1];
        const b = pixels[idx + 2];
        const brightness = 0.299 * r + 0.587 * g + 0.114 * b;

        const normBright = brightness / 255;
        const boosted = Math.min(1, Math.pow(normBright, 0.80) * 1.28);
        const luma = boosted * 255;

        if (luma > 14) {
          visible[i] = 1;
          const charIdx = Math.min(ASCII_RAMP.length - 1, Math.floor(boosted * ASCII_RAMP.length));
          chars[i] = ASCII_RAMP[charIdx];
          colors[i] = computeCellRgb(colorMode, r, g, b, luma);
        } else {
          visible[i] = 0;
          chars[i] = '';
          colors[i] = '';
        }
      }

      cellColorsRef.current = colors;
      cellCharsRef.current = chars;
      cellVisibleRef.current = visible;
    };

    const syncDimensionsAndSample = () => {
      if (!containerRef.current || !canvas || !imgElementRef.current) return;
      const img = imgElementRef.current;
      const imgW = img.naturalWidth || 720;
      const imgH = img.naturalHeight || 900;

      const containerW = containerRef.current.clientWidth || 332;
      const containerH = containerRef.current.clientHeight || 371;

      if (canvas.width !== containerW || canvas.height !== containerH) {
        canvas.width = containerW;
        canvas.height = containerH;
      }

      const sampleCols = 48;
      const sampleRows = Math.max(10, Math.round(sampleCols * (containerH / containerW)));
      gridRef.current = { cols: sampleCols, rows: sampleRows };

      const targetAspect = containerW / containerH;
      const cacheKey = `${src}|${sampleCols}x${sampleRows}|${Math.round(targetAspect * 1000)}`;

      const cached = sampledPixelCache.get(cacheKey);
      if (cached) {
        sampledDataRef.current = cached.pixels;
      } else {
        const imgAspect = imgW / imgH;
        let sx = 0;
        const sy = 0;
        let sWidth = imgW;
        let sHeight = imgH;

        if (imgAspect > targetAspect) {
          sWidth = imgH * targetAspect;
          sx = (imgW - sWidth) / 2;
        } else {
          sHeight = imgW / targetAspect;
        }

        offCanvas.width = sampleCols;
        offCanvas.height = sampleRows;
        offCtx.clearRect(0, 0, sampleCols, sampleRows);
        offCtx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, sampleCols, sampleRows);

        try {
          const imgData = offCtx.getImageData(0, 0, sampleCols, sampleRows);
          sampledDataRef.current = imgData.data;
          sampledPixelCache.set(cacheKey, {
            pixels: imgData.data,
            cols: sampleCols,
            rows: sampleRows,
          });
        } catch {
          sampledDataRef.current = null;
        }
      }

      if (sampledDataRef.current) {
        buildCellLookup(sampledDataRef.current, sampleCols, sampleRows);
      }

      if (isHeroFace && !isPaused()) {
        renderStaticFlipFace();
      }
    };

    const renderStaticFlipFace = () => {
      const { width, height } = canvas;
      if (width === 0 || height === 0) return;
      const colors = cellColorsRef.current;
      const chars = cellCharsRef.current;
      const visible = cellVisibleRef.current;
      if (visible.length === 0) return;

      const { cols: sampleCols, rows: sampleRows } = gridRef.current;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#080808';
      ctx.fillRect(0, 0, width, height);

      const cellW = width / sampleCols;
      const cellH = height / sampleRows;
      ctx.font = `bold ${Math.floor(cellH * 1.05)}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (let y = 0; y < sampleRows; y++) {
        const py = y * cellH + cellH / 2;
        const rowOffset = y * sampleCols;
        for (let x = 0; x < sampleCols; x++) {
          const cellIdx = rowOffset + x;
          if (visible[cellIdx] === 0) continue;
          ctx.fillStyle = colors[cellIdx];
          ctx.fillText(chars[cellIdx], x * cellW + cellW / 2, py);
        }
      }
    };

    // Reusable per-blob frame cache to avoid allocations inside rAF
    const blobInvCutSq = new Float32Array(5);
    const blobMinU = new Float32Array(5);
    const blobMaxU = new Float32Array(5);
    const blobMinV = new Float32Array(5);
    const blobMaxV = new Float32Array(5);
    const blobEffActive = new Uint8Array(5);

    const renderBlobAscii = () => {
      rafIdRef.current = null;

      if (isPaused()) {
        return;
      }

      const { width, height } = canvas;
      if (width === 0 || height === 0) return;

      const target = isHoveredRef.current ? 1.0 : 0.0;
      const speed = isHoveredRef.current ? 0.075 : 0.055;

      if (Math.abs(transitionProgressRef.current - target) > 0.005) {
        transitionProgressRef.current += (target - transitionProgressRef.current) * speed;
      } else {
        transitionProgressRef.current = target;
      }

      const progress = transitionProgressRef.current;

      if (!isHoveredRef.current && progress <= 0.008) {
        ctx.globalAlpha = 1;
        ctx.clearRect(0, 0, width, height);
        transitionProgressRef.current = 0.0;
        return;
      }

      const colors = cellColorsRef.current;
      const chars = cellCharsRef.current;
      const visible = cellVisibleRef.current;
      if (visible.length === 0) return;

      const { cols: sampleCols, rows: sampleRows } = gridRef.current;
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, width, height);

      const cellW = width / sampleCols;
      const cellH = height / sampleRows;
      const aspect = width / height;

      ctx.font = `bold ${Math.floor(cellH * 1.05)}px "Space Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const now = performance.now();
      const t = now * 0.0016;
      const blobs = blobsRef.current;
      const blobCount = blobs.length;

      blobs[0].curX += (mousePosRef.current.x - blobs[0].curX) * 0.10;
      blobs[0].curY += (mousePosRef.current.y - blobs[0].curY) * 0.10;

      for (let k = 1; k < blobCount; k++) {
        const b = blobs[k];
        b.curX = b.baseX + 0.13 * Math.sin(t * b.speedX + b.phaseX);
        b.curY = b.baseY + 0.11 * Math.cos(t * b.speedY + b.phaseY);
      }

      // Compute per-blob bounding boxes & union box to cull empty cells outside all blobs
      let unionMinU = 1;
      let unionMaxU = 0;
      let unionMinV = 1;
      let unionMaxV = 0;
      let anyActive = false;

      for (let k = 0; k < blobCount; k++) {
        const b = blobs[k];
        const effRadius = b.radius * progress * (1.0 + 0.14 * Math.sin(t * 1.5 + k));
        if (effRadius > 0.01) {
          blobEffActive[k] = 1;
          const cutSq = effRadius * effRadius * BLOB_CUTOFF_SQ;
          blobInvCutSq[k] = 1 / cutSq;
          const halfU = effRadius * BLOB_CUTOFF_RAD;
          const halfV = halfU * aspect;
          const bMinU = b.curX - halfU;
          const bMaxU = b.curX + halfU;
          const bMinV = b.curY - halfV;
          const bMaxV = b.curY + halfV;
          blobMinU[k] = bMinU;
          blobMaxU[k] = bMaxU;
          blobMinV[k] = bMinV;
          blobMaxV[k] = bMaxV;
          if (bMinU < unionMinU) unionMinU = bMinU;
          if (bMaxU > unionMaxU) unionMaxU = bMaxU;
          if (bMinV < unionMinV) unionMinV = bMinV;
          if (bMaxV > unionMaxV) unionMaxV = bMaxV;
          anyActive = true;
        } else {
          blobEffActive[k] = 0;
        }
      }

      if (anyActive) {
        const threshold = 0.60;
        const invFeather = 1 / 0.16;
        const symTime = Math.floor(now * 0.05);
        const palTime = Math.floor(now * 0.04);
        const useChromaticFrontier = colorMode === 'multi-glitch' || colorMode === 'chromatic';
        const invAspect = 1 / aspect;
        const t25 = t * 2.5;

        const yStart = Math.max(0, Math.floor(unionMinV * sampleRows));
        const yEnd = Math.min(sampleRows - 1, Math.ceil(unionMaxV * sampleRows));
        const xStart = Math.max(0, Math.floor(unionMinU * sampleCols));
        const xEnd = Math.min(sampleCols - 1, Math.ceil(unionMaxU * sampleCols));

        const rectW = cellW + 0.5;
        const rectH = cellH + 0.5;

        for (let y = yStart; y <= yEnd; y++) {
          const v = (y + 0.5) / sampleRows;
          const py = y * cellH;
          const pyCenter = py + cellH / 2;
          const rowOffset = y * sampleCols;
          const cosNoise = 0.06 * Math.cos(y * 0.65 + t25);

          for (let x = xStart; x <= xEnd; x++) {
            const u = (x + 0.5) / sampleCols;

            // Fast quadratic metaball falloff with per-blob bbox culling (zero Math.exp)
            let potential = 0;
            for (let k = 0; k < blobCount; k++) {
              if (blobEffActive[k] === 0) continue;
              if (u < blobMinU[k] || u > blobMaxU[k] || v < blobMinV[k] || v > blobMaxV[k]) {
                continue;
              }
              const b = blobs[k];
              const dx = u - b.curX;
              const dy = (v - b.curY) * invAspect;
              const distSq = dx * dx + dy * dy;
              const q = 1 - distSq * blobInvCutSq[k];
              if (q > 0) {
                potential += b.weight * q * q;
              }
            }

            if (potential <= 0.50) continue;

            const noise = Math.sin(x * 0.65 + t25) * cosNoise;
            const totalVal = potential + noise;

            const rawAlpha = (totalVal - threshold) * invFeather;
            if (rawAlpha <= 0) continue;
            const smoothAlpha = rawAlpha > 1 ? 1 : rawAlpha;
            const cellAlpha = smoothAlpha * progress;
            if (cellAlpha <= 0.02) continue;

            const px = x * cellW;
            const pxCenter = px + cellW / 2;

            // Smooth dark backing using globalAlpha (zero rgba string allocation)
            ctx.globalAlpha = cellAlpha * 1.1 > 0.95 ? 0.95 : cellAlpha * 1.1;
            ctx.fillStyle = '#060606';
            ctx.fillRect(px, py, rectW, rectH);

            const isFrontier = totalVal < threshold + 0.12 && progress < 0.98;
            if (isFrontier) {
              const symIdx = (x * 7 + y * 13 + symTime) % GLITCH_SYMBOLS.length;
              if (useChromaticFrontier) {
                ctx.globalAlpha = 1;
                ctx.fillStyle = FRONTIER_PALETTE[(x * 3 + y * 7 + palTime) % FRONTIER_PALETTE.length];
              } else {
                ctx.globalAlpha = cellAlpha * 1.25 > 1 ? 1 : cellAlpha * 1.25;
                ctx.fillStyle = '#00FF7F';
              }
              ctx.fillText(GLITCH_SYMBOLS[symIdx], pxCenter, pyCenter);
            } else {
              const cellIdx = rowOffset + x;
              if (visible[cellIdx] === 1) {
                ctx.globalAlpha = cellAlpha * 1.2 > 1 ? 1 : cellAlpha * 1.2;
                ctx.fillStyle = colors[cellIdx];
                ctx.fillText(chars[cellIdx], pxCenter, pyCenter);
              }
            }
          }
        }

        ctx.globalAlpha = 1;
      }

      if ((isHoveredRef.current || transitionProgressRef.current > 0.008) && !isPaused()) {
        rafIdRef.current = requestAnimationFrame(renderBlobAscii);
      }
    };

    renderLoopRef.current = renderBlobAscii;

    syncDimensionsAndSample();

    const resizeObserver = new ResizeObserver(() => {
      syncDimensionsAndSample();
    });

    const container = containerRef.current;
    if (container) {
      resizeObserver.observe(container);
    }

    // Pause animation loop while off-screen
    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        const visibleNow = !!entry?.isIntersecting;
        isInViewRef.current = visibleNow;

        if (!visibleNow) {
          if (rafIdRef.current !== null) {
            cancelAnimationFrame(rafIdRef.current);
            rafIdRef.current = null;
          }
          return;
        }

        if (isHeroFace) {
          if (!isPaused()) renderStaticFlipFace();
        } else if (
          (isHoveredRef.current || transitionProgressRef.current > 0.008) &&
          !rafIdRef.current &&
          !isPaused()
        ) {
          rafIdRef.current = requestAnimationFrame(renderBlobAscii);
        }
      },
      { threshold: 0 }
    );

    if (container) {
      intersectionObserver.observe(container);
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafIdRef.current !== null) {
          cancelAnimationFrame(rafIdRef.current);
          rafIdRef.current = null;
        }
      } else if (!isHeroFace && (isHoveredRef.current || transitionProgressRef.current > 0.008) && !rafIdRef.current && !isPaused()) {
        rafIdRef.current = requestAnimationFrame(renderBlobAscii);
      }
    };

    const handlePreloaderComplete = () => {
      if (!isInViewRef.current || document.hidden) return;
      if (isHeroFace) {
        renderStaticFlipFace();
      } else if ((isHoveredRef.current || transitionProgressRef.current > 0.008) && !rafIdRef.current) {
        rafIdRef.current = requestAnimationFrame(renderBlobAscii);
      }
    };

    window.addEventListener('resize', syncDimensionsAndSample, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener(PRELOADER_COMPLETE_EVENT, handlePreloaderComplete);

    if (isHeroFace) {
      if (!isPaused()) renderStaticFlipFace();
    } else if (isHoveredRef.current && !isPaused()) {
      rafIdRef.current = requestAnimationFrame(renderBlobAscii);
    } else {
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      transitionProgressRef.current = 0.0;
    }

    return () => {
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener('resize', syncDimensionsAndSample);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener(PRELOADER_COMPLETE_EVENT, handlePreloaderComplete);
      renderLoopRef.current = null;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [imageLoaded, isHeroFace, colorMode, src]);

  const handleMouseEnter = () => {
    isHoveredRef.current = true;

    const blobs = blobsRef.current;
    for (let k = 1; k < blobs.length; k++) {
      blobs[k].phaseX = Math.random() * Math.PI * 2;
      blobs[k].phaseY = Math.random() * Math.PI * 2;
    }

    if (
      !rafIdRef.current &&
      renderLoopRef.current &&
      !isHeroFace &&
      isInViewRef.current &&
      !document.hidden &&
      document.documentElement.dataset.preloading !== 'true'
    ) {
      rafIdRef.current = requestAnimationFrame(renderLoopRef.current);
    }
  };

  const handleMouseLeave = () => {
    isHoveredRef.current = false;
    if (
      !rafIdRef.current &&
      renderLoopRef.current &&
      transitionProgressRef.current > 0.008 &&
      isInViewRef.current &&
      !document.hidden &&
      document.documentElement.dataset.preloading !== 'true'
    ) {
      rafIdRef.current = requestAnimationFrame(renderLoopRef.current);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      mousePosRef.current = { x, y };
    }
  };

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-black select-none ${className}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onMouseMove={handleMouseMove}
    >
      {/* ── Base Photograph: 100% visible, sharp, pixel-aligned ── */}
      <img
        src={src}
        alt={alt}
        width={720}
        height={900}
        decoding="async"
        className={`w-full h-full object-cover object-top transition-none ${
          isHeroFace
            ? 'opacity-0 pointer-events-none'
            : grayscaleHero
            ? 'filter grayscale contrast-115'
            : 'filter-none contrast-105'
        }`}
      />

      {/* ── Interactive ASCII Canvas Overlay ── */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-100"
      />
    </div>
  );
};

export default AsciiPhoto;
