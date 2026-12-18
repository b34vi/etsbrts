import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';

let cachedReady = false;
let loadPromise: Promise<void> | null = null;

function isRubikSprayPaintAvailable(): boolean {
  if (typeof document === 'undefined' || !('fonts' in document)) return true;
  try {
    return document.fonts.check('400 48px "Rubik Spray Paint"');
  } catch {
    return true;
  }
}

function waitForHeadingFont(): Promise<void> {
  if (cachedReady) return Promise.resolve();
  if (typeof document === 'undefined' || !('fonts' in document)) {
    cachedReady = true;
    return Promise.resolve();
  }
  if (!loadPromise) {
    const fontWork = Promise.all([
      document.fonts.load('400 48px "Rubik Spray Paint"').catch(() => undefined),
      document.fonts.ready.catch(() => undefined),
    ]).then(() => undefined);

    const timeout = new Promise<void>((resolve) => {
      window.setTimeout(resolve, 2500);
    });

    loadPromise = Promise.race([fontWork, timeout]).then(() => {
      cachedReady = true;
    });
  }
  return loadPromise;
}

export function useHeadingFontLoaded(): boolean {
  const [loaded, setLoaded] = useState<boolean>(
    () => cachedReady || isRubikSprayPaintAvailable()
  );

  useEffect(() => {
    if (loaded) {
      cachedReady = true;
      return;
    }
    let active = true;
    waitForHeadingFont().then(() => {
      if (active) setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, [loaded]);

  return loaded;
}

/**
 * Reduces a heading's font-size inside document.fonts.ready and on resize
 * whenever its rendered scrollWidth exceeds its container's available width.
 */
export function useFitHeading(
  ref: React.RefObject<HTMLElement | null>,
  fontLoaded: boolean,
  contentKey?: string
): void {
  const fit = useCallback(() => {
    const el = ref.current;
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
        while (el.scrollWidth > availableWidth && nextSize > 14) {
          nextSize -= 1;
          el.style.fontSize = `${nextSize}px`;
        }
      }
    }
  }, [ref]);

  useLayoutEffect(() => {
    fit();
  }, [fit, fontLoaded, contentKey]);

  useEffect(() => {
    let active = true;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      document.fonts.ready.then(() => {
        if (active) fit();
      });
    }
    const handleResize = () => fit();
    window.addEventListener('resize', handleResize);
    return () => {
      active = false;
      window.removeEventListener('resize', handleResize);
    };
  }, [fit]);
}
