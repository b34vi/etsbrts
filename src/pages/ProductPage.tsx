import React, { useCallback, useEffect, useRef, useState } from 'react';
import { getItemById, getRelatedItems, getRoomBySlug } from '../data/items';
import { productImages, roomImages, thumbs } from '../data/imageMap';
import { FurnitureCell } from '../components/FurnitureCell';
import { useFitHeading, useHeadingFontLoaded } from '../hooks/useHeadingFont';

interface ProductPageProps {
  id: string;
  onAddToCart: (id: string) => void;
  onNavigate: (path: string) => void;
}

interface GallerySlide {
  kind: 'product' | 'room';
  src: string;
  alt: string;
}

const ZOOM_SCALE = 2.5;
const HOVER_LERP_PER_FRAME = 0.15;
const ZOOM_TRANSITION_MS = 200;

function clampPercent(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export function ProductPage({ id, onAddToCart, onNavigate }: ProductPageProps) {
  const fontLoaded = useHeadingFontLoaded();
  const item = getItemById(id);
  const [justAdded, setJustAdded] = useState(false);
  const [slideIndex, setSlideIndex] = useState(0);
  const [primaryFailed, setPrimaryFailed] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [roomFailed, setRoomFailed] = useState(false);

  const [supportsHover, setSupportsHover] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(hover: hover) and (pointer: fine)').matches
      : true
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [hoverOverImage, setHoverOverImage] = useState(false);
  const [hoverOverChevron, setHoverOverChevron] = useState(false);
  const [touchZoomed, setTouchZoomed] = useState(false);
  const [isEnteringZoom, setIsEnteringZoom] = useState(false);

  const galleryRef = useRef<HTMLDivElement>(null);
  const notFoundHeadingRef = useRef<HTMLHeadingElement>(null);
  const productHeadingRef = useRef<HTMLHeadingElement>(null);
  const relatedHeadingRef = useRef<HTMLHeadingElement>(null);
  const imgRefs = useRef<Record<number, HTMLImageElement | null>>({});

  useFitHeading(notFoundHeadingRef, fontLoaded, item ? '' : id);
  useFitHeading(productHeadingRef, fontLoaded, item?.id);
  useFitHeading(relatedHeadingRef, fontLoaded, item?.id);
  const targetOriginRef = useRef<{ x: number; y: number }>({ x: 50, y: 50 });
  const currentOriginRef = useRef<{ x: number; y: number }>({ x: 50, y: 50 });
  const lastTouchTimeRef = useRef<number>(0);
  const prevHoverZoomedRef = useRef<boolean>(false);
  const prefersReducedMotionRef = useRef<boolean>(prefersReducedMotion);
  prefersReducedMotionRef.current = prefersReducedMotion;

  const touchGestureRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hoverMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onHoverChange = (e: MediaQueryListEvent) => setSupportsHover(e.matches);
    const onMotionChange = (e: MediaQueryListEvent) =>
      setPrefersReducedMotion(e.matches);
    hoverMq.addEventListener('change', onHoverChange);
    motionMq.addEventListener('change', onMotionChange);
    return () => {
      hoverMq.removeEventListener('change', onHoverChange);
      motionMq.removeEventListener('change', onMotionChange);
    };
  }, []);

  useEffect(() => {
    setJustAdded(false);
    setSlideIndex(0);
    setPrimaryFailed(false);
    setThumbFailed(false);
    setRoomFailed(false);
    setHoverOverImage(false);
    setHoverOverChevron(false);
    setTouchZoomed(false);
    setIsEnteringZoom(false);
    touchGestureRef.current = null;
  }, [id]);

  const productSrc = item
    ? (!primaryFailed && productImages[item.id]) ||
      (!thumbFailed && thumbs[item.id]) ||
      null
    : null;
  const roomSrc = item && !roomFailed ? roomImages[item.id] ?? null : null;

  const slides: GallerySlide[] = [];
  if (item && productSrc) {
    slides.push({
      kind: 'product',
      src: productSrc,
      alt: item.name,
    });
  }
  if (item && roomSrc) {
    slides.push({
      kind: 'room',
      src: roomSrc,
      alt: `${item.name} in room`,
    });
  }

  const safeSlideIndex =
    slides.length > 0 ? Math.min(slideIndex, slides.length - 1) : 0;

  // Changing slide resets zoom to 1x
  useEffect(() => {
    setHoverOverImage(false);
    setTouchZoomed(false);
    setIsEnteringZoom(false);
    touchGestureRef.current = null;
  }, [safeSlideIndex]);

  const isDesktopHoverZoomed =
    supportsHover && hoverOverImage && !hoverOverChevron && slides.length > 0;
  const isZoomed = (isDesktopHoverZoomed || touchZoomed) && slides.length > 0;

  // Show zoom-in cursor on hover entry until 200ms zoom-in completes, then crosshair
  useEffect(() => {
    if (!isDesktopHoverZoomed) {
      setIsEnteringZoom(false);
      return;
    }
    if (prefersReducedMotion) {
      setIsEnteringZoom(false);
      return;
    }
    setIsEnteringZoom(true);
    const timer = window.setTimeout(() => {
      setIsEnteringZoom(false);
    }, ZOOM_TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [isDesktopHoverZoomed, prefersReducedMotion]);

  // Smoothly lerp transform-origin (~0.15 per frame) while desktop hover-zoomed
  useEffect(() => {
    const activeImg = imgRefs.current[safeSlideIndex] ?? null;

    if (isDesktopHoverZoomed && !prevHoverZoomedRef.current) {
      currentOriginRef.current = { ...targetOriginRef.current };
      if (activeImg) {
        activeImg.style.transformOrigin = `${currentOriginRef.current.x.toFixed(
          3
        )}% ${currentOriginRef.current.y.toFixed(3)}%`;
      }
    }
    prevHoverZoomedRef.current = isDesktopHoverZoomed;

    if (!isDesktopHoverZoomed) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const alpha = prefersReducedMotionRef.current
        ? 1
        : 1 - Math.pow(1 - HOVER_LERP_PER_FRAME, dt * 60);

      const cur = currentOriginRef.current;
      const tgt = targetOriginRef.current;
      cur.x += (tgt.x - cur.x) * alpha;
      cur.y += (tgt.y - cur.y) * alpha;

      const img = imgRefs.current[safeSlideIndex];
      if (img) {
        img.style.transformOrigin = `${cur.x.toFixed(3)}% ${cur.y.toFixed(3)}%`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isDesktopHoverZoomed, safeSlideIndex]);

  const goPrev = useCallback(() => {
    if (slides.length <= 1) return;
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  const goNext = useCallback(() => {
    if (slides.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [slides.length, goPrev, goNext]);

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    target: string
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(target);
  };

  if (!item) {
    return (
      <main className="flex-1 w-full bg-[#FFE14D] text-[#111111] px-[8%] pt-24 pb-16 flex items-center justify-center">
        <div className="w-full max-w-[520px] border border-[#111111] p-8 font-mono uppercase tracking-[0.04em] text-[#111111]">
          <h1
            ref={notFoundHeadingRef}
            style={{ visibility: fontLoaded ? 'visible' : 'hidden' }}
            className="font-heading font-normal uppercase text-[clamp(28px,4vw,56px)] leading-[1.0] text-[#111111]"
          >
            NOT FOUND
          </h1>
          <p className="text-[12px] mt-3 break-all">CATALOG ID: {id}</p>
          <a
            href="/furniture"
            onClick={(e) => handleLinkClick(e, '/furniture')}
            className="mt-6 inline-flex items-center min-h-[44px] border border-[#111111] px-4 py-2 text-[12px] text-[#111111] hover:bg-[#E8432E] hover:text-white hover:border-[#E8432E] transition-colors"
          >
            BACK TO FURNITURE
          </a>
        </div>
      </main>
    );
  }

  const activeSlide = slides[safeSlideIndex] ?? null;
  const isRoomActive = activeSlide?.kind === 'room';

  const handleAdd = () => {
    onAddToCart(item.id);
    setJustAdded(true);
  };

  const clientToPercent = (clientX: number, clientY: number) => {
    const el = galleryRef.current;
    if (!el) return { x: 50, y: 50 };
    const rect = el.getBoundingClientRect();
    const x =
      rect.width > 0
        ? clampPercent(((clientX - rect.left) / rect.width) * 100)
        : 50;
    const y =
      rect.height > 0
        ? clampPercent(((clientY - rect.top) / rect.height) * 100)
        : 50;
    return { x, y };
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!supportsHover || e.pointerType === 'touch') return;
    if (performance.now() - lastTouchTimeRef.current < 500) return;
    const next = clientToPercent(e.clientX, e.clientY);
    targetOriginRef.current = next;
    currentOriginRef.current = next;
    setHoverOverImage(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!supportsHover || e.pointerType === 'touch') return;
    if (performance.now() - lastTouchTimeRef.current < 500) return;
    targetOriginRef.current = clientToPercent(e.clientX, e.clientY);
    if (!hoverOverImage && !hoverOverChevron) {
      currentOriginRef.current = { ...targetOriginRef.current };
      setHoverOverImage(true);
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    setHoverOverImage(false);
    setHoverOverChevron(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    lastTouchTimeRef.current = performance.now();
    if (
      e.target instanceof Element &&
      e.target.closest('button')
    ) {
      touchGestureRef.current = null;
      return;
    }
    if (slides.length === 0 || e.touches.length !== 1) {
      touchGestureRef.current = null;
      return;
    }
    const touch = e.touches[0];
    touchGestureRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      lastX: touch.clientX,
      lastY: touch.clientY,
      moved: false,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    lastTouchTimeRef.current = performance.now();
    const gesture = touchGestureRef.current;
    if (!gesture || e.touches.length !== 1) return;

    const touch = e.touches[0];
    const totalDist = Math.hypot(
      touch.clientX - gesture.startX,
      touch.clientY - gesture.startY
    );
    if (!gesture.moved && totalDist > 6) {
      gesture.moved = true;
    }

    if (touchZoomed && gesture.moved) {
      const el = galleryRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const dx = touch.clientX - gesture.lastX;
        const dy = touch.clientY - gesture.lastY;
        const denomX = rect.width * (ZOOM_SCALE - 1);
        const denomY = rect.height * (ZOOM_SCALE - 1);
        const nextX =
          denomX > 0
            ? clampPercent(currentOriginRef.current.x - (dx / denomX) * 100)
            : currentOriginRef.current.x;
        const nextY =
          denomY > 0
            ? clampPercent(currentOriginRef.current.y - (dy / denomY) * 100)
            : currentOriginRef.current.y;
        currentOriginRef.current = { x: nextX, y: nextY };
        targetOriginRef.current = { x: nextX, y: nextY };
        const activeImg = imgRefs.current[safeSlideIndex];
        if (activeImg) {
          activeImg.style.transformOrigin = `${nextX.toFixed(3)}% ${nextY.toFixed(
            3
          )}%`;
        }
      }
    }

    gesture.lastX = touch.clientX;
    gesture.lastY = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    lastTouchTimeRef.current = performance.now();
    const gesture = touchGestureRef.current;
    touchGestureRef.current = null;
    if (!gesture || e.changedTouches.length !== 1) return;

    const touch = e.changedTouches[0];

    // Tap toggles 2.5x zoom around the tapped point
    if (!gesture.moved) {
      if (slides.length === 0) return;
      if (touchZoomed) {
        setTouchZoomed(false);
      } else {
        const tapped = clientToPercent(touch.clientX, touch.clientY);
        currentOriginRef.current = tapped;
        targetOriginRef.current = tapped;
        const activeImg = imgRefs.current[safeSlideIndex];
        if (activeImg) {
          activeImg.style.transformOrigin = `${tapped.x.toFixed(
            3
          )}% ${tapped.y.toFixed(3)}%`;
        }
        setTouchZoomed(true);
      }
      return;
    }

    // Swipe-to-change-slide is disabled while zoomed out? No: disabled until zoomed out
    if (touchZoomed || slides.length <= 1) return;

    const dx = touch.clientX - gesture.startX;
    const dy = touch.clientY - gesture.startY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        goNext();
      } else {
        goPrev();
      }
    }
  };

  const handleSlideError = (slide: GallerySlide) => {
    if (slide.kind === 'room') {
      setRoomFailed(true);
      setSlideIndex(0);
    } else if (!primaryFailed && productImages[item.id] === slide.src) {
      setPrimaryFailed(true);
    } else {
      setThumbFailed(true);
    }
  };

  const relatedItems = getRelatedItems(item, 4);

  return (
    <main className="flex-1 w-full bg-[#FFE14D] text-[#111111]">
      <div className="px-[8%] pt-24 sm:pt-28 pb-[64px]">
        <div className="flex flex-col lg:flex-row lg:items-start gap-10 lg:gap-16">
          {/* Left image gallery area (55% width on desktop) */}
          <div className="w-full lg:w-[55%] lg:shrink-0">
            <div
              ref={galleryRef}
              onPointerEnter={handlePointerEnter}
              onPointerMove={handlePointerMove}
              onPointerLeave={handlePointerLeave}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              onTouchCancel={() => {
                touchGestureRef.current = null;
              }}
              style={{ touchAction: touchZoomed ? 'none' : 'pan-y' }}
              className="relative w-full aspect-square border border-[#111111] bg-[#FFE14D] overflow-hidden select-none"
            >
              {slides.length > 0 ? (
                <div
                  className="flex w-full h-full transition-transform duration-300 ease-out motion-reduce:transition-none"
                  style={{
                    transform: `translate3d(-${safeSlideIndex * 100}%, 0, 0)`,
                  }}
                >
                  {slides.map((slide, idx) => {
                    const isActive = idx === safeSlideIndex;
                    const scale = isActive && isZoomed ? ZOOM_SCALE : 1;
                    return (
                      <div
                        key={slide.kind}
                        className="w-full h-full shrink-0 overflow-hidden"
                      >
                        <img
                          ref={(el) => {
                            imgRefs.current[idx] = el;
                          }}
                          src={slide.src}
                          alt={slide.alt}
                          draggable={false}
                          referrerPolicy="no-referrer"
                          onError={() => handleSlideError(slide)}
                          style={{
                            imageRendering: 'auto',
                            transformOrigin: isActive
                              ? `${currentOriginRef.current.x.toFixed(
                                  3
                                )}% ${currentOriginRef.current.y.toFixed(3)}%`
                              : '50% 50%',
                            transform: `scale(${scale})`,
                            transition: prefersReducedMotion
                              ? 'none'
                              : `transform ${ZOOM_TRANSITION_MS}ms ease-out`,
                          }}
                          className="w-full h-full object-cover select-none"
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div
                  className="w-full h-full bg-[#FFE14D] flex items-center justify-center p-6 select-none"
                  aria-label={item.name}
                >
                  <span className="font-mono uppercase tracking-[0.04em] text-[12px] leading-tight text-[#111111] text-center break-all">
                    {item.id}
                  </span>
                </div>
              )}

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') setHoverOverChevron(true);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType !== 'touch') setHoverOverChevron(false);
                    }}
                    aria-label="Previous image"
                    className={`group absolute top-1/2 -translate-y-1/2 left-[6px] z-20 w-[48px] h-[48px] flex items-center justify-center bg-transparent cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-[-4px] focus-visible:outline-[#2F6BFF] ${
                      isRoomActive ? 'text-white' : 'text-[#111111]'
                    }`}
                  >
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 28 28"
                      fill="none"
                      aria-hidden="true"
                      className="transition-transform duration-150 ease-out motion-reduce:transition-none group-hover:-translate-x-[4px] motion-reduce:group-hover:translate-x-0"
                    >
                      <polyline
                        points="19 2 7 14 19 26"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                      />
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={goNext}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') setHoverOverChevron(true);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType !== 'touch') setHoverOverChevron(false);
                    }}
                    aria-label="Next image"
                    className={`group absolute top-1/2 -translate-y-1/2 right-[6px] z-20 w-[48px] h-[48px] flex items-center justify-center bg-transparent cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-[-4px] focus-visible:outline-[#2F6BFF] ${
                      isRoomActive ? 'text-white' : 'text-[#111111]'
                    }`}
                  >
                    <svg
                      width="28"
                      height="28"
                      viewBox="0 0 28 28"
                      fill="none"
                      aria-hidden="true"
                      className="transition-transform duration-150 ease-out motion-reduce:transition-none group-hover:translate-x-[4px] motion-reduce:group-hover:translate-x-0"
                    >
                      <polyline
                        points="9 2 21 14 9 26"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="square"
                        strokeLinejoin="miter"
                      />
                    </svg>
                  </button>

                  <span
                    aria-live="polite"
                    className={`pointer-events-none absolute bottom-[16px] left-[16px] z-20 font-mono uppercase tracking-[0.04em] text-[12px] leading-none tabular-nums transition-colors duration-300 ease-out motion-reduce:transition-none ${
                      isRoomActive ? 'text-white' : 'text-[#111111]'
                    }`}
                  >
                    {safeSlideIndex + 1} / {slides.length}
                  </span>
                </>
              )}
            </div>
          </div>

        {/* Right details column (45% width on desktop) */}
        <div className="w-full lg:w-[45%] min-w-0 lg:pt-2 flex flex-col items-start">
          <h1
            ref={productHeadingRef}
            style={{ visibility: fontLoaded ? 'visible' : 'hidden' }}
            className="font-heading font-normal uppercase text-[clamp(32px,5vw,80px)] leading-[1.0] text-[#111111] max-w-full"
          >
            {item.name}
          </h1>

          <p className="font-mono uppercase tracking-[0.04em] text-[16px] leading-[1.35] tabular-nums text-[#111111] mt-5">
            {item.price}
          </p>

          {(() => {
            const room = getRoomBySlug(item.room);
            return room ? (
              <a
                href={`/furniture?room=${room.slug}`}
                onClick={(e) => handleLinkClick(e, `/furniture?room=${room.slug}`)}
                className="mt-2 inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] hover:text-[#2F6BFF] hover:underline underline-offset-4 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
              >
                {room.label}
              </a>
            ) : null;
          })()}

          <p className="font-mono text-[12px] leading-[1.5] text-[#111111] mt-2">
            {item.spec}
          </p>

          <p className="font-mono text-[14px] leading-[1.6] max-w-[46ch] text-[#111111] mt-4">
            {item.description}
          </p>

          <div className="mt-6 md:mt-8 w-full max-w-[320px] flex flex-col items-start gap-4">
            <button
              type="button"
              onClick={handleAdd}
              className="hidden md:inline-flex items-center justify-center w-full min-h-[44px] border border-[#111111] bg-[#FFE14D] px-6 py-3 font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] hover:bg-[#E8432E] hover:text-white hover:border-[#E8432E] transition-colors cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
            >
              ADD TO CART
            </button>

            {justAdded && (
              <div className="hidden md:flex w-full items-center justify-between gap-4">
                <span className="font-mono uppercase tracking-[0.04em] text-[12px] text-[#E8432E]">
                  ADDED TO CART
                </span>
                <a
                  href="/cart"
                  onClick={(e) => handleLinkClick(e, '/cart')}
                  className="inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[12px] text-[#2F6BFF] hover:underline underline-offset-4 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
                >
                  VIEW CART
                </a>
              </div>
            )}

            <a
              href="/furniture"
              onClick={(e) => handleLinkClick(e, '/furniture')}
              className="inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] hover:text-[#2F6BFF] hover:underline underline-offset-4 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
            >
              BACK TO FURNITURE
            </a>
          </div>
        </div>
        </div>
      </div>

      <hr className="w-full border-0 border-t border-[#111111] m-0" />

      <section
        aria-labelledby="people-also-view-heading"
        className="px-[8%] pt-[64px] pb-[8%]"
      >
        <h2
          ref={relatedHeadingRef}
          id="people-also-view-heading"
          style={{ visibility: fontLoaded ? 'visible' : 'hidden' }}
          className="font-heading font-normal uppercase text-[clamp(28px,4vw,56px)] leading-[1.0] text-[#111111] mb-8 sm:mb-10"
        >
          PEOPLE ALSO VIEW
        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 bg-[#111111] gap-px border border-[#111111]">
          {relatedItems.map((related) => (
            <FurnitureCell
              key={related.id}
              item={related}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      </section>

      {/* Sticky full-width bottom bar on mobile (< 768px) with safe-area padding */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#FFE14D] border-t border-[#111111] px-[8%] pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] pl-[calc(8%+env(safe-area-inset-left))] pr-[calc(8%+env(safe-area-inset-right))]">
        {justAdded && (
          <div className="flex items-center justify-between gap-4 pb-1">
            <span className="font-mono uppercase tracking-[0.04em] text-[12px] text-[#E8432E]">
              ADDED TO CART
            </span>
            <a
              href="/cart"
              onClick={(e) => handleLinkClick(e, '/cart')}
              className="inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[12px] text-[#2F6BFF] hover:underline underline-offset-4 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
            >
              VIEW CART
            </a>
          </div>
        )}
        <button
          type="button"
          onClick={handleAdd}
          className="w-full min-h-[44px] border border-[#111111] bg-[#111111] text-[#FFE14D] px-6 py-3 font-mono uppercase tracking-[0.04em] text-[12px] hover:bg-[#E8432E] hover:text-white hover:border-[#E8432E] transition-colors cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
        >
          ADD TO CART
        </button>
      </div>
    </main>
  );
}
