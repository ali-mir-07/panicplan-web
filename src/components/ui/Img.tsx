import { useState } from 'react';

export type ImgSlot =
  | 'hero'
  | 'empty'
  | 'empty-schedule'
  | 'upload'
  | 'analyzing'
  | 'error'
  | 'result-fit'
  | 'result-risk'
  | 'auth'
  | 'card';

export interface ImgProps {
  slot: ImgSlot;
  alt?: string;
  className?: string;
}

const slotSrc: Partial<Record<ImgSlot, string>> = {
  hero: '/images/hero.svg',
  empty: '/images/empty.svg',
  'empty-schedule': '/images/empty-schedule.svg',
  upload: '/images/upload.svg',
  analyzing: '/images/analyzing.svg',
  error: '/images/error.svg',
  'result-fit': '/images/result-fit.svg',
  'result-risk': '/images/result-risk.svg',
};

const slotSizes: Record<ImgSlot, string> = {
  hero: 'max-h-44 w-full',
  empty: 'h-32 w-48',
  'empty-schedule': 'h-32 w-48',
  upload: 'h-20 w-28',
  analyzing: 'h-24 w-32',
  error: 'h-20 w-28',
  'result-fit': 'h-20 w-28',
  'result-risk': 'h-20 w-28',
  auth: 'h-48 w-full',
  card: 'h-24 w-full',
};

export function Img({ slot, alt = '', className = '' }: ImgProps) {
  const [failed, setFailed] = useState(false);
  const src = slotSrc[slot];

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt || `${slot} illustration`}
        data-slot={slot}
        onError={() => setFailed(true)}
        className={`object-contain rounded-md ${slotSizes[slot]} ${className}`.trim()}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt || `${slot} image placeholder`}
      data-slot={slot}
      className={`flex items-center justify-center rounded-md border border-dashed border-line bg-surface-2 text-xs font-medium uppercase tracking-wide text-muted ${slotSizes[slot]} ${className}`.trim()}
    >
      {slot}
    </div>
  );
}
