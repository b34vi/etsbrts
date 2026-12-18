import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { EXHIBITION_ITEMS, ExhibitionItem } from '../data/items';
import { ITEM_HOVER_MAP } from '../data/hover';
import { thumbs } from '../data/imageMap';
import { generateScatteredLayout, PlacedItem, TitleBoxDimensions } from '../utils/layout';
import { ItemVisual } from './ItemVisual';
import { MiniMap } from './MiniMap';
import { LandingCanvasCursorMetrics } from './MeasuringCursor';
import { useHeadingFontLoaded } from '../hooks/useHeadingFont';

interface ExhibitionCanvasProps {
  sessionSeed: number;
  selectedItem: ExhibitionItem | null;
  onSelectItem: (item: ExhibitionItem) => void;
  onResolvedSeed?: (seed: number) => void;
  cursorMetricsRef?: React.MutableRefObject<LandingCanvasCursorMetrics>;
}

interface CanvasItemProps {
  placed: PlacedItem;
  canvasWidth: number;
  reducedMotion: boolean;
  supportsHover: boolean;
  isHovered: boolean;
  isPopupOpen: boolean;
  onPointerHoverEnter: (id: string) => void;
  onPointerHoverLeave: (id: string) => void;
  onSelect: (item: ExhibitionItem) => void;
}

const DRAG_TAP_THRESHOLD_PX = 8;
const INERTIA_FRICTION_PER_FRAME = 0.92;
const HOVER_REPLAY_COOLDOWN_MS = 1200;

