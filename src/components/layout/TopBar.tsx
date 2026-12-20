import { Menu, User } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface TopBarProps {
  breadcrumbs: BreadcrumbItem[];
  onMenuClick: () => void;
  onHelpClick: () => void;
}

export function TopBar({ breadcrumbs, onMenuClick, onHelpClick }: TopBarProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-4 lg:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-md border border-line bg-surface text-ink hover:bg-surface-2 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-2 truncate text-sm text-muted">
            {breadcrumbs.map((crumb, idx) => {
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <li key={crumb.label} className="flex items-center gap-2 truncate">
                  {idx > 0 ? <span aria-hidden="true">/</span> : null}
                  {crumb.to && !isLast ? (
                    <Link to={crumb.to} className="hover:text-ink hover:underline">
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className={isLast ? 'font-medium text-ink' : ''}>{crumb.label}</span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <button
          type="button"
          onClick={onHelpClick}
          className="min-h-[44px] rounded-md px-3 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink cursor-pointer"
        >
          Help
        </button>
        <div
          aria-hidden="true"
          className="flex h-8 w-8 items-center justify-center rounded-pill border border-line bg-surface-2 text-ink"
        >
          <User className="h-4 w-4" />
        </div>
        <span className="hidden text-sm font-medium text-ink sm:inline">Guest</span>
      </div>
    </header>
  );
}
