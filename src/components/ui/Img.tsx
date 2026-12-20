export type ImgSlot = 'hero' | 'empty' | 'auth' | 'card';

export interface ImgProps {
  slot: ImgSlot;
  alt?: string;
  className?: string;
}

const slotSizes: Record<ImgSlot, string> = {
  hero: 'h-40 w-full',
  empty: 'h-28 w-44',
  auth: 'h-48 w-full',
  card: 'h-24 w-full',
};

export function Img({ slot, alt = '', className = '' }: ImgProps) {
  return (
    <div
      role="img"
      aria-label={alt || `${slot} image placeholder`}
      data-slot={slot}
      className={`flex items-center justify-center rounded-md border border-dashed border-line bg-surface-2 text-xs font-medium uppercase tracking-wide text-muted ${slotSizes[slot]} ${className}`.trim()}
    >
      {slot} slot
    </div>
  );
}
