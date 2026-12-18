import { useEffect, useState } from 'react';
import { thumbs } from '../data/imageMap';

interface ItemVisualProps {
  id: string;
  name: string;
  cropWide?: boolean;
  loading?: 'lazy' | 'eager';
  className?: string;
}

export function ItemVisual({
  id,
  name,
  cropWide = false,
  loading = 'eager',
  className = '',
}: ItemVisualProps) {
  const [hasError, setHasError] = useState(false);
  const src = thumbs[id];

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`w-full h-full border border-[#111111] bg-[#FFE14D] flex items-center justify-center p-2 select-none ${className}`}
        aria-label={name}
      >
        <span className="font-mono uppercase tracking-[0.04em] text-[12px] leading-tight text-[#111111] text-center break-all">
          {id}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading={loading}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`w-full h-full ${
        cropWide ? 'object-cover object-center' : 'object-contain'
      } select-none ${className}`}
    />
  );
}
