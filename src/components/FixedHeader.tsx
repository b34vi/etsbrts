import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useHeadingFontLoaded } from '../hooks/useHeadingFont';

interface FixedHeaderProps {
  currentPath: string;
  cartCount: number;
  onNavigate: (path: string) => void;
}

export function FixedHeader({ currentPath, cartCount, onNavigate }: FixedHeaderProps) {
  const fontLoaded = useHeadingFontLoaded();
  const prevCountRef = useRef(cartCount);
  const [bumpKey, setBumpKey] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (cartCount > prevCountRef.current) {
      setBumpKey((prev) => prev + 1);
    }
    prevCountRef.current = cartCount;
  }, [cartCount]);

  useEffect(() => {
    setMenuOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!menuOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [menuOpen]);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMenuOpen(false);
    onNavigate(path);
  };

  const isCartActive = currentPath === '/cart' || currentPath === '/checkout';

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 pointer-events-none pt-[calc(10px+env(safe-area-inset-top))] pb-2 pl-[calc(20px+env(safe-area-inset-left))] pr-[calc(16px+env(safe-area-inset-right))] md:pt-[calc(12px+env(safe-area-inset-top))] md:pl-[calc(28px+env(safe-area-inset-left))] md:pr-[calc(28px+env(safe-area-inset-right))] flex items-center justify-between">
        <a
          href="/"
          data-fixed-ui="true"
          onClick={(e) => handleLinkClick(e, '/')}
          style={{ visibility: fontLoaded ? 'visible' : 'hidden' }}
          className="pointer-events-auto inline-flex items-center min-h-[44px] font-heading font-normal text-[16px] leading-none tracking-[0.03em] text-[#111111] hover:text-[#E8432E] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
        >
          ETS-BRTS
        </a>

        {/* Mobile menu trigger (< 768px) */}
        <button
          ref={menuButtonRef}
          type="button"
          data-fixed-ui="true"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav-overlay"
          onClick={() => setMenuOpen(true)}
          className="pointer-events-auto md:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] px-2 font-mono uppercase tracking-[0.04em] text-[12px] leading-none text-[#111111] cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
        >
          MENU
        </button>

        {/* Desktop horizontal nav (>= 768px) */}
        <nav
          aria-label="Primary"
          data-fixed-ui="true"
          className="pointer-events-auto hidden md:flex items-center gap-6 shrink-0"
        >
          <a
            href="/furniture"
            onClick={(e) => handleLinkClick(e, '/furniture')}
            className={`inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[12px] leading-none whitespace-nowrap shrink-0 transition-colors focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF] ${
              currentPath === '/furniture'
                ? 'text-[#E8432E] underline underline-offset-4'
                : 'text-[#111111] hover:text-[#2F6BFF] hover:underline underline-offset-4'
            }`}
          >
            FURNITURE
          </a>
          <a
            href="/cart"
            onClick={(e) => handleLinkClick(e, '/cart')}
            className={`inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[12px] leading-none whitespace-nowrap shrink-0 transition-colors focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF] ${
              isCartActive
                ? 'text-[#E8432E] underline underline-offset-4'
                : 'text-[#111111] hover:text-[#2F6BFF] hover:underline underline-offset-4'
            }`}
          >
            CART{' '}
            <span
              key={bumpKey}
              className={bumpKey > 0 ? 'inline-block animate-cart-bump ml-1' : 'inline-block ml-1'}
            >
              ({cartCount})
            </span>
          </a>
          <a
            href="/contact"
            onClick={(e) => handleLinkClick(e, '/contact')}
            className={`inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[12px] leading-none whitespace-nowrap shrink-0 transition-colors focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF] ${
              currentPath === '/contact'
                ? 'text-[#E8432E] underline underline-offset-4'
                : 'text-[#111111] hover:text-[#2F6BFF] hover:underline underline-offset-4'
            }`}
          >
            CONTACT
          </a>
        </nav>
      </header>

      {/* Full-screen mobile navigation overlay (< 768px) */}
      {menuOpen && (
        <div
          id="mobile-nav-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          data-fixed-ui="true"
          className="fixed inset-0 z-50 h-[100dvh] w-full bg-[#FFE14D] text-[#111111] md:hidden flex flex-col justify-between pt-[calc(10px+env(safe-area-inset-top))] pb-[calc(28px+env(safe-area-inset-bottom))] pl-[calc(20px+env(safe-area-inset-left))] pr-[calc(16px+env(safe-area-inset-right))]"
        >
          <div className="flex items-center justify-between">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              style={{ visibility: fontLoaded ? 'visible' : 'hidden' }}
              className="inline-flex items-center min-h-[44px] font-heading font-normal text-[16px] leading-none tracking-[0.03em] text-[#111111] whitespace-nowrap focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF]"
            >
              ETS-BRTS
            </a>

            <button
              ref={closeButtonRef}
              type="button"
              onClick={() => {
                setMenuOpen(false);
                menuButtonRef.current?.focus();
              }}
              aria-label="Close navigation menu"
              className="w-[44px] h-[44px] inline-flex items-center justify-center text-[#111111] cursor-pointer focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#2F6BFF]"
            >
              <X size={22} strokeWidth={1.5} />
            </button>
          </div>

          <nav aria-label="Mobile primary" className="flex flex-col items-start gap-6 py-8">
            <a
              href="/furniture"
              onClick={(e) => handleLinkClick(e, '/furniture')}
              className={`inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[28px] leading-[1.2] whitespace-nowrap focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF] ${
                currentPath === '/furniture'
                  ? 'text-[#E8432E] underline underline-offset-4'
                  : 'text-[#111111]'
              }`}
            >
              FURNITURE
            </a>
            <a
              href="/cart"
              onClick={(e) => handleLinkClick(e, '/cart')}
              className={`inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[28px] leading-[1.2] whitespace-nowrap focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF] ${
                isCartActive
                  ? 'text-[#E8432E] underline underline-offset-4'
                  : 'text-[#111111]'
              }`}
            >
              CART ({cartCount})
            </a>
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, '/contact')}
              className={`inline-flex items-center min-h-[44px] font-mono uppercase tracking-[0.04em] text-[28px] leading-[1.2] whitespace-nowrap focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#2F6BFF] ${
                currentPath === '/contact'
                  ? 'text-[#E8432E] underline underline-offset-4'
                  : 'text-[#111111]'
              }`}
            >
              CONTACT
            </a>
          </nav>

          <p className="font-mono uppercase tracking-[0.04em] text-[12px] leading-none text-[#111111]">
            ETSE-BURETSE
          </p>
        </div>
      )}
    </>
  );
}
