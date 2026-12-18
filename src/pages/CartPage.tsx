import React from 'react';
import { getItemById } from '../data/items';
import { ItemVisual } from '../components/ItemVisual';
import { PageTitle } from '../components/PageTitle';
import {
  CartEntry,
  MAX_ITEM_QTY,
  MIN_ITEM_QTY,
  formatPhp,
  parsePhpPrice,
} from '../utils/commerce';

export type { CartEntry };

interface CartPageProps {
  items: CartEntry[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onNavigate: (path: string) => void;
}

export function CartPage({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onNavigate,
}: CartPageProps) {
  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onNavigate(path);
  };

  const resolvedItems = items
    .map((entry) => {
      const item = getItemById(entry.id);
      return item ? { item, quantity: entry.quantity } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = resolvedItems.reduce(
    (sum, { item, quantity }) => sum + parsePhpPrice(item.price) * quantity,
    0
  );

  return (
    <main className="flex-1 w-full bg-[#FFE14D] text-[#111111] px-[8%] pt-24 sm:pt-28 pb-[8%]">
      <div className="max-w-[920px] mx-auto">
        <PageTitle className="mb-8 sm:mb-10">CART</PageTitle>

        {resolvedItems.length === 0 ? (
          <div className="border border-[#111111] p-8 sm:p-10">
            <p className="font-mono text-[14px] leading-[1.6] text-[#111111]">
              Your cart is empty.
            </p>
            <div className="mt-8">
              <a
                href="/furniture"
                onClick={(e) => handleLinkClick(e, '/furniture')}
                className="inline-flex items-center justify-center min-h-[44px] rounded-none border border-[#111111] px-6 py-3 font-mono uppercase tracking-[0.04em] text-[12px] leading-none text-[#111111] hover:bg-[#111111] hover:text-[#FFE14D] transition-colors focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
              >
                BACK TO FURNITURE
              </a>
            </div>
          </div>
        ) : (
          <div className="border border-[#111111]">
            <ul className="divide-y divide-[#111111]">
              {resolvedItems.map(({ item, quantity }) => {
                const lineTotal = parsePhpPrice(item.price) * quantity;
                const atMin = quantity <= MIN_ITEM_QTY;
                const atMax = quantity >= MAX_ITEM_QTY;

                return (
                  <li
                    key={item.id}
                    className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-5"
                  >
                    <div className="flex items-center gap-5 min-w-0 flex-1">
                      <a
                        href={`/product/${item.id}`}
                        onClick={(e) => handleLinkClick(e, `/product/${item.id}`)}
                        className="w-20 h-20 shrink-0 flex items-center justify-center focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
                      >
                        <ItemVisual id={item.id} name={item.name} loading="lazy" />
                      </a>

                      <div className="min-w-0">
                        <a
                          href={`/product/${item.id}`}
                          onClick={(e) => handleLinkClick(e, `/product/${item.id}`)}
                          className="inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[12px] leading-[1.35] break-words text-[#111111] hover:text-[#2F6BFF]"
                        >
                          {item.name}
                        </a>
                        <p className="font-mono uppercase tracking-[0.04em] text-[12px] tabular-nums text-[#111111] mt-1">
                          {item.price}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-4 sm:gap-6 shrink-0">
                      <div className="inline-flex items-center border border-[#111111]">
                        <button
                          type="button"
                          disabled={atMin}
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          aria-label={`Decrease quantity for ${item.name}`}
                          className={`w-11 h-11 flex items-center justify-center font-mono text-[14px] leading-none transition-colors focus-visible:outline-1 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2F6BFF] ${
                            atMin
                              ? 'text-[#111111]/35 cursor-not-allowed'
                              : 'text-[#111111] hover:bg-[#111111] hover:text-[#FFE14D] cursor-pointer'
                          }`}
                        >
                          -
                        </button>
                        <span
                          aria-label="Quantity"
                          className="min-w-[36px] text-center font-mono uppercase tracking-[0.04em] text-[12px] tabular-nums text-[#111111]"
                        >
                          {quantity}
                        </span>
                        <button
                          type="button"
                          disabled={atMax}
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          aria-label={`Increase quantity for ${item.name}`}
                          className={`w-11 h-11 flex items-center justify-center font-mono text-[14px] leading-none transition-colors focus-visible:outline-1 focus-visible:outline-offset-[-2px] focus-visible:outline-[#2F6BFF] ${
                            atMax
                              ? 'text-[#111111]/35 cursor-not-allowed'
                              : 'text-[#111111] hover:bg-[#111111] hover:text-[#FFE14D] cursor-pointer'
                          }`}
                        >
                          +
                        </button>
                      </div>

                      <p className="min-w-[90px] text-left md:text-right font-mono uppercase tracking-[0.04em] text-[12px] tabular-nums text-[#111111]">
                        {formatPhp(lineTotal)}
                      </p>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-1 font-mono uppercase tracking-[0.04em] text-[12px] text-[#E8432E] hover:underline underline-offset-4 cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
                      >
                        REMOVE
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-[#111111] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="flex items-center justify-between sm:justify-start gap-6">
                <span className="font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111]">
                  SUBTOTAL
                </span>
                <span className="font-mono uppercase tracking-[0.04em] text-[16px] tabular-nums text-[#111111]">
                  {formatPhp(subtotal)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('/checkout')}
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-none bg-[#111111] text-[#FFE14D] px-8 py-4 font-mono uppercase tracking-[0.04em] text-[12px] leading-none hover:bg-[#E8432E] hover:text-white transition-colors duration-200 cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
              >
                CHECKOUT
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
