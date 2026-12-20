import type { ReactNode } from 'react';

export interface BannerProps {
  children: ReactNode;
  className?: string;
}

export function Banner({ children, className = '' }: BannerProps) {
  return (
    <div
      role="status"
      className={`flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-surface-2 px-5 py-4 text-ink ${className}`.trim()}
    >
      {children}
    </div>
  );
}