const CanvasItem = React.memo(function CanvasItem({
  placed,
  canvasWidth,
  reducedMotion,
  supportsHover,
  isHovered,
  isPopupOpen,
  onPointerHoverEnter,
  onPointerHoverLeave,
  onSelect,
}: CanvasItemProps) {
  const { item, x, y, width, height } = placed;
  const placeTagOnLeft = x + width > canvasWidth * 0.72;
  const hoverSpec = ITEM_HOVER_MAP[item.id];
  const animRef = useRef<HTMLDivElement>(null);
  const prevHoverActiveRef = useRef(false);
  const lastAnimationPlayTimeRef = useRef(0);
  const returnTimerRef = useRef<number | null>(null);
  const [shinePlayKey, setShinePlayKey] = useState(0);

  const hoverActive = supportsHover && !isPopupOpen && isHovered;

  useLayoutEffect(() => {
    const el = animRef.current;
    if (!el) return;

    if (returnTimerRef.current !== null) {
      window.clearTimeout(returnTimerRef.current);
      returnTimerRef.current = null;
    }

    const wasHovered = prevHoverActiveRef.current;
    prevHoverActiveRef.current = hoverActive;

    if (!supportsHover) {
      el.style.animation = 'none';
      el.style.transition = 'none';
      el.style.transform = '';
      el.style.filter = '';
      return;
    }

    // While popup is open, clear any running hover animation behind it immediately
    if (isPopupOpen) {
      el.style.animation = 'none';
      el.style.transition = 'none';
      el.style.transform = '';
      el.style.filter = '';
      return;
    }

    if (hoverActive) {
      if (reducedMotion || !hoverSpec) {
        el.style.animation = 'none';
        el.style.transition = 'none';
        el.style.transformOrigin = '50% 50%';
        el.style.transform = 'scale(1.04)';
        el.style.filter = '';
        return;
      }

      if (!wasHovered) {
        const now = performance.now();
        const withinCooldown = now - lastAnimationPlayTimeRef.current < HOVER_REPLAY_COOLDOWN_MS;
        const isLoopingGlow = hoverSpec.iterationCount === 'infinite';

        if (!withinCooldown || isLoopingGlow) {
          if (!withinCooldown) {
            lastAnimationPlayTimeRef.current = now;
          }
          el.style.transition = 'none';
          el.style.transform = '';
          el.style.filter = '';
          el.style.transformOrigin = hoverSpec.transformOrigin;
          el.style.animation = 'none';
          void el.offsetWidth;
          el.style.animation = `${hoverSpec.animationName} ${hoverSpec.durationMs}ms ${hoverSpec.timingFunction} ${hoverSpec.iterationCount} forwards`;
          if (hoverSpec.hasShineSweep) {
            setShinePlayKey((k) => k + 1);
          }
        } else {
          // Re-entered within 1.2s cooldown: settle smoothly to scale 1.04 without replaying keyframes
          el.style.animation = 'none';
          el.style.transformOrigin = hoverSpec.transformOrigin;
          el.style.transition = 'transform 200ms ease-out';
          el.style.transform = 'scale(1.04)';
          el.style.filter = '';
        }
      }
      return;
    }

    if (wasHovered) {
      if (reducedMotion) {
        el.style.animation = 'none';
        el.style.transition = 'none';
        el.style.transform = '';
        el.style.filter = '';
        return;
      }

      // Freeze exact mid-animation transform & filter, then ease smoothly back to rest in 200ms
      const cs = window.getComputedStyle(el);
      const currentTransform = cs.transform && cs.transform !== 'none' ? cs.transform : 'scale(1)';
      const currentFilter = cs.filter && cs.filter !== 'none' ? cs.filter : 'brightness(1) saturate(1)';

      el.style.animation = 'none';
      el.style.transition = 'none';
      el.style.transformOrigin = hoverSpec?.transformOrigin ?? '50% 50%';
      el.style.transform = currentTransform;
      el.style.filter = currentFilter;
      void el.offsetWidth;

      el.style.transition = 'transform 200ms ease-out, filter 200ms ease-out';
      el.style.transform = 'scale(1)';
      el.style.filter = 'brightness(1) saturate(1)';

      returnTimerRef.current = window.setTimeout(() => {
        if (!animRef.current) return;
        animRef.current.style.transition = '';
        animRef.current.style.transform = '';
        animRef.current.style.filter = '';
        returnTimerRef.current = null;
      }, 210);
    }
  }, [hoverActive, supportsHover, reducedMotion, isPopupOpen, hoverSpec]);

  useEffect(() => {
    return () => {
      if (returnTimerRef.current !== null) {
        window.clearTimeout(returnTimerRef.current);
      }
    };
  }, []);

  const mirrorThumb = hoverSpec?.hasShineSweep ? thumbs[item.id] : undefined;

  return (
    <div
      data-canvas-item-id={item.id}
      onPointerEnter={(e) => {
        if (supportsHover && e.pointerType !== 'touch' && !isPopupOpen) {
          onPointerHoverEnter(item.id);
        }
      }}
      onPointerLeave={(e) => {
        if (supportsHover && e.pointerType !== 'touch') {
          onPointerHoverLeave(item.id);
        }
      }}
      style={{
        left: `${x}px`,
        top: `${y}px`,
        width: `${width}px`,
        height: `${height}px`,
      }}
      className={`absolute ${hoverActive ? 'z-20' : 'z-10'}`}
    >
      <button
        type="button"
        onClick={(e) => {
          // Keyboard Enter/Space fires click with detail === 0; pointer taps are handled in onPointerUp after 8px drag check
          if (e.detail === 0) {
            onSelect(item);
          }
        }}
        aria-label={`${item.name.toUpperCase()}, ${item.price}`}
        className="group relative w-full h-full block cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
      >
        <div ref={animRef} className="relative w-full h-full will-change-transform">
          <ItemVisual id={item.id} name={item.name} />

          {/* Diagonal 45% white shine sweep masked to spiky-mirror's own alpha */}
          {mirrorThumb && hoverActive && !reducedMotion && shinePlayKey > 0 && (
            <div
              key={shinePlayKey}
              aria-hidden="true"
              style={{
                maskImage: `url("${mirrorThumb}")`,
                WebkitMaskImage: `url("${mirrorThumb}")`,
                maskSize: 'contain',
                WebkitMaskSize: 'contain',
                maskPosition: 'center',
                WebkitMaskPosition: 'center',
                maskRepeat: 'no-repeat',
                WebkitMaskRepeat: 'no-repeat',
              }}
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <div
                style={{
                  background:
                    'linear-gradient(120deg, transparent 28%, rgba(255, 255, 255, 0.45) 50%, transparent 72%)',
                  animation: 'hover-spiky-shine 700ms ease-out forwards',
                }}
                className="w-full h-full will-change-transform"
              />
            </div>
          )}
        </div>

        {/* Hover name tag in Courier Prime, ALL CAPS, 12px, 1px ink border (hover devices only) */}
        {supportsHover && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 -translate-y-1/2 z-20 w-max max-w-[240px] border border-[#111111] bg-[#FFE14D] px-2.5 py-1.5 font-mono uppercase tracking-[0.04em] text-[12px] leading-[1.3] text-[#111111] text-left ${
              placeTagOnLeft ? 'right-full mr-3' : 'left-full ml-3'
            } ${hoverActive ? 'opacity-100' : 'opacity-0'}`}
          >
            {item.name}
          </span>
        )}
      </button>
    </div>
  );
});

export function ExhibitionCanvas({
  sessionSeed,
  selectedItem,
  onSelectItem,
  onResolvedSeed,
  cursorMetricsRef,
}: ExhibitionCanvasProps) {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1440,
    height: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const [supportsHover, setSupportsHover] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : true
  );

  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const itemsById = useMemo(
    () => new Map(EXHIBITION_ITEMS.map((item) => [item.id, item])),
    []
  );

  // Measure rendered wordmark width & height to fit 90% vw (5% margin on each side) and <= 40% vh
  const measureRef = useRef<HTMLSpanElement>(null);
  const titleGroupRef = useRef<HTMLDivElement>(null);
  const fontLoaded = useHeadingFontLoaded();

  const [wordmarkFontSize, setWordmarkFontSize] = useState(() =>
    typeof window !== 'undefined'
      ? Math.max(24, Math.floor(Math.min(window.innerWidth * 0.19, (window.innerHeight * 0.4) / 0.9)))
      : 240
  );

  const [titleBox, setTitleBox] = useState<TitleBoxDimensions>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth * 0.9 : 1296,
    height:
      typeof window !== 'undefined'
        ? Math.min(window.innerHeight * 0.4, window.innerWidth * 0.2) + 26
        : 260,
  }));

  const recomputeWordmarkAndBox = useCallback((vw: number, vh: number) => {
    const el = measureRef.current;
    if (el) {
      const measuredW = el.getBoundingClientRect().width;
      if (measuredW > 0) {
        const scaleByWidth = (vw * 0.9) * (100 / measuredW);
        const maxByHeight = (vh * 0.4) / 0.9;
        const nextSize = Math.max(24, Math.floor(Math.min(scaleByWidth, maxByHeight)));
        setWordmarkFontSize(nextSize);
      }
    }
  }, []);

  useLayoutEffect(() => {
    recomputeWordmarkAndBox(viewport.width, viewport.height);
  }, [viewport.width, viewport.height, fontLoaded, recomputeWordmarkAndBox]);

  useLayoutEffect(() => {
    const boxEl = titleGroupRef.current;
    if (!boxEl) return;
    const rect = boxEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setTitleBox((prev) =>
        Math.abs(prev.width - rect.width) > 2 || Math.abs(prev.height - rect.height) > 2
          ? { width: Math.ceil(rect.width), height: Math.ceil(rect.height) }
          : prev
      );
    }
  }, [wordmarkFontSize, fontLoaded, viewport.width, viewport.height]);

  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (active) {
          recomputeWordmarkAndBox(window.innerWidth, window.innerHeight);
        }
      });
    }
    return () => {
      active = false;
    };
  }, [recomputeWordmarkAndBox]);

  const layout = useMemo(
    () =>
      generateScatteredLayout(
        EXHIBITION_ITEMS,
        sessionSeed,
        viewport.width,
        viewport.height,
        titleBox
      ),
    [sessionSeed, viewport.width, viewport.height, titleBox]
  );

  const { items: placedItems, canvasWidth, canvasHeight, resolvedSeed } = layout;

  useEffect(() => {
    if (resolvedSeed !== sessionSeed && onResolvedSeed) {
      onResolvedSeed(resolvedSeed);
    }
  }, [resolvedSeed, sessionSeed, onResolvedSeed]);
  const maxPanX = Math.max(0, canvasWidth - viewport.width);
  const maxPanY = Math.max(0, canvasHeight - viewport.height);
  const homeX = maxPanX / 2;
  const homeY = maxPanY / 2;

  const [pan, setPan] = useState(() => ({
    x: homeX,
    y: homeY,
  }));

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const activeHoverIdRef = useRef<string | null>(null);
  const lastDesktopPointerRef = useRef<{ x: number; y: number } | null>(null);

  const panRef = useRef(pan);
  const prevMaxPanRef = useRef({ maxPanX, maxPanY });
  const velRef = useRef({ x: 0, y: 0 });
  const momentumVelRef = useRef({ x: 0, y: 0 });
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const isOverFixedUiRef = useRef(false);
  const isMiniMapDraggingRef = useRef(false);
  const easeAnimRef = useRef<{
    startX: number;
    startY: number;
    targetX: number;
    targetY: number;
    startTime: number;
    duration: number;
  } | null>(null);
  const pressedKeysRef = useRef<Set<string>>(new Set());

  const dragRef = useRef<{
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    movedDist: number;
    didDrag: boolean;
    captured: boolean;
    pressedItemId: string | null;
    samples: Array<{ vx: number; vy: number; time: number }>;
  } | null>(null);

  const isDraggingRef = useRef(false);
  const isPopupOpen = Boolean(selectedItem);
  const isPopupOpenRef = useRef(isPopupOpen);
  const reducedMotionRef = useRef(reducedMotion);
  const supportsHoverRef = useRef(supportsHover);
  const boundsRef = useRef({
    vw: viewport.width,
    vh: viewport.height,
    canvasWidth,
    canvasHeight,
    maxPanX,
    maxPanY,
    homeX,
    homeY,
  });

  const syncCursorMetrics = useCallback(
    (nextPanX: number, nextPanY: number, cw: number, ch: number) => {
      if (cursorMetricsRef) {
        cursorMetricsRef.current.panX = nextPanX;
        cursorMetricsRef.current.panY = nextPanY;
        cursorMetricsRef.current.canvasWidth = cw;
        cursorMetricsRef.current.canvasHeight = ch;
      }
    },
    [cursorMetricsRef]
  );

  const applyHoverId = useCallback((nextId: string | null) => {
    if (activeHoverIdRef.current !== nextId) {
      activeHoverIdRef.current = nextId;
      setHoveredId(nextId);
    }
  }, []);

  const handleItemPointerEnter = useCallback(
    (id: string) => {
      if (!supportsHoverRef.current || isPopupOpenRef.current) return;
      applyHoverId(id);
    },
    [applyHoverId]
  );

  const handleItemPointerLeave = useCallback(
    (id: string) => {
      if (activeHoverIdRef.current === id) {
        applyHoverId(null);
      }
    },
    [applyHoverId]
  );

  const syncHoverFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      if (!supportsHoverRef.current || isPopupOpenRef.current) return;
      if (typeof document === 'undefined') return;
      const hit = document.elementFromPoint(clientX, clientY);
      if (!hit || hit.closest('[data-fixed-ui="true"]')) {
        applyHoverId(null);
        return;
      }
      const wrapper = hit.closest('[data-canvas-item-id]');
      const nextId = wrapper ? wrapper.getAttribute('data-canvas-item-id') : null;
      applyHoverId(nextId);
    },
    [applyHoverId]
  );

  useEffect(() => {
    isPopupOpenRef.current = isPopupOpen;
    if (isPopupOpen) {
      velRef.current = { x: 0, y: 0 };
      momentumVelRef.current = { x: 0, y: 0 };
      dragRef.current = null;
      isDraggingRef.current = false;
      applyHoverId(null);
    }
  }, [isPopupOpen, applyHoverId]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    supportsHoverRef.current = supportsHover;
    if (!supportsHover) {
      pointerPosRef.current = null;
      lastDesktopPointerRef.current = null;
      applyHoverId(null);
    }
  }, [supportsHover, applyHoverId]);

  useEffect(() => {
    boundsRef.current = {
      vw: viewport.width,
      vh: viewport.height,
      canvasWidth,
      canvasHeight,
      maxPanX,
      maxPanY,
      homeX,
      homeY,
    };
    syncCursorMetrics(panRef.current.x, panRef.current.y, canvasWidth, canvasHeight);
  }, [
    viewport.width,
    viewport.height,
    canvasWidth,
    canvasHeight,
    maxPanX,
    maxPanY,
    homeX,
    homeY,
    syncCursorMetrics,
  ]);

  useEffect(() => {
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onHoverChange = (e: MediaQueryListEvent) => setSupportsHover(e.matches);
    const onMotionChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    hoverMq.addEventListener('change', onHoverChange);
    motionMq.addEventListener('change', onMotionChange);
    return () => {
      hoverMq.removeEventListener('change', onHoverChange);
      motionMq.removeEventListener('change', onMotionChange);
    };
  }, []);

  useLayoutEffect(() => {
    const prev = prevMaxPanRef.current;
    if (prev.maxPanX !== maxPanX || prev.maxPanY !== maxPanY) {
      const ratioX = prev.maxPanX > 0 ? panRef.current.x / prev.maxPanX : 0.5;
      const ratioY = prev.maxPanY > 0 ? panRef.current.y / prev.maxPanY : 0.5;
      const clampedX = Math.max(0, Math.min(maxPanX, ratioX * maxPanX));
      const clampedY = Math.max(0, Math.min(maxPanY, ratioY * maxPanY));
      prevMaxPanRef.current = { maxPanX, maxPanY };
      panRef.current = { x: clampedX, y: clampedY };
      syncCursorMetrics(clampedX, clampedY, canvasWidth, canvasHeight);
      setPan({ x: clampedX, y: clampedY });
    }
  }, [maxPanX, maxPanY, canvasWidth, canvasHeight, syncCursorMetrics]);

  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const clampPan = useCallback((x: number, y: number) => {
    const { maxPanX: mx, maxPanY: my } = boundsRef.current;
    return {
      x: Math.max(0, Math.min(mx, x)),
      y: Math.max(0, Math.min(my, y)),
    };
  }, []);

  const isPointOverFixedUi = useCallback((clientX: number, clientY: number): boolean => {
    if (typeof document === 'undefined') return false;
    const hit = document.elementFromPoint(clientX, clientY);
    return Boolean(hit && hit.closest('[data-fixed-ui="true"]'));
  }, []);

  const handleJumpTo = useCallback(
    (nextX: number, nextY: number) => {
      easeAnimRef.current = null;
      momentumVelRef.current = { x: 0, y: 0 };
      velRef.current = { x: 0, y: 0 };
      const clamped = clampPan(nextX, nextY);
      panRef.current = clamped;
      syncCursorMetrics(
        clamped.x,
        clamped.y,
        boundsRef.current.canvasWidth,
        boundsRef.current.canvasHeight
      );
      setPan(clamped);
    },
    [clampPan, syncCursorMetrics]
  );

  const handleEaseTo = useCallback(
    (nextX: number, nextY: number) => {
      momentumVelRef.current = { x: 0, y: 0 };
      velRef.current = { x: 0, y: 0 };
      const clamped = clampPan(nextX, nextY);
      if (reducedMotionRef.current) {
        easeAnimRef.current = null;
        panRef.current = clamped;
        syncCursorMetrics(
          clamped.x,
          clamped.y,
          boundsRef.current.canvasWidth,
          boundsRef.current.canvasHeight
        );
        setPan(clamped);
        return;
      }
      easeAnimRef.current = {
        startX: panRef.current.x,
        startY: panRef.current.y,
        targetX: clamped.x,
        targetY: clamped.y,
        startTime: performance.now(),
        duration: 250,
      };
    },
    [clampPan, syncCursorMetrics]
  );

  const handleMiniMapDragStateChange = useCallback(
    (isDragging: boolean, releaseMouseX?: number, releaseMouseY?: number) => {
      isMiniMapDraggingRef.current = isDragging;
      if (isDragging) {
        easeAnimRef.current = null;
        velRef.current = { x: 0, y: 0 };
        momentumVelRef.current = { x: 0, y: 0 };
      } else if (
        supportsHoverRef.current &&
        typeof releaseMouseX === 'number' &&
        typeof releaseMouseY === 'number'
      ) {
        pointerPosRef.current = { x: releaseMouseX, y: releaseMouseY };
        lastDesktopPointerRef.current = { x: releaseMouseX, y: releaseMouseY };
        isOverFixedUiRef.current = isPointOverFixedUi(releaseMouseX, releaseMouseY);
      }
    },
    [isPointOverFixedUi]
  );

  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!supportsHoverRef.current || e.pointerType === 'touch') return;

      lastDesktopPointerRef.current = { x: e.clientX, y: e.clientY };

      // Check hovered item under pointer on every pointermove (even while panning)
      if (!isPopupOpenRef.current) {
        syncHoverFromPoint(e.clientX, e.clientY);
      }

      if (isMiniMapDraggingRef.current || isDraggingRef.current) return;

      pointerPosRef.current = { x: e.clientX, y: e.clientY };
      const targetIsFixed =
        e.target instanceof Element && Boolean(e.target.closest('[data-fixed-ui="true"]'));
      isOverFixedUiRef.current =
        targetIsFixed || isPointOverFixedUi(e.clientX, e.clientY);
      if (isOverFixedUiRef.current) {
        velRef.current = { x: 0, y: 0 };
        momentumVelRef.current = { x: 0, y: 0 };
      }
    };

    const handleMouseLeave = () => {
      pointerPosRef.current = null;
      lastDesktopPointerRef.current = null;
      isOverFixedUiRef.current = false;
      applyHoverId(null);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isPopupOpenRef.current) return;
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        e.preventDefault();
        easeAnimRef.current = null;
        pressedKeysRef.current.add(e.key);
        momentumVelRef.current = { x: 0, y: 0 };
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.current.delete(e.key);
    };

    const handleBlur = () => {
      pointerPosRef.current = null;
      lastDesktopPointerRef.current = null;
      isOverFixedUiRef.current = false;
      isMiniMapDraggingRef.current = false;
      dragRef.current = null;
      isDraggingRef.current = false;
      easeAnimRef.current = null;
      pressedKeysRef.current.clear();
      velRef.current = { x: 0, y: 0 };
      momentumVelRef.current = { x: 0, y: 0 };
      applyHoverId(null);
    };

    // Every 100ms while pointer is still, re-check item under pointer in case items drifted under it while panning
    const hoverPollId = window.setInterval(() => {
      const ptr = lastDesktopPointerRef.current;
      if (!ptr || !supportsHoverRef.current || isPopupOpenRef.current) return;
      syncHoverFromPoint(ptr.x, ptr.y);
    }, 100);

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: true });
    document.documentElement.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.clearInterval(hoverPollId);
      window.removeEventListener('pointermove', handleWindowPointerMove);
      document.documentElement.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [applyHoverId, isPointOverFixedUi, syncHoverFromPoint]);

  // Frame-rate independent delta-time motion loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const DEAD_ZONE = 0.5;
    const SMOOTHING_60FPS = 0.08;
    const RETURN_TIME_CONSTANT = 2.5;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      const frameRatio = dt * 60;
      lastTime = now;

      if (!isPopupOpenRef.current && !isDraggingRef.current) {
        const {
          vw,
          vh,
          canvasWidth: cw,
          canvasHeight: ch,
          maxPanX: mx,
          maxPanY: my,
          homeX: hx,
          homeY: hy,
        } = boundsRef.current;
        const reduce = reducedMotionRef.current;
        const allowHoverPan = supportsHoverRef.current;
        const maxSpeed = 0.6 * vw;
        const slowReturnMaxSpeed = 0.14 * vw;

        const keys = pressedKeysRef.current;
        let keyX = 0;
        let keyY = 0;
        if (keys.has('ArrowLeft')) keyX -= 1;
        if (keys.has('ArrowRight')) keyX += 1;
        if (keys.has('ArrowUp')) keyY -= 1;
        if (keys.has('ArrowDown')) keyY += 1;
        const hasKeyInput = keyX !== 0 || keyY !== 0;

        if (easeAnimRef.current && !hasKeyInput && !isMiniMapDraggingRef.current) {
          const anim = easeAnimRef.current;
          const progress = Math.min(1, Math.max(0, (now - anim.startTime) / anim.duration));
          const eased = 1 - Math.pow(1 - progress, 3);
          const nextX = Math.max(
            0,
            Math.min(mx, anim.startX + (anim.targetX - anim.startX) * eased)
          );
          const nextY = Math.max(
            0,
            Math.min(my, anim.startY + (anim.targetY - anim.startY) * eased)
          );
          panRef.current = { x: nextX, y: nextY };
          syncCursorMetrics(nextX, nextY, cw, ch);
          setPan({ x: nextX, y: nextY });
          if (progress >= 1) {
            easeAnimRef.current = null;
          }
        } else if (!hasKeyInput && (isMiniMapDraggingRef.current || (allowHoverPan && isOverFixedUiRef.current))) {
          velRef.current = { x: 0, y: 0 };
          momentumVelRef.current = { x: 0, y: 0 };
        } else {
          const ptr = allowHoverPan ? pointerPosRef.current : null;
          let nx = 0;
          let ny = 0;
          let pointerInDeadZoneOrOutside = true;

          if (ptr && vw > 0 && vh > 0) {
            nx = Math.max(-1, Math.min(1, (ptr.x - vw / 2) / (vw / 2)));
            ny = Math.max(-1, Math.min(1, (ptr.y - vh / 2) / (vh / 2)));
            pointerInDeadZoneOrOutside =
              Math.abs(nx) <= DEAD_ZONE && Math.abs(ny) <= DEAD_ZONE;
          }

          if (reduce) {
            const slowSpeed = 0.08 * vw;
            let vx = 0;
            let vy = 0;

            if (hasKeyInput) {
              const kmag = Math.hypot(keyX, keyY);
              vx = (keyX / kmag) * slowSpeed;
              vy = (keyY / kmag) * slowSpeed;
            } else if (allowHoverPan && !pointerInDeadZoneOrOutside) {
              if (Math.abs(nx) > DEAD_ZONE) vx = Math.sign(nx) * slowSpeed;
              if (Math.abs(ny) > DEAD_ZONE) vy = Math.sign(ny) * slowSpeed;
              const mag = Math.hypot(vx, vy);
              if (mag > slowSpeed && mag > 0) {
                vx = (vx / mag) * slowSpeed;
                vy = (vy / mag) * slowSpeed;
              }
            }

            velRef.current.x = vx;
            velRef.current.y = vy;
            momentumVelRef.current = { x: 0, y: 0 };

            if (vx !== 0 || vy !== 0) {
              const nextX = Math.max(0, Math.min(mx, panRef.current.x + vx * dt));
              const nextY = Math.max(0, Math.min(my, panRef.current.y + vy * dt));
              if (nextX !== panRef.current.x || nextY !== panRef.current.y) {
                panRef.current = { x: nextX, y: nextY };
                syncCursorMetrics(nextX, nextY, cw, ch);
                setPan({ x: nextX, y: nextY });
              }
            }
          } else {
            let targetVx = 0;
            let targetVy = 0;

            // Friction 0.92 per 60fps frame for pointer-drag inertia
            const friction = Math.pow(INERTIA_FRICTION_PER_FRAME, frameRatio);
            momentumVelRef.current.x *= friction;
            momentumVelRef.current.y *= friction;
            if (Math.hypot(momentumVelRef.current.x, momentumVelRef.current.y) < 8) {
              momentumVelRef.current.x = 0;
              momentumVelRef.current.y = 0;
            }
            const momentumMag = Math.hypot(
              momentumVelRef.current.x,
              momentumVelRef.current.y
            );

            if (hasKeyInput) {
              const kmag = Math.hypot(keyX, keyY);
              const arrowSpeed = 0.3 * vw;
              targetVx = (keyX / kmag) * arrowSpeed;
              targetVy = (keyY / kmag) * arrowSpeed;
              velRef.current.x = targetVx;
              velRef.current.y = targetVy;
            } else if (allowHoverPan) {
              if (!pointerInDeadZoneOrOutside) {
                const tX = Math.max(
                  0,
                  Math.min(1, (Math.abs(nx) - DEAD_ZONE) / (1 - DEAD_ZONE))
                );
                const tY = Math.max(
                  0,
                  Math.min(1, (Math.abs(ny) - DEAD_ZONE) / (1 - DEAD_ZONE))
                );
                targetVx = Math.sign(nx) * maxSpeed * (tX * tX);
                targetVy = Math.sign(ny) * maxSpeed * (tY * tY);

                const mag = Math.hypot(targetVx, targetVy);
                if (mag > maxSpeed && mag > 0) {
                  targetVx = (targetVx / mag) * maxSpeed;
                  targetVy = (targetVy / mag) * maxSpeed;
                }
              } else {
                const dxHome = hx - panRef.current.x;
                const dyHome = hy - panRef.current.y;
                let retVx = dxHome / RETURN_TIME_CONSTANT;
                let retVy = dyHome / RETURN_TIME_CONSTANT;
                const retMag = Math.hypot(retVx, retVy);
                if (retMag > slowReturnMaxSpeed && retMag > 0) {
                  retVx = (retVx / retMag) * slowReturnMaxSpeed;
                  retVy = (retVy / retMag) * slowReturnMaxSpeed;
                }
                const returnWeight =
                  momentumMag > 0 ? Math.max(0, 1 - momentumMag / 120) : 1;
                targetVx = retVx * returnWeight;
                targetVy = retVy * returnWeight;
              }

              const alpha = 1 - Math.pow(1 - SMOOTHING_60FPS, frameRatio);
              velRef.current.x += (targetVx - velRef.current.x) * alpha;
              velRef.current.y += (targetVy - velRef.current.y) * alpha;

              const velMag = Math.hypot(velRef.current.x, velRef.current.y);
              if (velMag > maxSpeed && velMag > 0) {
                velRef.current.x = (velRef.current.x / velMag) * maxSpeed;
                velRef.current.y = (velRef.current.y / velMag) * maxSpeed;
              }
            } else {
              // Touch / coarse pointer: zero hover or center-pull velocity; only inertia moves it
              velRef.current.x = 0;
              velRef.current.y = 0;
            }

            const totalVx = velRef.current.x + momentumVelRef.current.x;
            const totalVy = velRef.current.y + momentumVelRef.current.y;

            if (Math.abs(totalVx) > 0.05 || Math.abs(totalVy) > 0.05) {
              const nextX = Math.max(0, Math.min(mx, panRef.current.x + totalVx * dt));
              const nextY = Math.max(0, Math.min(my, panRef.current.y + totalVy * dt));

              if (nextX === 0 || nextX === mx) momentumVelRef.current.x = 0;
              if (nextY === 0 || nextY === my) momentumVelRef.current.y = 0;

              if (nextX !== panRef.current.x || nextY !== panRef.current.y) {
                panRef.current = { x: nextX, y: nextY };
                syncCursorMetrics(nextX, nextY, cw, ch);
                setPan({ x: nextX, y: nextY });
              }
            } else if (
              allowHoverPan &&
              pointerInDeadZoneOrOutside &&
              !hasKeyInput &&
              momentumMag === 0 &&
              Math.hypot(hx - panRef.current.x, hy - panRef.current.y) < 0.75
            ) {
              if (panRef.current.x !== hx || panRef.current.y !== hy) {
                panRef.current = { x: hx, y: hy };
                syncCursorMetrics(hx, hy, cw, ch);
                setPan({ x: hx, y: hy });
              }
            }
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [syncCursorMetrics]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (selectedItem) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (dragRef.current !== null) return;
    if (e.target instanceof Element && e.target.closest('[data-fixed-ui="true"]')) {
      return;
    }

    const itemBtn =
      e.target instanceof Element ? e.target.closest('[data-canvas-item-id]') : null;
    const pressedItemId = itemBtn ? itemBtn.getAttribute('data-canvas-item-id') : null;

    easeAnimRef.current = null;
    momentumVelRef.current = { x: 0, y: 0 };
    velRef.current = { x: 0, y: 0 };
    if (e.pointerType !== 'mouse') {
      pointerPosRef.current = null;
    }
    isDraggingRef.current = true;

    dragRef.current = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: performance.now(),
      movedDist: 0,
      didDrag: false,
      captured: false,
      pressedItemId,
      samples: [],
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dx = e.clientX - drag.lastX;
    const dy = e.clientY - drag.lastY;
    const totalDist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    drag.movedDist = Math.max(drag.movedDist, totalDist);

    if (!drag.didDrag && drag.movedDist > DRAG_TAP_THRESHOLD_PX) {
      drag.didDrag = true;
      drag.pressedItemId = null;
      if (!drag.captured) {
        drag.captured = true;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore pointer capture errors on synthetic events
        }
      }
    }

    if (drag.didDrag) {
      const dt = Math.max(0.001, (now - drag.lastTime) / 1000);
      const next = clampPan(panRef.current.x - dx, panRef.current.y - dy);
      panRef.current = next;
      syncCursorMetrics(
        next.x,
        next.y,
        boundsRef.current.canvasWidth,
        boundsRef.current.canvasHeight
      );
      setPan(next);

      drag.samples.push({
        vx: -dx / dt,
        vy: -dy / dt,
        time: now,
      });
      if (drag.samples.length > 5) {
        drag.samples.shift();
      }
    }

    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastTime = now;
  };

  const finishCanvasPointer = (
    e: React.PointerEvent<HTMLDivElement>,
    cancelled: boolean
  ) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (drag.captured && e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
    }

    dragRef.current = null;
    isDraggingRef.current = false;

    if (!cancelled && !drag.didDrag && drag.pressedItemId) {
      momentumVelRef.current = { x: 0, y: 0 };
      const tapped = itemsById.get(drag.pressedItemId);
      if (tapped) {
        onSelectItem(tapped);
      }
      return;
    }

    if (cancelled || reducedMotionRef.current || !drag.didDrag) {
      momentumVelRef.current = { x: 0, y: 0 };
      return;
    }

    const now = performance.now();
    const recent = drag.samples.filter((s) => now - s.time < 90);
    if (recent.length > 0) {
      const avgVx = recent.reduce((acc, s) => acc + s.vx, 0) / recent.length;
      const avgVy = recent.reduce((acc, s) => acc + s.vy, 0) / recent.length;
      const maxMomentum = 2200;
      momentumVelRef.current = {
        x: Math.max(-maxMomentum, Math.min(maxMomentum, avgVx)),
        y: Math.max(-maxMomentum, Math.min(maxMomentum, avgVy)),
      };
    }
  };

  return (
    <div
      onPointerDown={handleCanvasPointerDown}
      onPointerMove={handleCanvasPointerMove}
      onPointerUp={(e) => finishCanvasPointer(e, false)}
      onPointerCancel={(e) => finishCanvasPointer(e, true)}
      style={{ touchAction: 'none' }}
      className="relative w-full h-[100dvh] overflow-hidden bg-[#FFE14D] select-none touch-none"
    >
      {/* Hidden reference probe at 100px for exact wordmark width measurement */}
      <span
        ref={measureRef}
        aria-hidden="true"
        style={{ fontSize: '100px', lineHeight: 0.9 }}
        className="fixed top-0 left-0 font-heading font-normal whitespace-nowrap opacity-0 pointer-events-none select-none"
      >
        ETS-BRTS
      </span>

      {/* Spatial exhibition canvas (3x unit wide, 2x unit tall) — pan translate lives ONLY here */}
      <div
        style={{
          width: `${canvasWidth}px`,
          height: `${canvasHeight}px`,
          transform: `translate3d(${-pan.x}px, ${-pan.y}px, 0)`,
        }}
        className="relative bg-[#FFE14D] will-change-transform"
      >
        {/* 1px ink boundary hairline inside canvas edges */}
        <div
          aria-hidden="true"
          className="absolute inset-4 border border-[#111111] pointer-events-none"
        />

        {/* Center Wordmark & Subtitle — pointer-events-none so nothing blocks canvas items */}
        <div
          ref={titleGroupRef}
          style={{
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
          }}
          className="pointer-events-none absolute z-30 text-center"
        >
          <h1
            style={{
              fontSize: `${wordmarkFontSize}px`,
              lineHeight: 0.9,
              visibility: fontLoaded ? 'visible' : 'hidden',
            }}
            className="font-heading font-normal text-[#111111] whitespace-nowrap"
          >
            ETS-BRTS
          </h1>
          <p className="font-mono uppercase font-normal text-[12px] leading-none tracking-[0.04em] text-[#111111] whitespace-nowrap mt-[12px]">
            ETSE-BURETSE
          </p>
        </div>

        {/* Scattered Exhibition Objects */}
        {placedItems.map((placed) => (
          <CanvasItem
            key={placed.item.id}
            placed={placed}
            canvasWidth={canvasWidth}
            reducedMotion={reducedMotion}
            supportsHover={supportsHover}
            isHovered={hoveredId === placed.item.id}
            isPopupOpen={isPopupOpen}
            onPointerHoverEnter={handleItemPointerEnter}
            onPointerHoverLeave={handleItemPointerLeave}
            onSelect={onSelectItem}
          />
        ))}
      </div>

      {/* Fixed 1px mini-map (90x60px on mobile, 120x80px on desktop) */}
      <MiniMap
        placedItems={placedItems}
        panX={pan.x}
        panY={pan.y}
        canvasWidth={canvasWidth}
        canvasHeight={canvasHeight}
        viewportWidth={viewport.width}
        viewportHeight={viewport.height}
        hoveredId={hoveredId}
        selectedId={selectedItem?.id ?? null}
        onJumpTo={handleJumpTo}
        onEaseTo={handleEaseTo}
        onDragStateChange={handleMiniMapDragStateChange}
      />
    </div>
  );
}
