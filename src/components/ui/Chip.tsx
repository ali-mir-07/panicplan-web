import type { ReactNode } from 'react';

export type ChipTone =
  | 'neutral'
  | 'solid'
  | 'outline'
  | 'dashed'
  | 'success'
  | 'warning'
  | 'danger';

const tones: Record<ChipTone, string> = {
  neutral: 'bg-surface-2 text-ink border border-line',
  solid: 'bg-primary text-primary-ink border border-primary',
  outline: 'bg-surface text-ink border border-line',
  dashed: 'bg-surface text-muted border border-dashed border-line',
  success: 'bg-success-soft text-success border border-line',
  warning: 'bg-warning-soft text-warning border border-line',
  danger: 'bg-danger-soft text-danger border border-line',
};

export interface ChipProps {
  tone?: ChipTone;
  children: ReactNode;
  className?: string;
}

export function Chip({ tone = 'neutral', children, className = '' }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide whitespace-nowrap ${tones[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
