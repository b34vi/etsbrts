import React, { useEffect, useRef, useState } from 'react';

export interface LandingCanvasCursorMetrics {
  panX: number;
  panY: number;
  canvasWidth: number;
  canvasHeight: number;
}

interface MeasuringCursorProps {
  isLanding: boolean;
  canvasMetricsRef: React.MutableRefObject<LandingCanvasCursorMetrics>;
}

const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]), textarea, select';

const CLICKABLE_SELECTOR =
  'a[href], button:not(:disabled), [role="button"], [data-canvas-item-id], [data-clickable="true"], input[type="submit"], input[type="button"], input[type="reset"]';

const READOUT_OFFSET_PX = 16;
const RIGHT_FLIP_THRESHOLD_PX = 150;
const BOTTOM_FLIP_THRESHOLD_PX = 40;

export function MeasuringCursor({
  isLanding,
  canvasMetricsRef,
}: MeasuringCursorProps) {
  const [enabled, setEnabled] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : false
  );
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const topSegRef = useRef<HTMLSpanElement>(null);
  const bottomSegRef = useRef<HTMLSpanElement>(null);
  const leftSegRef = useRef<HTMLSpanElement>(null);
  const rightSegRef = useRef<HTMLSpanElement>(null);
  const readoutRef = useRef<HTMLSpanElement>(null);

  const isLandingRef = useRef(isLanding);
  isLandingRef.current = isLanding;

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const pointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setEnabled(pointerMq.matches);
    setReducedMotion(motionMq.matches);

    const onPointerChange = (e: MediaQueryListEvent) => setEnabled(e.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    pointerMq.addEventListener('change', onPointerChange);
    motionMq.addEventListener('change', onMotionChange);
    return () => {
      pointerMq.removeEventListener('change', onPointerChange);
      motionMq.removeEventListener('change', onMotionChange);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;
    let pointerX = -9999;
    let pointerY = -9999;
    let visible = false;
    let overTextField = false;
    let overClickable = false;
    let isPressed = false;
    let lastText = '';

    const updateReadoutAndReticle = () => {
      const root = rootRef.current;
      const reticle = reticleRef.current;
      const readout = readoutRef.current;
      if (!root || !reticle || !readout) return;

      const shouldShow = visible && !overTextField;
      root.style.opacity = shouldShow ? '1' : '0';
      root.style.transform = `translate3d(${pointerX}px, ${pointerY}px, 0)`;

      const segColor = overClickable ? '#E8432E' : '#111111';
      const targetScale = overClickable && !reducedMotionRef.current ? 1.4 : 1;
      reticle.style.transform = `scale(${targetScale})`;

      const pull = isPressed && !reducedMotionRef.current ? 2.5 : 0;
      if (topSegRef.current) {
        topSegRef.current.style.backgroundColor = segColor;
        topSegRef.current.style.transform = `translate3d(0, ${pull}px, 0)`;
      }
      if (bottomSegRef.current) {
        bottomSegRef.current.style.backgroundColor = segColor;
        bottomSegRef.current.style.transform = `translate3d(0, ${-pull}px, 0)`;
      }
      if (leftSegRef.current) {
        leftSegRef.current.style.backgroundColor = segColor;
        leftSegRef.current.style.transform = `translate3d(${pull}px, 0, 0)`;
      }
      if (rightSegRef.current) {
        rightSegRef.current.style.backgroundColor = segColor;
        rightSegRef.current.style.transform = `translate3d(${-pull}px, 0, 0)`;
      }

      if (!shouldShow) return;

      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      let xCm = 0;
      let yCm = 0;

      if (isLandingRef.current) {
        const metrics = canvasMetricsRef.current;
        const safeW = Math.max(1, metrics.canvasWidth);
        const safeH = Math.max(1, metrics.canvasHeight);
        const canvasX = pointerX + metrics.panX;
        const canvasY = pointerY + metrics.panY;
        xCm = Math.round((canvasX / safeW) * 600);
        yCm = Math.round((canvasY / safeH) * 400);
      } else {
        xCm = Math.round((pointerX / vw) * 200);
        yCm = Math.round(((pointerY + window.scrollY) / vw) * 200);
      }

      const nextText = `X ${xCm} CM / Y ${yCm} CM`;
      if (nextText !== lastText) {
        lastText = nextText;
        readout.textContent = nextText;
      }

      readout.style.color = overClickable
        ? 'rgba(232, 67, 46, 0.55)'
        : 'rgba(17, 17, 17, 0.55)';

      // South-east of crosshair (16px right, 16px down), flipping left if within 150px of right edge
      // and above if within 40px of bottom edge
      const readoutW = readout.offsetWidth || 100;
      const readoutH = readout.offsetHeight || 10;
      const flipLeft = vw - pointerX <= RIGHT_FLIP_THRESHOLD_PX;
      const flipAbove = vh - pointerY <= BOTTOM_FLIP_THRESHOLD_PX;

      const offsetX = flipLeft
        ? Math.max(8 - Math.round(pointerX), -(READOUT_OFFSET_PX + readoutW))
        : READOUT_OFFSET_PX;
      const offsetY = flipAbove
        ? -(READOUT_OFFSET_PX + readoutH)
        : READOUT_OFFSET_PX;

      readout.style.textAlign = flipLeft ? 'right' : 'left';
      readout.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0)`;
    };

    const inspectElementAtPointer = (target: EventTarget | null) => {
      let el: Element | null = target instanceof Element ? target : null;
      if (!el && visible && pointerX >= 0 && pointerY >= 0) {
        el = document.elementFromPoint(pointerX, pointerY);
      }
      if (!el) {
        overTextField = false;
        overClickable = false;
        return;
      }
      overTextField = Boolean(el.closest(TEXT_INPUT_SELECTOR));
      overClickable = !overTextField && Boolean(el.closest(CLICKABLE_SELECTOR));
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        visible = false;
        overTextField = false;
        overClickable = false;
        return;
      }
      pointerX = e.clientX;
      pointerY = e.clientY;
      visible = true;
      inspectElementAtPointer(e.target);
    };

    const handlePointerOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      visible = true;
      inspectElementAtPointer(e.target);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        visible = false;
        isPressed = false;
        return;
      }
      if (e.button === 0) {
        pointerX = e.clientX;
        pointerY = e.clientY;
        isPressed = true;
        inspectElementAtPointer(e.target);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      isPressed = false;
      inspectElementAtPointer(e.target);
    };

    const handleMouseLeaveWindow = () => {
      visible = false;
      isPressed = false;
      overClickable = false;
      overTextField = false;
    };

    const handleWindowBlur = () => {
      visible = false;
      isPressed = false;
      overClickable = false;
      overTextField = false;
    };

    const handleScroll = () => {
      if (visible) {
        inspectElementAtPointer(null);
      }
    };

    const tick = () => {
      if (visible) {
        const hit = document.elementFromPoint(pointerX, pointerY);
        if (hit) {
          overTextField = Boolean(hit.closest(TEXT_INPUT_SELECTOR));
          overClickable = !overTextField && Boolean(hit.closest(CLICKABLE_SELECTOR));
        }
      }
      updateReadoutAndReticle();
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerover', handlePointerOver, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('pointercancel', handlePointerUp, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeaveWindow);
    window.addEventListener('blur', handleWindowBlur);

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerover', handlePointerOver);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('scroll', handleScroll);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeaveWindow);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [enabled, canvasMetricsRef]);

  if (!enabled) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      style={{
        opacity: 0,
        transform: 'translate3d(-9999px, -9999px, 0)',
        transition: reducedMotion ? 'none' : 'opacity 150ms ease-out',
      }}
      className="pointer-events-none fixed top-0 left-0 z-[9999] select-none"
    >
      {/* 4 x 10px 1px line segments around a 6px center gap */}
      <div
        ref={reticleRef}
        style={{
          transformOrigin: '0 0',
          transition: reducedMotion ? 'none' : 'transform 150ms ease-out',
        }}
        className="relative w-0 h-0"
      >
        <span
          ref={topSegRef}
          style={{
            left: '-0.5px',
            top: '-13px',
            width: '1px',
            height: '10px',
            transition: reducedMotion
              ? 'none'
              : 'transform 120ms cubic-bezier(0.34, 1.56, 0.64, 1), background-color 150ms ease-out',
          }}
          className="absolute bg-[#111111]"
        />
        <span
          ref={bottomSegRef}
          style={{
            left: '-0.5px',
            top: '3px',
            width: '1px',
            height: '10px',
            transition: reducedMotion
              ? 'none'
              : 'transform 120ms cubic-bezier(0.34, 1.56, 0.64, 1), background-color 150ms ease-out',
          }}
          className="absolute bg-[#111111]"
        />
        <span
          ref={leftSegRef}
          style={{
            left: '-13px',
            top: '-0.5px',
            width: '10px',
            height: '1px',
            transition: reducedMotion
              ? 'none'
              : 'transform 120ms cubic-bezier(0.34, 1.56, 0.64, 1), background-color 150ms ease-out',
          }}
          className="absolute bg-[#111111]"
        />
        <span
          ref={rightSegRef}
          style={{
            left: '3px',
            top: '-0.5px',
            width: '10px',
            height: '1px',
            transition: reducedMotion
              ? 'none'
              : 'transform 120ms cubic-bezier(0.34, 1.56, 0.64, 1), background-color 150ms ease-out',
          }}
          className="absolute bg-[#111111]"
        />
      </div>

      {/* Plain live CM readout south-east of crosshair (flips left/above near right/bottom edges) */}
      <span
        ref={readoutRef}
        style={{
          color: 'rgba(17, 17, 17, 0.55)',
          transition: reducedMotion ? 'none' : 'color 150ms ease-out',
          transform: 'translate3d(16px, 16px, 0)',
        }}
        className="pointer-events-none absolute top-0 left-0 whitespace-nowrap font-mono uppercase tracking-[0.04em] text-[10px] leading-none"
      >
        X 0 CM / Y 0 CM
      </span>
    </div>
  );
}
