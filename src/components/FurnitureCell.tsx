import React, { useState } from 'react';
import { CatalogItem } from '../data/items';
import { roomImages } from '../data/imageMap';
import { ItemVisual } from './ItemVisual';

interface FurnitureCellProps {
  item: CatalogItem;
  onNavigate: (path: string) => void;
}

export function FurnitureCell({ item, onNavigate }: FurnitureCellProps) {
  const roomSrc = roomImages[item.id];
  const [roomError, setRoomError] = useState(false);
  const showRoomHover = Boolean(roomSrc && !roomError);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(`/product/${item.id}`);
  };

  return (
    <a
      href={`/product/${item.id}`}
      onClick={handleClick}
      className="group relative min-w-0 overflow-hidden bg-[#FFE14D] p-4 sm:p-6 lg:p-8 flex flex-col justify-between focus-visible:outline-1 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2F6BFF]"
    >
      {showRoomHover && (
        <>
          <img
            src={roomSrc}
            alt=""
            loading="lazy"
            aria-hidden="true"
            draggable={false}
            referrerPolicy="no-referrer"
            onError={() => setRoomError(true)}
            className="pointer-events-none absolute inset-0 z-0 w-full h-full object-cover opacity-0 transition-opacity duration-[250ms] ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[1] bg-black/25 opacity-0 transition-opacity duration-[250ms] ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
          />
        </>
      )}

      <div className="relative z-10 aspect-square w-full flex items-center justify-center mb-4 sm:mb-6">
        <div
          className={`w-[80%] h-[80%] flex items-center justify-center motion-reduce:transition-none ${
            showRoomHover
              ? 'transition-opacity duration-[250ms] ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-0'
              : 'transition-transform duration-[250ms] ease-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.04]'
          }`}
        >
          <ItemVisual id={item.id} name={item.name} loading="lazy" />
        </div>
      </div>

      <div className="relative z-10 min-w-0">
        <p
          className={`font-mono uppercase tracking-[0.04em] text-[12px] leading-[1.35] break-words text-[#111111] ${
            showRoomHover
              ? 'transition-colors duration-[250ms] ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-white'
              : ''
          }`}
        >
          {item.name}
        </p>
        <p
          className={`font-mono uppercase tracking-[0.04em] text-[12px] leading-[1.35] tabular-nums text-[#111111] mt-1.5 ${
            showRoomHover
              ? 'transition-colors duration-[250ms] ease-out motion-reduce:transition-none [@media(hover:hover)_and_(pointer:fine)]:group-hover:text-white'
              : ''
          }`}
        >
          {item.price}
        </p>
      </div>
    </a>
  );
}
