import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Calendar,
  TrendingUp,
  HelpCircle,
  User,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/plan/setup', label: 'New Rescue Plan', icon: PlusCircle, end: false },
  { to: '/schedule', label: 'Schedule', icon: Calendar, end: false },
  { to: '/progress', label: 'Progress', icon: TrendingUp, end: false },
];

export interface SidebarProps {
  onNavigate?: () => void;
  onHelp?: () => void;
}

export function Sidebar({ onNavigate, onHelp }: SidebarProps) {
  return (
    <div className="flex h-full w-60 flex-col border-r border-line bg-surface">
      <div className="flex h-16 items-center gap-3 border-b border-line px-5">
        <img
          src="/favicon.svg"
          alt="PanicPlan logo"
          className="h-8 w-8 shrink-0 rounded-sm"
        />
        <span className="font-display text-lg font-extrabold tracking-tight text-ink">
          PanicPlan
        </span>
      </div>

      <nav aria-label="Main navigation" className="flex flex-1 flex-col gap-1.5 p-3">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-[44px] items-center gap-3 rounded-pill px-4 py-2 text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'pp-btn-primary bg-primary text-primary-ink'
                  : 'text-muted hover:bg-surface-2 hover:text-ink'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-line p-3 flex flex-col gap-1">
        <button
          type="button"
          onClick={onHelp}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-pill px-4 py-2 text-left text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink cursor-pointer transition-colors"
        >
          <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Help &amp; tips</span>
        </button>
        <div className="flex min-h-[44px] items-center gap-3 rounded-pill px-4 py-2 text-sm text-muted">
          <User className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Guest (anonymous)</span>
        </div>
      </div>
    </div>
  );
}
