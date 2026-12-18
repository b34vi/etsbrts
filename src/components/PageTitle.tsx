import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useHeadingFontLoaded } from '../hooks/useHeadingFont';

interface PageTitleProps {
  children: string;
  className?: string;
}

export function PageTitle({ children, className = '' }: PageTitleProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const fontLoaded = useHeadingFontLoaded();

  const fitTitle = useCallback(() => {
    const el = headingRef.current;
    if (!el) return;

    el.style.fontSize = '';

    const parent = el.parentElement;
    let availableWidth = Math.floor(window.innerWidth * 0.84);
    if (parent) {
      const parentStyle = window.getComputedStyle(parent);
      const padL = parseFloat(parentStyle.paddingLeft) || 0;
      const padR = parseFloat(parentStyle.paddingRight) || 0;
      availableWidth = Math.floor(parent.clientWidth - padL - padR);
    }
    if (availableWidth <= 0) return;

    const measuredWidth = el.scrollWidth;
    if (measuredWidth > availableWidth) {
      const computedSize = parseFloat(window.getComputedStyle(el).fontSize);
      if (Number.isFinite(computedSize) && computedSize > 0) {
        let nextSize = Math.floor(computedSize * (availableWidth / measuredWidth));
        el.style.fontSize = `${nextSize}px`;
        while (el.scrollWidth > availableWidth && nextSize > 16) {
          nextSize -= 1;
          el.style.fontSize = `${nextSize}px`;
        }
      }
    }
  }, []);

  useLayoutEffect(() => {
    fitTitle();
  }, [children, fontLoaded, fitTitle]);

  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (active) fitTitle();
      });
    }
    const handleResize = () => fitTitle();
    window.addEventListener('resize', handleResize);
    return () => {
      active = false;
      window.removeEventListener('resize', handleResize);
    };
  }, [fitTitle]);

  return (
    <h1
      ref={headingRef}
      style={{ visibility: fontLoaded ? 'visible' : 'hidden' }}
      className={`font-heading font-normal uppercase text-[clamp(56px,11vw,200px)] leading-[0.9] text-[#111111] whitespace-nowrap max-w-full ${className}`}
    >
      {children}
    </h1>
  );
}
