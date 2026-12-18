import React, { useEffect, useRef } from 'react';
import {
  CATALOG_ITEMS,
  ROOMS,
  RoomSlug,
  getRoomBySlug,
} from '../data/items';
import { FurnitureCell } from '../components/FurnitureCell';
import { PageTitle } from '../components/PageTitle';

interface FurniturePageProps {
  search: string;
  onNavigate: (path: string) => void;
}

export function FurniturePage({ search, onNavigate }: FurniturePageProps) {
  const params = new URLSearchParams(search);
  const roomParam = params.get('room');
  const activeRoom = getRoomBySlug(roomParam)?.slug ?? 'all';
  const activeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = activeButtonRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({
      behavior: prefersReduced ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeRoom]);

  const filteredItems =
    activeRoom === 'all'
      ? CATALOG_ITEMS
      : CATALOG_ITEMS.filter((item) => item.room === activeRoom);

  const mobileFillers = (2 - (filteredItems.length % 2)) % 2;
  const desktopFillers = (4 - (filteredItems.length % 4)) % 4;
  const totalFillers = Math.max(mobileFillers, desktopFillers);

  const handleSelectRoom = (slug: 'all' | RoomSlug) => {
    const nextUrl = slug === 'all' ? '/furniture' : `/furniture?room=${slug}`;
    onNavigate(nextUrl);
  };

  return (
    <main className="flex-1 w-full bg-[#FFE14D] text-[#111111] px-[8%] pt-24 sm:pt-28 pb-[8%]">
      <PageTitle className="mb-8 sm:mb-10">FURNITURE</PageTitle>

      <div
        role="group"
        aria-label="Filter by room"
        className="-mx-[8%] px-[8%] md:mx-0 md:px-0 flex flex-nowrap md:flex-wrap items-center gap-x-2 sm:gap-x-3 gap-y-2 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar mb-8 sm:mb-10 font-mono uppercase tracking-[0.04em] text-[12px] leading-none"
      >
        <button
          ref={activeRoom === 'all' ? activeButtonRef : undefined}
          type="button"
          onClick={() => handleSelectRoom('all')}
          aria-pressed={activeRoom === 'all'}
          className={`shrink-0 snap-start inline-flex items-center min-h-[44px] px-3 py-2 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF] ${
            activeRoom === 'all'
              ? 'bg-[#111111] text-[#FFE14D]'
              : 'text-[#111111] border-b border-transparent hover:border-[#111111]'
          }`}
        >
          {activeRoom === 'all' ? `ALL (${CATALOG_ITEMS.length})` : 'ALL'}
        </button>

        {ROOMS.map((room) => {
          const isActive = activeRoom === room.slug;
          const roomCount = CATALOG_ITEMS.filter((it) => it.room === room.slug).length;

          return (
            <button
              key={room.slug}
              ref={isActive ? activeButtonRef : undefined}
              type="button"
              onClick={() => handleSelectRoom(room.slug)}
              aria-pressed={isActive}
              className={`shrink-0 snap-start inline-flex items-center min-h-[44px] px-3 py-2 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF] ${
                isActive
                  ? 'bg-[#111111] text-[#FFE14D]'
                  : 'text-[#111111] border-b border-transparent hover:border-[#111111]'
              }`}
            >
              {isActive ? `${room.label} (${roomCount})` : room.label}
            </button>
          );
        })}
      </div>

      <div
        key={activeRoom}
        className="animate-furniture-fade grid grid-cols-2 lg:grid-cols-4 bg-[#111111] gap-px border border-[#111111]"
      >
        {filteredItems.map((item) => (
          <FurnitureCell key={item.id} item={item} onNavigate={onNavigate} />
        ))}

        {Array.from({ length: totalFillers }).map((_, idx) => {
          const showMobile = idx < mobileFillers;
          const showDesktop = idx < desktopFillers;
          const visibilityClass =
            showMobile && showDesktop
              ? 'block'
              : showMobile
              ? 'block lg:hidden'
              : 'hidden lg:block';

          return (
            <div
              key={`filler-${idx}`}
              aria-hidden="true"
              className={`${visibilityClass} bg-[#FFE14D]`}
            />
          );
        })}
      </div>
    </main>
  );
}
