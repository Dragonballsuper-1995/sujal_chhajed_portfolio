import React, { useEffect, useRef, useState } from 'react';

interface CustomCursorProps {
  /**
   * Forces a high-contrast cursor style (no blend mode).
   * Useful on semi-transparent backdrops where `mix-blend-difference` can vanish.
   */
  highContrast?: boolean;
}

const PRELOADER_COMPLETE_EVENT = 'sujal:preloader-complete';
const SETTLE_EPSILON_SQ = 0.0625; // 0.25px squared
const FOLLOW_RESPONSE = 0.35; // per 16.67ms frame

const CustomCursor: React.FC<CustomCursorProps> = ({ highContrast = false }) => {
  const cursorRef = useRef<HTMLDivElement>(null);
  const followerRef = useRef<HTMLDivElement>(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);

  const isVisibleRef = useRef(false);
  const isHoveringRef = useRef(false);
  const isClickedRef = useRef(false);

  const blendModeClass = highContrast ? 'mix-blend-normal' : 'mix-blend-difference';
  const strokeClass = highContrast ? 'bg-neo-black' : 'bg-white';
  const ringBorderClass = highContrast ? 'border-neo-black' : 'border-white';
  const ringHoverBgClass = highContrast ? 'bg-neo-black/10' : 'bg-white/10';

  // React to DevTools device toggles / pointer changes.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const mql = window.matchMedia('(hover: hover) and (pointer: fine)');
    const apply = () => setIsEnabled(mql.matches);
    apply();

    const onChange = () => apply();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Toggle native cursor hiding only when the custom cursor is active.
    document.body.classList.toggle('has-custom-cursor', isEnabled);

    if (!isEnabled) {
      isVisibleRef.current = false;
      isHoveringRef.current = false;
      isClickedRef.current = false;
      setIsVisible(false);
      setIsHovering(false);
      setIsClicked(false);
      return;
    }

    let mouseX = -1000;
    let mouseY = -1000;
    let ringX = -1000;
    let ringY = -1000;
    let hasPointer = false;
    let isDirty = false;
    let rafId: number | null = null;
    let lastTime = 0;

    const isPaused = () =>
      document.hidden ||
      document.documentElement.dataset.preloading === 'true' ||
      document.body.style.overflow === 'hidden';

    const cancelPendingFrame = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = 0;
    };

    const setVisibleIfChanged = (next: boolean) => {
      if (isVisibleRef.current === next) return;
      isVisibleRef.current = next;
      setIsVisible(next);
    };

    const setHoveringIfChanged = (next: boolean) => {
      if (isHoveringRef.current === next) return;
      isHoveringRef.current = next;
      setIsHovering(next);
    };

    const setClickedIfChanged = (next: boolean) => {
      if (isClickedRef.current === next) return;
      isClickedRef.current = next;
      setIsClicked(next);
    };

    const renderCursor = (now: number) => {
      rafId = null;

      if (isPaused()) {
        lastTime = 0;
        return;
      }

      const dt = lastTime > 0 ? Math.min(50, Math.max(1, now - lastTime)) : 16.67;
      lastTime = now;

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0)`;
      }

      const dx = mouseX - ringX;
      const dy = mouseY - ringY;
      const distSq = dx * dx + dy * dy;

      if (distSq <= SETTLE_EPSILON_SQ) {
        ringX = mouseX;
        ringY = mouseY;
        isDirty = false;
        lastTime = 0;
      } else {
        const lerp = 1 - Math.pow(1 - FOLLOW_RESPONSE, dt / 16.67);
        ringX += dx * lerp;
        ringY += dy * lerp;
        isDirty = true;
      }

      if (followerRef.current) {
        followerRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }

      if (isDirty) {
        rafId = requestAnimationFrame(renderCursor);
      }
    };

    const scheduleFrame = () => {
      if (rafId !== null || isPaused()) return;
      rafId = requestAnimationFrame(renderCursor);
    };

    // Direct DOM updates for position with dirty-flag one-shot rAF
    const moveCursor = (e: MouseEvent) => {
      setVisibleIfChanged(true);
      mouseX = e.clientX;
      mouseY = e.clientY;

      // Snap ring on first pointer sighting so it doesn't fly in from (-1000, -1000)
      if (!hasPointer) {
        hasPointer = true;
        ringX = mouseX;
        ringY = mouseY;
      }

      isDirty = true;
      scheduleFrame();
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof Element)) {
        setHoveringIfChanged(false);
        return;
      }
      const isInteractive =
        target.matches('a, button, input, textarea, [role="button"], select') ||
        target.closest('a, button, input, textarea, [role="button"], select');

      setHoveringIfChanged(!!isInteractive);
    };

    const handleMouseDown = () => setClickedIfChanged(true);
    const handleMouseUp = () => setClickedIfChanged(false);
    const handleMouseLeave = () => setVisibleIfChanged(false);
    const handleMouseEnter = () => setVisibleIfChanged(true);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        cancelPendingFrame();
      } else if (isDirty && hasPointer) {
        scheduleFrame();
      }
    };

    const handlePreloaderComplete = () => {
      if (isDirty && hasPointer) {
        scheduleFrame();
      }
    };

    window.addEventListener('mousemove', moveCursor, { passive: true });
    window.addEventListener('mouseover', handleMouseOver, { passive: true });
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener(PRELOADER_COMPLETE_EVENT, handlePreloaderComplete);

    return () => {
      window.removeEventListener('mousemove', moveCursor);
      window.removeEventListener('mouseover', handleMouseOver);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener(PRELOADER_COMPLETE_EVENT, handlePreloaderComplete);
      document.body.classList.remove('has-custom-cursor');
      cancelPendingFrame();
    };
  }, [isEnabled]);

  if (!isEnabled) return null;

  return (
    <>
      {/* Inner Crosshair Cursor */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className={`fixed top-0 left-0 z-[100000] pointer-events-none ${blendModeClass}`}
        style={{ transform: 'translate3d(-1000px, -1000px, 0)' }}
      >
        <div
          className={`
            w-6 h-6 -ml-3 -mt-3 relative
            transition-[transform,opacity] duration-300 ease-out
            ${!isVisible ? 'opacity-0' : 'opacity-100'}
            ${isHovering ? 'scale-150 rotate-90' : 'scale-100'}
            ${isClicked ? 'scale-75' : ''}
          `}
        >
          <div className={`absolute top-1/2 left-0 w-full h-[2px] -translate-y-1/2 ${strokeClass}`} />
          <div className={`absolute top-1/2 left-0 w-full h-[2px] -translate-y-1/2 rotate-90 ${strokeClass}`} />
        </div>
      </div>

      {/* Outer Ring Follower (GPU scale only, fixed dimensions) */}
      <div
        ref={followerRef}
        aria-hidden="true"
        className={`fixed top-0 left-0 z-[99999] pointer-events-none ${blendModeClass}`}
        style={{ transform: 'translate3d(-1000px, -1000px, 0)' }}
      >
        <div
          className={`
            w-12 h-12 -ml-6 -mt-6
            border-2 ${ringBorderClass}
            rounded-full
            transition-[transform,opacity] duration-150 ease-out
            ${!isVisible ? 'opacity-0' : 'opacity-100'}
            ${isHovering ? ringHoverBgClass : ''}
            ${isClicked ? 'scale-75' : isHovering ? 'scale-[1.3333]' : 'scale-100'}
          `}
        />
      </div>
    </>
  );
};

export default React.memo(CustomCursor);
