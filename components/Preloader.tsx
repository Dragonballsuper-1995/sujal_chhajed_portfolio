import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { SujalWordmark } from './SujalWordmark';

gsap.registerPlugin(CustomEase);
CustomEase.create('hop', '0.75, 0, 0.075, 1');

export const PRELOADER_COMPLETE_EVENT = 'sujal:preloader-complete';

interface PreloaderProps {
  /** ID of the navbar SujalWordmark SVG to FLIP-dock onto */
  targetLogoId?: string;
  /** Optional callback fired the instant the loader hands off */
  onComplete?: () => void;
}

const INITIAL_PROGRESS_PCT = 4.8;

const getLoaderSteps = (): number[] => {
  const count = Math.random() < 0.5 ? 3 : 4;
  const stops: number[] = [];
  for (let i = 0; i < count - 1; i++) {
    const min = Math.round(((i + 0.35) / count) * 90);
    const max = Math.round(((i + 0.85) / count) * 92);
    const val = Math.floor(min + Math.random() * Math.max(4, max - min));
    stops.push(Math.min(95, Math.max(8, val)));
  }
  stops.sort((a, b) => a - b);
  stops.push(100);
  return stops;
};

const renderMaskedWords = (text: string) =>
  text.split(/\s+/).map((word, idx) => (
    <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-bottom mr-[0.3em] last:mr-0">
      <span className="preloader-bar-word inline-block">{word}</span>
    </span>
  ));

const emitPreloaderComplete = () => {
  delete document.documentElement.dataset.preloading;
  window.dispatchEvent(new CustomEvent(PRELOADER_COMPLETE_EVENT));
};

