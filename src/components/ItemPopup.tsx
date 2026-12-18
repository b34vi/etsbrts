import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { ExhibitionItem } from '../data/items';
import { ItemVisual } from './ItemVisual';
import { useFitHeading, useHeadingFontLoaded } from '../hooks/useHeadingFont';

interface ItemPopupProps {
  item: ExhibitionItem;
  onClose: () => void;
  onNavigate: (path: string) => void;
}

export function ItemPopup({ item, onClose, onNavigate }: ItemPopupProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fontLoaded = useHeadingFontLoaded();
  useFitHeading(headingRef, fontLoaded, item.id);

  useEffect(() => {
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleSeeProduct = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(`/product/${item.id}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="popup-item-name"
      data-fixed-ui="true"
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 bg-[#111111]/60 flex items-end md:items-center justify-center p-0 md:p-6"
    >
      <div className="relative w-full md:max-w-[400px] max-h-[85dvh] overflow-y-auto bg-[#FFE14D] border-t md:border border-[#111111] px-5 pt-6 pb-[calc(24px+env(safe-area-inset-bottom))] md:p-8">
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close popup"
          className="absolute top-2 right-2 md:top-3 md:right-3 w-11 h-11 flex items-center justify-center text-[#111111] hover:text-[#E8432E] cursor-pointer focus-visible:outline-1 focus-visible:outline-[#2F6BFF]"
        >
          <X size={20} strokeWidth={1.5} />
        </button>

        <div className="w-full aspect-[4/3] flex items-center justify-center mb-5 md:mb-6 pt-4 md:pt-2">
          <div className="w-full h-full max-w-[240px] sm:max-w-[260px] max-h-[200px] sm:max-h-[220px] flex items-center justify-center">
            <ItemVisual id={item.id} name={item.name} />
          </div>
        </div>

        <h2
          ref={headingRef}
          id="popup-item-name"
          style={{ visibility: fontLoaded ? 'visible' : 'hidden' }}
          className="font-heading font-normal uppercase text-[24px] sm:text-[28px] leading-[1.0] text-[#111111]"
        >
          {item.name}
        </h2>

        <p className="font-mono uppercase tracking-[0.04em] text-[14px] leading-none tabular-nums text-[#111111] mt-2.5">
          {item.price}
        </p>

        <a
          href={`/product/${item.id}`}
          onClick={handleSeeProduct}
          className="mt-6 inline-flex items-center justify-center w-full min-h-[44px] border border-[#111111] bg-[#FFE14D] px-5 py-2.5 font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] hover:bg-[#111111] hover:text-[#FFE14D] transition-colors whitespace-nowrap focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
        >
          SEE PRODUCT
        </a>
      </div>
    </div>
  );
}
