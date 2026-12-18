/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { ExhibitionItem } from './data/items';
import { FixedHeader } from './components/FixedHeader';
import { ExhibitionCanvas } from './components/ExhibitionCanvas';
import { ItemPopup } from './components/ItemPopup';
import { LandingCanvasCursorMetrics, MeasuringCursor } from './components/MeasuringCursor';
import { FurniturePage } from './pages/FurniturePage';
import { ProductPage } from './pages/ProductPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderConfirmedPage } from './pages/OrderConfirmedPage';
import { ContactPage } from './pages/ContactPage';
import {
  CartEntry,
  MAX_ITEM_QTY,
  OrderRecord,
  clampQuantity,
  loadStoredCart,
  loadStoredOrder,
  saveStoredCart,
} from './utils/commerce';

import { generateRandomSeed } from './utils/layout';

function getCurrentLocation(): { pathname: string; search: string } {
  if (typeof window === 'undefined') return { pathname: '/', search: '' };
  return {
    pathname: window.location.pathname,
    search: window.location.search,
  };
}

export default function App() {
  const [location, setLocation] = useState<{ pathname: string; search: string }>(
    getCurrentLocation
  );
  // Held in memory only so reloads generate a fresh seed while in-app navigation keeps the layout
  const [sessionSeed, setSessionSeed] = useState<number>(() => generateRandomSeed());
  const [selectedItem, setSelectedItem] = useState<ExhibitionItem | null>(null);
  const [cart, setCart] = useState<CartEntry[]>(loadStoredCart);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    loadStoredOrder
  );
  const canvasMetricsRef = useRef<LandingCanvasCursorMetrics>({
    panX: 0,
    panY: 0,
    canvasWidth: 1,
    canvasHeight: 1,
  });

  useEffect(() => {
    saveStoredCart(cart);
  }, [cart]);

  useEffect(() => {
    const handlePopState = () => {
      setLocation(getCurrentLocation());
      setSelectedItem(null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Scroll to top when the route pathname changes (preserving scroll on query-only filter changes)
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const navigate = useCallback((nextPath: string) => {
    const parsed = new URL(nextPath, window.location.origin);
    const nextUrl = `${parsed.pathname}${parsed.search}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    const pathnameChanged = parsed.pathname !== window.location.pathname;

    if (nextUrl !== currentUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    setLocation({ pathname: parsed.pathname, search: parsed.search });
    setSelectedItem(null);
    if (pathnameChanged) {
      window.scrollTo(0, 0);
    }
  }, []);

  const redirect = useCallback((nextPath: string) => {
    const parsed = new URL(nextPath, window.location.origin);
    const nextUrl = `${parsed.pathname}${parsed.search}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;

    if (nextUrl !== currentUrl) {
      window.history.replaceState({}, '', nextUrl);
    }
    setLocation({ pathname: parsed.pathname, search: parsed.search });
    setSelectedItem(null);
  }, []);

  const handleAddToCart = useCallback((id: string) => {
    setCart((prev) => {
      const existing = prev.find((entry) => entry.id === id);
      if (existing) {
        return prev.map((entry) =>
          entry.id === id
            ? { ...entry, quantity: Math.min(MAX_ITEM_QTY, entry.quantity + 1) }
            : entry
        );
      }
      return [...prev, { id, quantity: 1 }];
    });
  }, []);

  const handleUpdateQuantity = useCallback((id: string, delta: number) => {
    setCart((prev) =>
      prev.map((entry) =>
        entry.id === id
          ? { ...entry, quantity: clampQuantity(entry.quantity + delta) }
          : entry
      )
    );
  }, []);

  const handleRemoveItem = useCallback((id: string) => {
    setCart((prev) => prev.filter((entry) => entry.id !== id));
  }, []);

  const handleOrderPlaced = useCallback(
    (order: OrderRecord) => {
      setConfirmedOrder(order);
      setCart([]);
      saveStoredCart([]);
      navigate('/order-confirmed');
    },
    [navigate]
  );

  const cartCount = cart.reduce((sum, entry) => sum + entry.quantity, 0);
  const { pathname, search } = location;
  const productMatch = pathname.match(/^\/product\/([^/]+)\/?$/);
  const isLanding =
    pathname !== '/furniture' &&
    pathname !== '/cart' &&
    pathname !== '/checkout' &&
    pathname !== '/order-confirmed' &&
    pathname !== '/contact' &&
    !productMatch;

  return (
    <div className="min-h-[100dvh] w-full bg-[#FFE14D] text-[#111111] flex flex-col">
      <FixedHeader currentPath={pathname} cartCount={cartCount} onNavigate={navigate} />

      {pathname === '/furniture' ? (
        <FurniturePage search={search} onNavigate={navigate} />
      ) : pathname === '/cart' ? (
        <CartPage
          items={cart}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onNavigate={navigate}
        />
      ) : pathname === '/checkout' ? (
        <CheckoutPage
          items={cart}
          onOrderPlaced={handleOrderPlaced}
          onRedirect={redirect}
        />
      ) : pathname === '/order-confirmed' ? (
        <OrderConfirmedPage
          order={confirmedOrder}
          onNavigate={navigate}
          onRedirect={redirect}
        />
      ) : pathname === '/contact' ? (
        <ContactPage />
      ) : productMatch ? (
        <ProductPage
          id={decodeURIComponent(productMatch[1])}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
        />
      ) : (
        <>
          <ExhibitionCanvas
            sessionSeed={sessionSeed}
            selectedItem={selectedItem}
            onSelectItem={setSelectedItem}
            onResolvedSeed={setSessionSeed}
            cursorMetricsRef={canvasMetricsRef}
          />
          {selectedItem && (
            <ItemPopup
              item={selectedItem}
              onClose={() => setSelectedItem(null)}
              onNavigate={navigate}
            />
          )}
        </>
      )}

      <MeasuringCursor
        isLanding={isLanding}
        canvasMetricsRef={canvasMetricsRef}
      />

      <footer
        className={`w-full text-center font-mono uppercase tracking-[0.04em] text-[12px] leading-none text-[#111111] ${
          isLanding
            ? 'fixed bottom-0 left-0 right-0 z-30 pointer-events-none pt-3 pb-[calc(20px+env(safe-area-inset-bottom))] pl-[calc(24px+env(safe-area-inset-left))] pr-[calc(24px+env(safe-area-inset-right))] sm:py-[48px]'
            : productMatch
            ? 'px-6 pt-8 pb-[calc(96px+env(safe-area-inset-bottom))] md:py-[48px]'
            : 'px-6 pt-8 pb-[calc(48px+env(safe-area-inset-bottom))] sm:py-[48px]'
        }`}
      >
        EXPERIMENTAL SITE BY{' '}
        <a
          href="https://www.instagram.com/b34vi/"
          target="_blank"
          rel="noopener noreferrer"
          data-fixed-ui="true"
          className="pointer-events-auto inline-flex items-center min-h-[44px] px-1 underline underline-offset-4 hover:text-[#E8432E] transition-colors focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
        >
          @B34VI
        </a>
      </footer>
    </div>
  );
}
