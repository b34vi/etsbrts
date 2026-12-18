import React, { useEffect, useRef, useState } from 'react';
import { getItemById } from '../data/items';
import { ItemVisual } from '../components/ItemVisual';
import { PageTitle } from '../components/PageTitle';
import {
  CartEntry,
  OrderRecord,
  formatPhp,
  generateOrderId,
  parsePhpPrice,
  saveStoredOrder,
} from '../utils/commerce';

interface CheckoutPageProps {
  items: CartEntry[];
  onOrderPlaced: (order: OrderRecord) => void;
  onRedirect: (path: string) => void;
}

interface FieldErrors {
  name?: boolean;
  phone?: boolean;
  address?: boolean;
}

export function CheckoutPage({
  items,
  onOrderPlaced,
  onRedirect,
}: CheckoutPageProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLTextAreaElement>(null);

  const resolvedItems = items
    .map((entry) => {
      const item = getItemById(entry.id);
      return item ? { item, quantity: entry.quantity } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  useEffect(() => {
    if (resolvedItems.length === 0) {
      onRedirect('/cart');
    }
  }, [resolvedItems.length, onRedirect]);

  if (resolvedItems.length === 0) {
    return null;
  }

  const total = resolvedItems.reduce(
    (sum, { item, quantity }) => sum + parsePhpPrice(item.price) * quantity,
    0
  );

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const nextErrors: FieldErrors = {
      name: !name.trim(),
      phone: !phone.trim(),
      address: !address.trim(),
    };

    if (nextErrors.name || nextErrors.phone || nextErrors.address) {
      setErrors(nextErrors);
      if (nextErrors.name) {
        nameRef.current?.focus();
      } else if (nextErrors.phone) {
        phoneRef.current?.focus();
      } else if (nextErrors.address) {
        addressRef.current?.focus();
      }
      return;
    }

    setErrors({});

    const order: OrderRecord = {
      id: generateOrderId(),
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim(),
      items: resolvedItems.map(({ item, quantity }) => ({
        id: item.id,
        name: item.name,
        unitPrice: item.price,
        quantity,
        lineTotal: parsePhpPrice(item.price) * quantity,
      })),
      total,
      placedAt: new Date().toISOString(),
    };

    saveStoredOrder(order);
    onOrderPlaced(order);
  };

  return (
    <main className="flex-1 w-full bg-[#FFE14D] text-[#111111] px-[8%] pt-24 sm:pt-28 pb-[8%]">
      <PageTitle className="mb-10 sm:mb-14">CHECKOUT</PageTitle>

      <div className="grid grid-cols-1 lg:grid-cols-[55fr_45fr] gap-y-12 lg:gap-x-[8%] items-start">
        {/* Left 55%: Delivery details form */}
        <section aria-label="Checkout form" className="w-full">
          <form noValidate onSubmit={handleSubmit} className="space-y-8">
            <div>
              <label
                htmlFor="checkout-name"
                className="block font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-1"
              >
                NAME
              </label>
              <input
                ref={nameRef}
                id="checkout-name"
                name="name"
                type="text"
                required
                aria-invalid={Boolean(errors.name)}
                value={name}
                onChange={(e) => {
                  const val = e.target.value;
                  setName(val);
                  if (errors.name && val.trim()) {
                    setErrors((prev) => ({ ...prev, name: false }));
                  }
                }}
                className={`w-full rounded-none bg-transparent border-0 ${
                  errors.name
                    ? 'border-b border-[#E8432E]'
                    : 'border-b border-[#111111]'
                } px-0 py-[14px] font-mono text-[16px] leading-[1.4] text-[#111111] focus:outline-none focus:border-b-2 focus:border-[#E8432E]`}
              />
              {errors.name && (
                <p className="font-mono text-[12px] text-[#E8432E] mt-2">
                  Please fill this in.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-phone"
                className="block font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-1"
              >
                PHONE
              </label>
              <input
                ref={phoneRef}
                id="checkout-phone"
                name="phone"
                type="tel"
                required
                aria-invalid={Boolean(errors.phone)}
                value={phone}
                onChange={(e) => {
                  const val = e.target.value;
                  setPhone(val);
                  if (errors.phone && val.trim()) {
                    setErrors((prev) => ({ ...prev, phone: false }));
                  }
                }}
                className={`w-full rounded-none bg-transparent border-0 ${
                  errors.phone
                    ? 'border-b border-[#E8432E]'
                    : 'border-b border-[#111111]'
                } px-0 py-[14px] font-mono text-[16px] leading-[1.4] text-[#111111] focus:outline-none focus:border-b-2 focus:border-[#E8432E]`}
              />
              {errors.phone && (
                <p className="font-mono text-[12px] text-[#E8432E] mt-2">
                  Please fill this in.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="checkout-address"
                className="block font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111] mb-1"
              >
                ADDRESS
              </label>
              <textarea
                ref={addressRef}
                id="checkout-address"
                name="address"
                rows={3}
                required
                aria-invalid={Boolean(errors.address)}
                value={address}
                onChange={(e) => {
                  const val = e.target.value;
                  setAddress(val);
                  if (errors.address && val.trim()) {
                    setErrors((prev) => ({ ...prev, address: false }));
                  }
                }}
                className={`w-full rounded-none bg-transparent border-0 ${
                  errors.address
                    ? 'border-b border-[#E8432E]'
                    : 'border-b border-[#111111]'
                } px-0 py-[14px] font-mono text-[16px] leading-[1.45] text-[#111111] resize-y focus:outline-none focus:border-b-2 focus:border-[#E8432E]`}
              />
              {errors.address && (
                <p className="font-mono text-[12px] text-[#E8432E] mt-2">
                  Please fill this in.
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center rounded-none bg-[#111111] text-[#FFE14D] px-[32px] py-[16px] font-mono uppercase tracking-[0.04em] text-[12px] leading-none hover:bg-[#E8432E] hover:text-white transition-colors duration-200 cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
            >
              PLACE ORDER
            </button>
          </form>
        </section>

        {/* Right 45%: Order Summary */}
        <aside
          aria-label="Order summary"
          className="w-full border border-[#111111]"
        >
          <div className="px-5 py-4 border-b border-[#111111]">
            <p className="font-mono uppercase tracking-[0.04em] text-[12px] text-[#111111]">
              ORDER SUMMARY
            </p>
          </div>

          <ul className="divide-y divide-[#111111]">
            {resolvedItems.map(({ item, quantity }) => {
              const lineTotal = parsePhpPrice(item.price) * quantity;
              return (
                <li
                  key={item.id}
                  className="p-5 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-16 h-16 shrink-0 flex items-center justify-center">
                      <ItemVisual id={item.id} name={item.name} loading="lazy" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-mono uppercase tracking-[0.04em] text-[12px] leading-[1.35] break-words text-[#111111]">
                        {item.name}
                      </p>
                      <p className="font-mono uppercase tracking-[0.04em] text-[12px] tabular-nums text-[#111111] mt-1">
                        QTY {quantity}
                      </p>
                    </div>
                  </div>

                  <p className="shrink-0 font-mono uppercase tracking-[0.04em] text-[12px] tabular-nums text-[#111111]">
                    {formatPhp(lineTotal)}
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
              {formatPhp(total)}
            </span>
          </div>
        </aside>
      </div>
    </main>
  );
}
