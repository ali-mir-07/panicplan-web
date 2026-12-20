import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';
import { AppShell } from '../components/layout';
import {
  Button,
  ButtonLink,
  Card,
  Chip,
  Img,
  Modal,
  ProgressBar,
} from '../components/ui';
import { usePlan } from '../state/PlanContext';
import type { SavedPlanSummary } from '../lib/db';

const HOW_IT_WORKS = [
  'Set your deadline and daily free hours.',
  'Upload your syllabus, paste text, or type chapters.',
  'Review the chapters and estimated hours.',
  'Rate importance and weakness to prioritize.',
  'Follow a realistic daily schedule and focus timer.',
];

export function DashboardPage() {
  const {
    plans,
    plansLoading,
    plansError,
    savingOff,
    refreshPlans,
    openPlan,
    removePlan,
    loadMathsExample,
  } = usePlan();
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState<SavedPlanSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleTryExample = () => {
    loadMathsExample();
    navigate('/plan/review');
  };

  const handleOpenPlan = async (planId: string) => {
    const ok = await openPlan(planId);
    if (ok) navigate('/progress');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    await removePlan(deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
  };

  return (
    <AppShell breadcrumbs={[{ label: 'Dashboard' }]}>
      <div className="flex flex-col gap-8">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            What&apos;s due soon?
          </h1>
          <p className="mt-1 text-base text-muted">
            Turn a deadline into a realistic plan in about 5 minutes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card className="pp-hero-surface flex flex-col justify-between gap-6 border-primary/15">
            <div className="flex flex-col gap-4">
              <Img slot="hero" alt="Rescue plan illustration placeholder" />
              <div className="flex flex-col gap-2">
                <h2 className="text-xl font-semibold text-ink">Start a rescue plan</h2>
                <p className="max-w-xl text-sm text-muted">
                  Tell us your deadline and study hours. We will turn your chapters into a
                  focused, day-by-day plan you can actually finish.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <ButtonLink to="/plan/setup" variant="primary">
                New rescue plan
              </ButtonLink>
              <Button variant="secondary" onClick={handleTryExample}>
                Try the Maths example
              </Button>
            </div>
          </Card>

          <Card className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold text-ink">How it works</h2>
            <ol className="flex flex-col gap-3 text-sm text-ink">
              {HOW_IT_WORKS.map((line, i) => (
                <li key={line} className="flex items-start gap-3">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-pill border border-line bg-surface-2 text-xs font-semibold text-ink">
                    {i + 1}
                  </span>
                  <span className="pt-0.5 text-muted">{line}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        <section aria-labelledby="your-plans-heading" className="flex flex-col gap-4">
          <h2 id="your-plans-heading" className="text-xl font-semibold text-ink">
            Your plans
          </h2>

          {plansLoading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
              {[1, 2].map((n) => (
                <Card key={n} className="flex flex-col gap-4 animate-pulse">
                  <div className="h-5 w-2/3 rounded-sm bg-surface-2" />
                  <div className="h-4 w-1/3 rounded-sm bg-surface-2" />
                  <div className="h-2.5 w-full rounded-pill bg-surface-2" />
                  <div className="h-11 w-full rounded-md bg-surface-2" />
                </Card>
              ))}
            </div>
          ) : plansError ? (
            <Card className="flex flex-col items-center gap-4 py-10 text-center">
              <p className="text-sm font-medium text-ink">Could not load your plans</p>
              <p className="max-w-md text-xs text-muted">{plansError}</p>
              <Button variant="secondary" onClick={() => void refreshPlans()}>
                Retry
              </Button>
            </Card>
          ) : plans.length === 0 ? (
            <Card className="flex flex-col items-center gap-4 py-12 text-center">
              <Img slot="empty" alt="No plans yet placeholder" />
              <p className="text-base font-medium text-ink">
                {savingOff ? 'Saving is off right now' : 'No rescue plans yet'}
              </p>
              <p className="max-w-md text-sm text-muted">
                Create your first plan or try the Maths example to see how PanicPlan works.
              </p>
              <ButtonLink to="/plan/setup">New rescue plan</ButtonLink>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {plans.map((plan) => (
                <Card key={plan.id} className="flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-semibold text-ink">{plan.title}</h3>
                      <p className="mt-0.5 text-xs text-muted">{plan.dueLabel}</p>
                    </div>
                    <Chip
                      tone={
                        plan.status === 'SHORT'
                          ? 'danger'
                          : plan.status === 'TIGHT'
                            ? 'warning'
                            : 'success'
                      }
                      icon={
                        plan.status === 'SHORT' ? (
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : plan.status === 'TIGHT' ? (
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        )
                      }
                    >
                      {plan.status}
                    </Chip>
                  </div>

                  <p className="text-sm text-muted">
                    Needs {plan.neededHours} h, has {plan.availableHours} h
                  </p>

                  <div className="flex flex-col gap-1.5">
                    <ProgressBar
                      value={plan.percentDone}
                      label={`${plan.title} progress`}
                    />
                    <span className="text-xs font-medium text-muted">
                      {plan.percentDone}% done
                    </span>
                  </div>

                  <div className="mt-auto flex items-center gap-2 pt-2">
                    <Button
                      variant="secondary"
                      className="flex-1"
                      onClick={() => void handleOpenPlan(plan.id)}
                    >
                      Open plan
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${plan.title}`}
                      onClick={() => setDeleteTarget(plan)}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </Card>
              ))}

              <Card
                dashed
                muted
                className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center"
              >
                <Plus className="h-6 w-6 text-muted" aria-hidden="true" />
                <ButtonLink to="/plan/setup" variant="secondary">
                  + New rescue plan
                </ButtonLink>
              </Card>
            </div>
          )}
        </section>
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this plan?"
      >
        <div className="flex flex-col gap-4 text-sm text-ink">
          <p className="text-muted">
            <strong className="text-ink">{deleteTarget?.title}</strong> and its chapters
            and tasks will be permanently removed.
          </p>
          <div className="mt-2 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
            >
              {deleting ? 'Deleting…' : 'Delete plan'}
            </Button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