export const Preloader: React.FC<PreloaderProps> = ({
  targetLogoId = 'nav-sujal-wordmark',
  onComplete,
}) => {
  const [done, setDone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const barOuterRef = useRef<HTMLDivElement>(null);
  const barMaskRef = useRef<HTMLDivElement>(null);
  const barContentRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const topMetaRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const inkLayerRef = useRef<HTMLDivElement>(null);
  const whiteLayerRef = useRef<HTMLDivElement>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const root = rootRef.current;
    const barOuter = barOuterRef.current;
    const barMask = barMaskRef.current;
    const barContent = barContentRef.current;
    const counter = counterRef.current;
    const topMeta = topMetaRef.current;
    const logoWrap = logoWrapRef.current;
    const inkLayer = inkLayerRef.current;
    const whiteLayer = whiteLayerRef.current;

    if (
      !root ||
      !barOuter ||
      !barMask ||
      !barContent ||
      !counter ||
      !topMeta ||
      !logoWrap ||
      !inkLayer ||
      !whiteLayer
    ) {
      return;
    }

    // Respect prefers-reduced-motion: skip curtain/FLIP immediately
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const targetSvg = document.getElementById(targetLogoId);
      if (targetSvg) gsap.set(targetSvg, { opacity: 1 });
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      emitPreloaderComplete();
      setDone(true);
      onCompleteRef.current?.();
      return;
    }

    // Lock scroll & signal background canvases immediately (before waiting for fonts)
    document.documentElement.dataset.preloading = 'true';
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    // Set initial bar transform purely via GSAP (never mix inline CSS translate3d with GSAP xPercent)
    gsap.set(barMask, { x: 0, xPercent: INITIAL_PROGRESS_PCT - 100, force3D: true });
    gsap.set(barContent, { x: 0, xPercent: 100 - INITIAL_PROGRESS_PCT, force3D: true });
    gsap.set(barOuter, { opacity: 1 });

    let tl: gsap.core.Timeline | null = null;
    let targetSvg: HTMLElement | null = null;
    let fontTimeoutId: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    const start = () => {
      if (cancelled) return;

      targetSvg = document.getElementById(targetLogoId);
      const curtainCols = root.querySelectorAll('.preloader-col');
      const whiteLetters = whiteLayer.querySelectorAll('.preloader-letter, .preloader-letter-accent');
      const barWords = barContent.querySelectorAll('.preloader-bar-word');

      if (window.scrollY !== 0) window.scrollTo(0, 0);
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';

      gsap.set(curtainCols, { yPercent: 0, force3D: true });
      gsap.set(barOuter, { opacity: 1 });
      gsap.set(barMask, { x: 0, xPercent: INITIAL_PROGRESS_PCT - 100, force3D: true });
      gsap.set(barContent, { x: 0, xPercent: 100 - INITIAL_PROGRESS_PCT, force3D: true });
      gsap.set(logoWrap, { x: 0, y: 0, scale: 1, opacity: 0, overflow: 'hidden', force3D: true });

      const barRect = barOuter.getBoundingClientRect();
      const logoRect = logoWrap.getBoundingClientRect();
      const dstRect = targetSvg?.getBoundingClientRect();

      const startX = barRect.left + (barRect.width - logoRect.width) / 2;
      const startY = barRect.top - logoRect.height - 12;

      const dockScale = dstRect ? dstRect.height / Math.max(1, logoRect.height) : 0.16;
      const dockX = dstRect ? dstRect.left : 24;
      const dockY = dstRect ? dstRect.top : 20;

      gsap.set(topMeta, { opacity: 1, y: 0, force3D: true });
      gsap.set(inkLayer, { opacity: 0 });
      gsap.set(whiteLayer, { opacity: 1 });
      gsap.set(whiteLetters, {
        yPercent: 125,
        skewX: -6,
        transformBox: 'fill-box',
        transformOrigin: 'center bottom',
      });
      gsap.set(logoWrap, { x: startX, y: startY, scale: 1, opacity: 1, force3D: true });
      gsap.set(barWords, { yPercent: 115, force3D: true });
      gsap.set(counter, { yPercent: 0, opacity: 1, force3D: true });
      if (targetSvg) gsap.set(targetSvg, { opacity: 0 });

      const progressState = { value: 0 };
      let lastRounded = 0;
      counter.textContent = '0%';

      const steps = getLoaderSteps();
      tl = gsap.timeline({ delay: 0.18 });

      // 1. Stepped 0% -> 100% Neo-Yellow bar wipe using pure counter-translated GPU transforms
      steps.forEach((target, idx) => {
        const visualPct = Math.max(INITIAL_PROGRESS_PCT, target);
        const pos = idx === 0 ? '+=0' : '+=0.09';

        tl!.to(
          progressState,
          {
            value: target,
            duration: 0.42,
            ease: 'hop',
            onUpdate: () => {
              const rounded = Math.round(progressState.value);
              if (rounded !== lastRounded) {
                lastRounded = rounded;
                counter.textContent = `${rounded}%`;
              }
            },
          },
          pos
        );
        tl!.to(
          barMask,
          { x: 0, xPercent: visualPct - 100, duration: 0.42, ease: 'hop', force3D: true },
          '<'
        );
        tl!.to(
          barContent,
          { x: 0, xPercent: 100 - visualPct, duration: 0.42, ease: 'hop', force3D: true },
          '<'
        );
      });

      // 2. Counter exits cleanly upward after brief beat at 100%
      tl.to(counter, { yPercent: -125, duration: 0.34, ease: 'power3.inOut', force3D: true }, '+=0.14');

      // 3. Oversized SUJAL. SVG wordmark & bar text rise simultaneously
      tl.to(
        whiteLetters,
        { yPercent: 0, skewX: 0, duration: 0.65, stagger: 0.045, ease: 'power3.out', force3D: true },
        '-=0.16'
      );
      tl.to(
        barWords,
        { yPercent: 0, duration: 0.58, stagger: 0.035, ease: 'power3.out', force3D: true },
        '<'
      );

      // 4. Horizontal L->R flush-wipe (transform only) + 5-col shutter peel + 1:1 FLIP flight
      tl.addLabel('flight', '+=0.2');

      // Remove overflow-hidden clip mask penalty once letters have finished entering
      tl.set(logoWrap, { overflow: 'visible' }, 'flight');

      tl.to(topMeta, { opacity: 0, y: -12, duration: 0.28, ease: 'power2.out', force3D: true }, 'flight');

      tl.to(
        barWords,
        { yPercent: 125, duration: 0.26, stagger: 0.018, ease: 'power3.in', force3D: true },
        'flight'
      );

      tl.to(
        barMask,
        { x: 0, xPercent: 100, duration: 0.56, ease: 'hop', force3D: true },
        'flight+=0.06'
      );
      tl.to(
        barContent,
        { x: 0, xPercent: -100, duration: 0.56, ease: 'hop', force3D: true },
        'flight+=0.06'
      );

      tl.to(barOuter, { opacity: 0, duration: 0.14, ease: 'none' }, 'flight+=0.54');

      tl.to(
        curtainCols,
        { yPercent: -104, duration: 1.08, stagger: 0.055, ease: 'hop', force3D: true },
        'flight+=0.14'
      );

      tl.to(
        logoWrap,
        { x: dockX, y: dockY, scale: dockScale, duration: 1.38, ease: 'hop', force3D: true },
        'flight'
      );

      // Crossfade white wordmark layer out via GPU opacity over ink layer (zero SVG fill repaint)
      tl.set(inkLayer, { opacity: 1 }, 'flight+=0.56');
      tl.to(whiteLayer, { opacity: 0, duration: 0.4, ease: 'power2.inOut' }, 'flight+=0.56');

      // Synchronous 0ms handoff onto navbar SVG
      tl.call(
        () => {
          if (targetSvg) gsap.set(targetSvg, { opacity: 1 });
          document.body.style.overflow = '';
          document.documentElement.style.overflow = '';
          emitPreloaderComplete();
          setDone(true);
          onCompleteRef.current?.();
        },
        undefined,
        'flight+=1.39'
      );
    };

    const fontReady = document.fonts
      ? Promise.race([
          document.fonts.ready,
          new Promise<void>((resolve) => {
            fontTimeoutId = setTimeout(resolve, 300);
          }),
        ])
      : Promise.resolve();

    fontReady.then(start);

    return () => {
      cancelled = true;
      if (fontTimeoutId !== null) clearTimeout(fontTimeoutId);
      tl?.kill();
      if (targetSvg) gsap.set(targetSvg, { opacity: 1 });
      delete document.documentElement.dataset.preloading;
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [targetLogoId]);

  if (done) return null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-[100] overflow-hidden"
      aria-label="Loading Sujal Chhajed Portfolio"
    >
      {/* Layer 1A: Seamless 5-Column Shutter Curtain (composited dot-grid layer, zero background-attachment: fixed repaints) */}
      <div className="fixed inset-0 z-[4] grid grid-cols-5 pointer-events-none" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="preloader-col relative h-full overflow-hidden will-change-transform"
            style={{
              width: 'calc(100% + 2px)',
              marginLeft: '-1px',
              backgroundColor: '#050505',
              backfaceVisibility: 'hidden',
            }}
          >
            <div
              className="absolute inset-y-0 pointer-events-none"
              style={{
                left: `calc(${-i} * (100% - 2px) + 1px)`,
                width: 'calc(500% - 10px)',
                backgroundImage: 'radial-gradient(rgba(255, 222, 89, 0.14) 1.5px, transparent 1.5px)',
                backgroundSize: '28px 28px',
              }}
            />
            <span
              className="absolute inset-x-0 bottom-0 h-1"
              style={{ backgroundColor: i % 2 === 0 ? '#FFDE59' : '#FF66C4' }}
            />
          </div>
        ))}
      </div>

      {/* Layer 1B: Top Meta + Bottom-Pinned Neo-Yellow Progress Bar (transform-only mask, zero clip-path / CSS-var layout thrash) */}
      <div className="fixed inset-0 z-[8] flex flex-col justify-between p-[1.15rem] pointer-events-none">
        <div
          ref={topMetaRef}
          className="flex items-center justify-between font-mono text-[0.72rem] font-bold uppercase tracking-[0.08em] text-[#FAF8F5]/55 will-change-[transform,opacity]"
        >
          <span className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 bg-neo-green border border-black" />
            SUJAL.SYS // INITIALIZING
          </span>
          <span>VIT CHENNAI &apos;26</span>
        </div>

        <div
          ref={barOuterRef}
          className="relative w-full h-[calc(2.35rem+4px)] overflow-hidden opacity-0 will-change-[opacity]"
        >
          <div
            ref={barMaskRef}
            className="absolute inset-0 overflow-hidden will-change-transform"
          >
            <div
              ref={barContentRef}
              className="relative w-full h-full will-change-transform"
            >
              {/* Solid Neo-Pink offset shadow layer (matches 4px 4px 0 #FF66C4, no box-shadow repaint) */}
              <div
                className="absolute top-[4px] left-[4px] right-0 bottom-0 bg-neo-pink pointer-events-none"
                aria-hidden="true"
              />
              {/* Main Neo-Yellow progress bar face */}
              <div className="relative w-[calc(100%-4px)] h-[2.35rem] bg-neo-yellow text-ink border-2 border-black grid grid-cols-2 md:grid-cols-3 items-center px-3.5 overflow-hidden">
                <div className="flex items-center justify-start font-mono text-[0.7rem] md:text-[0.76rem] font-bold uppercase tracking-[0.04em]">
                  {renderMaskedWords('AI/ML & Full-Stack')}
                </div>
                <div className="hidden md:flex items-center justify-center font-mono text-[0.76rem] font-bold uppercase tracking-[0.04em]">
                  {renderMaskedWords('About · Skills · Projects')}
                </div>
                <div className="flex items-center justify-end font-mono text-[0.7rem] md:text-[0.76rem] font-bold uppercase tracking-[0.04em]">
                  {renderMaskedWords('Building AI That Ships.')}
                </div>
              </div>
            </div>

            {/* Leading-edge counter locked to barMask's right edge — zero left/CSS-var updates */}
            <div
              className="absolute top-0 right-[calc(0.6rem+4px)] h-[2.35rem] flex items-center pointer-events-none z-[4]"
              aria-hidden="true"
            >
              <span className="inline-block overflow-hidden leading-none">
                <span
                  ref={counterRef}
                  className="inline-block font-mono text-[0.82rem] font-bold tabular-nums text-ink will-change-transform"
                >
                  0%
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Layer 2: Decoupled Dual-Layer Wordmark for GPU-Only 1:1 FLIP Dock & Crossfade */}
      <div
        ref={logoWrapRef}
        className="fixed left-0 top-0 z-[15] overflow-hidden leading-none pointer-events-none will-change-transform"
        style={{
          width: 'min(calc(100vw - 2.3rem), calc(21vh * 1030 / 170))',
          aspectRatio: '1030 / 170',
          opacity: 0,
          transformOrigin: 'left top',
          backfaceVisibility: 'hidden',
        }}
      >
        {/* Base ink layer (#050505) — revealed behind white layer right before flight crossfade */}
        <div ref={inkLayerRef} className="w-full h-full opacity-0" aria-hidden="true">
          <SujalWordmark
            className="block w-full h-auto aspect-[1030/170]"
            letterFill="#050505"
            accentFill="#FF66C4"
            ariaHidden
          />
        </div>

        {/* Top white layer (#FAF8F5) — animates rise stagger + fades opacity over ink layer */}
        <div ref={whiteLayerRef} className="absolute inset-0 will-change-[opacity]">
          <SujalWordmark
            className="block w-full h-auto aspect-[1030/170]"
            letterClassName="preloader-letter"
            accentClassName="preloader-letter-accent"
            letterFill="#FAF8F5"
            accentFill="#FF66C4"
            ariaLabel="SUJAL."
          />
        </div>
      </div>
    </div>
  );
};

export default Preloader;
