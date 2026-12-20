import { CalendarClock, CheckCircle2, Hourglass, SkipForward } from 'lucide-react';
import { AppShell } from '../components/layout';
import { ReplanModal } from '../components/ReplanModal';
import { Button, Card, Chip, ProgressBar } from '../components/ui';
import { usePlan } from '../state/PlanContext';
import type { ChapterProgress } from '../lib/planner';

function statusTone(status: ChapterProgress['status']) {
  switch (status) {
    case 'DONE':
      return 'success' as const;
    case 'IN PROGRESS':
      return 'solid' as const;
    case 'SKIPPED':
      return 'dashed' as const;
    default:
      return 'outline' as const;
  }
}

export function ProgressPage() {
  const { progress, openReplanModal } = usePlan();

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Progress' },
      ]}
    >
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Your progress
        </h1>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="flex items-start justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Planned</p>
              <p className="mt-1 text-2xl font-bold text-ink">
                {progress.plannedHours} h
              </p>
            </div>
            <div className="rounded-md bg-surface-2 p-2 text-primary">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            </div>
          </Card>
          <Card className="flex items-start justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Done</p>
              <p className="mt-1 text-2xl font-bold text-ink">
                {progress.doneHours} h
              </p>
            </div>
            <div className="rounded-md bg-success-soft p-2 text-success">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
          </Card>
          <Card className="flex items-start justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Left</p>
              <p className="mt-1 text-2xl font-bold text-ink">
                {progress.leftHours} h
              </p>
            </div>
            <div className="rounded-md bg-warning-soft p-2 text-warning">
              <Hourglass className="h-5 w-5" aria-hidden="true" />
            </div>
          </Card>
          <Card className="flex items-start justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">Skipped</p>
              <p className="mt-1 text-2xl font-bold text-ink">
                {progress.skippedHours} h
              </p>
            </div>
            <div className="rounded-md bg-danger-soft p-2 text-danger">
              <SkipForward className="h-5 w-5" aria-hidden="true" />
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-sm">
                <h2 className="text-lg font-semibold text-ink">Chapters</h2>
                <span className="font-medium text-ink">
                  Overall {progress.percent}%
                </span>
              </div>
              <ProgressBar
                value={progress.percent}
                label="Overall chapter progress"
              />
            </div>

            <div className="flex flex-col gap-3">
              {progress.chapterRows.map((ch) => (
                <div
                  key={ch.chapterId}
                  className="flex flex-col gap-2 rounded-md border border-line bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">{ch.title}</span>
                    <div className="flex items-center gap-3">
                      <Chip tone={statusTone(ch.status)}>{ch.status}</Chip>
                      <span className="text-xs text-muted">
                        {ch.doneHours} / {ch.plannedHours} h
                      </span>
                    </div>
                  </div>
                  <ProgressBar value={ch.percent} label={`${ch.title} progress`} />
                </div>
              ))}
            </div>
          </Card>

          <Card className="flex h-fit flex-col gap-4">
            {progress.isBehind ? (
              <>
                <div>
                  <Chip tone="danger">BEHIND</Chip>
                </div>
                <p className="text-lg font-semibold text-ink">
                  You are {progress.minutesBehind} min behind
                </p>
                <p className="text-sm text-muted">
                  Re-plan the remaining work to redistribute unfinished hours
                  across the days you have left.
                </p>
              </>
            ) : (
              <>
                <div>
                  <Chip tone="success">ON TRACK</Chip>
                </div>
                <p className="text-lg font-semibold text-ink">
                  You are on track
                </p>
                <p className="text-sm text-muted">
                  Keep finishing scheduled blocks in Focus mode, or re-plan if
                  your schedule changes.
                </p>
              </>
            )}
            <Button variant="primary" onClick={openReplanModal}>
              Re-plan remaining work
            </Button>
          </Card>
        </div>
      </div>

      <ReplanModal />
    </AppShell>
  );
}
