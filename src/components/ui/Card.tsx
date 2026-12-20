import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  dashed?: boolean;
  muted?: boolean;
}

export function Card({
  children,
  dashed = false,
  muted = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-lg border p-6 shadow-card transition-shadow duration-200 ${
        dashed ? 'border-dashed border-line' : 'border-line'
      } ${muted ? 'bg-surface-2/70' : 'bg-surface'} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
