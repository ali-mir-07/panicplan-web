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
  solid: 'bg-primary text-primary-ink border border-transparent',
  outline: 'bg-surface text-primary border border-primary/30',
  dashed: 'bg-surface-2/60 text-muted border border-dashed border-line',
  success: 'bg-success-soft text-success border border-success/20',
  warning: 'bg-warning-soft text-warning border border-warning/20',
  danger: 'bg-danger-soft text-danger border border-danger/20',
};

export interface ChipProps {
  tone?: ChipTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Chip({ tone = 'neutral', icon, children, className = '' }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1 text-xs font-semibold uppercase tracking-wide whitespace-nowrap ${tones[tone]} ${className}`.trim()}
    >
      {icon ? <span className="inline-flex shrink-0">{icon}</span> : null}
      {children}
    </span>
  );
}
