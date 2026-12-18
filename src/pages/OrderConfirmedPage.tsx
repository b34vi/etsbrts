import React, { useEffect, useMemo, useState } from 'react';
import { getItemById } from '../data/items';
import { ItemVisual } from '../components/ItemVisual';
import { PageTitle } from '../components/PageTitle';
import { OrderRecord, formatPhp, loadStoredOrder } from '../utils/commerce';

interface OrderConfirmedPageProps {
  order: OrderRecord | null;
  onNavigate: (path: string) => void;
  onRedirect: (path: string) => void;
}

const CONFETTI_COLORS = ['#E8432E', '#2F6BFF', '#FFFFFF'] as const;

interface ConfettiDot {
  leftPct: number;
  sizePx: number;
  color: string;
  delayMs: number;
  driftPx: number;
}

function buildConfettiDots(seedSource: string, baseDelayMs: number): ConfettiDot[] {
  let state = 2166136261;
  for (let i = 0; i < seedSource.length; i++) {
    state ^= seedSource.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  const rng = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return Array.from({ length: 36 }).map((_, idx) => ({
    leftPct: Math.round((2 + rng() * 96) * 10) / 10,
    sizePx: 6 + Math.floor(rng() * 5),
    color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
    delayMs: baseDelayMs + Math.floor(rng() * 180),
    driftPx: Math.round((rng() - 0.5) * 44),
  }));
}

export function OrderConfirmedPage({
  order: propOrder,
  onNavigate,
  onRedirect,
}: OrderConfirmedPageProps) {
  const order = propOrder ?? loadStoredOrder();
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [confettiDone, setConfettiDone] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!order) {
      onRedirect('/');
    }
  }, [order, onRedirect]);

  const itemCount = order?.items.length ?? 0;
  const confettiStartDelayMs = Math.max(180, (itemCount - 1) * 120 + 480);

  useEffect(() => {
    if (!order || prefersReducedMotion) {
      setConfettiDone(true);
      return;
    }
    setConfettiDone(false);
    const timer = window.setTimeout(() => {
      setConfettiDone(true);
    }, confettiStartDelayMs + 1700);
    return () => window.clearTimeout(timer);
  }, [order?.id, confettiStartDelayMs, prefersReducedMotion]);

  const confettiDots = useMemo(
    () => (order ? buildConfettiDots(order.id, confettiStartDelayMs) : []),
    [order, confettiStartDelayMs]
  );

  if (!order) {
    return null;
  }

  const firstWord = order.name.trim().split(/\s+/)[0] || order.name.trim();

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <main className="flex-1 w-full bg-[#FFE14D] text-[#111111] px-[8%] pt-24 sm:pt-28 pb-[8%]">
      {/* Confetti dots falling for 1.5s after ordered thumbnails land */}
      {!prefersReducedMotion && !confettiDone && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-30 pointer-events-none overflow-hidden"
        >
          {confettiDots.map((dot, idx) => (
            <span
              key={idx}
              style={
                {
                  left: `${dot.leftPct}%`,
                  top: '-16px',
                  width: `${dot.sizePx}px`,
                  height: `${dot.sizePx}px`,
                  backgroundColor: dot.color,
                  animationDelay: `${dot.delayMs}ms`,
                  '--confetti-drift': `${dot.driftPx}px`,
                } as React.CSSProperties
              }
              className="absolute rounded-full animate-confetti-dot"
            />
          ))}
        </div>
      )}

      <div className="max-w-[920px] mx-auto">
        <PageTitle className="mb-8 sm:mb-10">ORDER PLACED.</PageTitle>

        {/* Loose row of ordered item thumbnails dropping in 120ms apart */}
        <div className="flex flex-wrap items-end gap-5 sm:gap-7 mb-10 sm:mb-12">
          {order.items.map((entry, idx) => (
            <div
              key={`${entry.id}-${idx}`}
              style={
                prefersReducedMotion
                  ? undefined
                  : { animationDelay: `${idx * 120}ms` }
              }
              className={`w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center ${
                prefersReducedMotion ? '' : 'animate-order-drop'
              }`}
            >
              <ItemVisual id={entry.id} name={getItemById(entry.id)?.name ?? entry.name} />
            </div>
          ))}
        </div>

        <p className="font-mono text-[14px] leading-[1.65] text-[#111111] max-w-[56ch] break-words mb-10">
          Thanks, {firstWord}. Order {order.id} is confirmed. Each piece is made once,
          so allow 6 to 8 weeks for delivery to {order.address}. We will call{' '}
          {order.phone} before anything arrives.
        </p>

        {/* Ordered items + TOTAL */}
        <div className="border border-[#111111] mb-10">
          <ul className="divide-y divide-[#111111]">
            {order.items.map((entry, idx) => {
              const displayName = getItemById(entry.id)?.name ?? entry.name;
              return (
              <li
                key={`${entry.id}-row-${idx}`}
                className="p-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                    <ItemVisual id={entry.id} name={displayName} loading="lazy" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-mono uppercase tracking-[0.04em] text-[12px] leading-[1.35] break-words text-[#111111]">
                      {displayName}
                    </p>
                    <p className="font-mono uppercase tracking-[0.04em] text-[12px] tabular-nums text-[#111111] mt-1">
                      QTY {entry.quantity}
                    </p>
                  </div>
                </div>

                <p className="shrink-0 font-mono uppercase tracking-[0.04em] text-[12px] tabular-nums text-[#111111]">
                  {formatPhp(entry.lineTotal)}
                </p>
              </li>
              );
            })}
          </ul>

          <div className="px-5 py-4 border-t border-[#111111] flex items-center justify-between gap-4">
            <span className="font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111]">
              TOTAL
            </span>
            <span className="font-mono uppercase tracking-[0.04em] text-[16px] tabular-nums text-[#111111]">
              {formatPhp(order.total)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-4">
          <a
            href="/furniture"
            onClick={(e) => handleLinkClick(e, '/furniture')}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-none bg-[#111111] text-[#FFE14D] px-8 py-4 font-mono uppercase tracking-[0.04em] text-[12px] leading-none hover:bg-[#E8432E] hover:text-white transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
          >
            CONTINUE LOOKING
          </a>
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-none border border-[#111111] px-8 py-4 font-mono uppercase tracking-[0.04em] text-[12px] leading-none text-[#111111] hover:bg-[#111111] hover:text-[#FFE14D] transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
          >
            BACK HOME
          </a>
        </div>
      </div>
    </main>
  );
}
