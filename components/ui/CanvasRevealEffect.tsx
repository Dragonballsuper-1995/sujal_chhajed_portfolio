import React, { useRef, useEffect } from 'react';

interface CanvasRevealEffectProps {
  animationSpeed?: number;
  opacities?: number[];
  colors?: number[][];
  containerClassName?: string;
  dotSize?: number;
  showGradient?: boolean;
  enabled?: boolean;
}

const CanvasRevealEffect: React.FC<CanvasRevealEffectProps> = ({
  animationSpeed = 3,
  opacities = [0.3, 0.3, 0.3, 0.5, 0.5, 0.5, 0.8, 0.8, 0.8, 1],
  colors = [[0, 255, 255]],
  containerClassName,
  dotSize = 3,
  showGradient = true,
  enabled = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const randomsRef = useRef<Float32Array | null>(null);
  const sizeRef = useRef<{ width: number; height: number; cols: number; rows: number }>({
    width: 0,
    height: 0,
    cols: 0,
    rows: 0,
  });

  // Effect 1: Initialization and Resize Listener
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const gap = dotSize * 4;

    const initDots = (c: number, r: number, w: number, h: number) => {
      const total = c * r;
      const cx = w / 2;
      const cy = h / 2;
      const newPhases = new Float32Array(total);

      for (let j = 0; j < r; j++) {
        const y = j * gap;
        const dy = y - cy;
        const dySq = dy * dy;
        const rowOffset = j * c;
        for (let i = 0; i < c; i++) {
          const index = rowOffset + i;
          if (index >= total) break;

          const x = i * gap;
          const dx = x - cx;
          const dist = Math.sqrt(dx * dx + dySq);

          const randomShift = Math.random() * Math.PI * 2;
          const radialOffset = -dist / 35;
          newPhases[index] = randomShift + radialOffset;
        }
      }
      randomsRef.current = newPhases;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;

      const rect = parent.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      // Use setTransform so repeated resizes never compound ctx.scale
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const cols = Math.ceil(width / gap);
      const rows = Math.ceil(height / gap);
      sizeRef.current = { width, height, cols, rows };

      initDots(cols, rows, width, height);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    return () => {
      window.removeEventListener('resize', resize);
    };
  }, [dotSize]);

  // Effect 2: Animation Loop with reused typed-array opacity buckets (zero per-frame allocations)
  useEffect(() => {
    if (!enabled) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const baseColor = colors[0] || [0, 255, 255];
    const [r, g, b] = baseColor;

    // Precompute unique positive opacity buckets and index lookup table
    const uniqueOpacityValues: number[] = [];
    const fillStyles: string[] = [];
    const opacityToBucket = new Int32Array(opacities.length);
    for (let i = 0; i < opacities.length; i++) {
      const op = opacities[i];
      if (op <= 0) {
        opacityToBucket[i] = -1;
        continue;
      }
      let bIdx = uniqueOpacityValues.indexOf(op);
      if (bIdx === -1) {
        bIdx = uniqueOpacityValues.length;
        uniqueOpacityValues.push(op);
        fillStyles.push(`rgba(${r}, ${g}, ${b}, ${op})`);
      }
      opacityToBucket[i] = bIdx;
    }

    const bucketCount = uniqueOpacityValues.length;
    const bucketCounts = new Int32Array(bucketCount);
    let bucketCapacity = 0;
    let bucketX: Float32Array[] = [];
    let bucketY: Float32Array[] = [];

    const ensureBucketCapacity = (needed: number) => {
      if (needed <= bucketCapacity) return;
      bucketCapacity = needed;
      bucketX = new Array(bucketCount);
      bucketY = new Array(bucketCount);
      for (let k = 0; k < bucketCount; k++) {
        bucketX[k] = new Float32Array(needed);
        bucketY[k] = new Float32Array(needed);
      }
    };

    const gap = dotSize * 4;
    const halfGapMinusHalfDot = gap / 2 - dotSize / 2;
    const maxOpacityIdx = opacities.length - 1;
    let animationFrameId: number | null = null;
    let time = 0;

    const draw = () => {
      animationFrameId = null;
      if (document.hidden) return;

      const { width, height, cols, rows } = sizeRef.current;
      const phases = randomsRef.current;

      if (!phases || width === 0 || height === 0 || bucketCount === 0) {
        animationFrameId = requestAnimationFrame(draw);
        return;
      }

      const total = cols * rows;
      ensureBucketCapacity(total);
      bucketCounts.fill(0);

      time += animationSpeed * 0.01;
      ctx.clearRect(0, 0, width, height);

      for (let j = 0; j < rows; j++) {
        const py = j * gap + halfGapMinusHalfDot;
        const rowOffset = j * cols;
        for (let i = 0; i < cols; i++) {
          const index = rowOffset + i;
          if (index >= phases.length) continue;

          const normalized = (Math.sin(time + phases[index]) + 1) * 0.5;
          const opacityIndex = Math.floor(normalized * maxOpacityIdx);
          const bIdx = opacityToBucket[opacityIndex];
          if (bIdx < 0) continue;

          const count = bucketCounts[bIdx];
          bucketX[bIdx][count] = i * gap + halfGapMinusHalfDot;
          bucketY[bIdx][count] = py;
          bucketCounts[bIdx] = count + 1;
        }
      }

      for (let k = 0; k < bucketCount; k++) {
        const count = bucketCounts[k];
        if (count === 0) continue;

        const xs = bucketX[k];
        const ys = bucketY[k];
        ctx.fillStyle = fillStyles[k];
        ctx.beginPath();
        for (let m = 0; m < count; m++) {
          ctx.rect(xs[m], ys[m], dotSize, dotSize);
        }
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(draw);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
      } else if (animationFrameId === null) {
        animationFrameId = requestAnimationFrame(draw);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    animationFrameId = requestAnimationFrame(draw);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [enabled, animationSpeed, colors, opacities, dotSize]);

  return (
    <div className={`h-full w-full relative bg-transparent ${containerClassName}`}>
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      {showGradient && (
        <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent dark:from-black/50 dark:to-transparent pointer-events-none" />
      )}
    </div>
  );
};

export default React.memo(CanvasRevealEffect);
