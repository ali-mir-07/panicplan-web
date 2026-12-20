import { useState, type ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar, type BreadcrumbItem } from './TopBar';
import { StepBar } from './StepBar';
import { Modal, Button, Banner } from '../ui';
import { usePlan } from '../../state/PlanContext';

export interface AppShellProps {
  breadcrumbs: BreadcrumbItem[];
  step?: 1 | 2 | 3 | 4 | 5;
  children: ReactNode;
}

export function AppShell({ breadcrumbs, step, children }: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const { savingOff, retryConnection, saveError, clearSaveError } = usePlan();

  return (
    <div className="flex min-h-screen w-full bg-bg text-ink">
      {/* Desktop sidebar >=1024px */}
      <aside className="hidden w-60 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <Sidebar onHelp={() => setHelpOpen(true)} />
        </div>
      </aside>

      {/* Mobile slide-over drawer <1024px */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="fixed inset-0 bg-ink/40" aria-hidden="true" />
          <div className="relative z-10 h-full w-60 bg-surface shadow-card">
            <Sidebar
              onNavigate={() => setMobileMenuOpen(false)}
              onHelp={() => {
                setMobileMenuOpen(false);
                setHelpOpen(true);
              }}
            />
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          breadcrumbs={breadcrumbs}
          onMenuClick={() => setMobileMenuOpen(true)}
          onHelpClick={() => setHelpOpen(true)}
        />
        {step ? <StepBar currentStep={step} /> : null}
        {savingOff ? (
          <div className="mx-auto w-full max-w-[1440px] px-5 pt-4 sm:px-8 lg:px-10">
            <Banner>
              <p className="text-sm text-ink">
                Saving is off: your plan will not be kept after you leave
              </p>
              <Button variant="secondary" size="sm" onClick={() => void retryConnection()}>
                Retry
              </Button>
            </Banner>
          </div>
        ) : saveError ? (
          <div className="mx-auto w-full max-w-[1440px] px-5 pt-4 sm:px-8 lg:px-10">
            <Banner>
              <p className="text-sm text-ink">{saveError}</p>
              <Button variant="secondary" size="sm" onClick={clearSaveError}>
                Dismiss
              </Button>
            </Banner>
          </div>
        ) : null}
        <main className="pp-page-enter mx-auto w-full max-w-[1440px] flex-1 p-5 sm:p-8 lg:p-10">
          {children}
        </main>
      </div>

      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="Help & tips">
        <div className="flex flex-col gap-3 text-sm text-muted">
          <p className="text-ink">
            PanicPlan turns a tight deadline into a realistic schedule in 5 steps:
          </p>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Set your deadline and daily study hours.</li>
            <li>Upload a syllabus, paste text, or type chapters directly.</li>
            <li>Review and adjust chapter hour estimates.</li>
            <li>Rate importance and weakness to prioritize what matters most.</li>
            <li>Follow your daily schedule, focus timer, and progress tracker.</li>
          </ol>
          <div className="mt-2 flex justify-end">
            <Button onClick={() => setHelpOpen(false)}>Got it</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
