import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout';
import { Button, ButtonLink, Card, Chip, ProgressBar } from '../components/ui';
import { usePlan } from '../state/PlanContext';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const h = String(Math.floor(safe / 3600)).padStart(2, '0');
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function formatTotalLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = String(minutes % 60).padStart(2, '0');
  return `${h} h ${m} min`;
}

export function FocusPage() {
  const { schedule, activeTaskId, markTaskDone, skipTask, selectActiveTask } =
    usePlan();
  const navigate = useNavigate();

  const studyTasks = schedule.filter((t) => t.kind === 'study' || t.kind === 'skim');
  const activeTask =
    studyTasks.find((t) => t.id === activeTaskId) ?? studyTasks[0] ?? null;

  const [paused, setPaused] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setElapsedSec(0);
    setPaused(true);
  }, [activeTask?.id]);

  useEffect(() => {
    if (paused || !activeTask) return;
    const id = window.setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => window.clearInterval(id);
  }, [paused, activeTask]);

  const todayTasks = studyTasks.filter((t) => t.day === 1);
  const todayDone = todayTasks.filter((t) => t.status === 'done').length;
  const upNext = studyTasks.filter(
    (t) => t.id !== activeTask?.id && t.status === 'todo'
  );

  const handleDone = () => {
    if (!activeTask) return;
    const nextId = markTaskDone(activeTask.id);
    if (!nextId) {
      navigate('/progress');
    }
  };

  const handleSkip = () => {
    if (!activeTask) return;
    const nextId = skipTask(activeTask.id);
    if (!nextId) {
      navigate('/progress');
    }
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Schedule', to: '/schedule' },
        { label: 'Focus mode' },
      ]}
    >
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Focus mode
        </h1>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card className="flex flex-col items-center gap-6 py-10 text-center">
            {activeTask ? (
              <>
                <Chip tone={activeTask.kind === 'study' ? 'solid' : 'outline'}>
                  {activeTask.kind === 'study' ? 'Study' : 'Skim'}
                </Chip>
                <div>
                  <h2 className="text-2xl font-bold text-ink">{activeTask.title}</h2>
                  <p className="mt-1 text-sm text-muted">{activeTask.topics}</p>
                </div>

                <div className="relative flex h-52 w-52 items-center justify-center">
                  <svg
                    viewBox="0 0 180 180"
                    className="h-full w-full"
                    aria-hidden="true"
                  >
                    <circle
                      cx="90"
                      cy="90"
                      r="78"
                      fill="none"
                      stroke="var(--color-surface-2)"
                      strokeWidth="12"
                    />
                    <circle
                      cx="90"
                      cy="90"
                      r="78"
                      fill="none"
                      stroke="var(--color-primary)"
                      strokeWidth="12"
                      strokeLinecap="round"
                      strokeDasharray={2 * Math.PI * 78}
                      strokeDashoffset={
                        2 *
                        Math.PI *
                        78 *
                        (1 -
                          Math.min(
                            1,
                            elapsedSec / Math.max(activeTask.durationMin * 60, 1)
                          ))
                      }
                      transform="rotate(-90 90 90)"
                      style={{ transition: 'stroke-dashoffset 250ms ease-out' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
                    <p className="font-mono text-3xl font-bold tracking-tight text-ink">
                      {formatClock(elapsedSec)}
                    </p>
                    <p className="text-xs text-muted">
                      of {formatTotalLabel(activeTask.durationMin)}
                    </p>
                  </div>
                </div>

                <div className="w-full max-w-md">
                  <ProgressBar
                    value={elapsedSec}
                    max={Math.max(activeTask.durationMin * 60, 1)}
                    label="Task timer progress"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Button
                    variant="secondary"
                    onClick={() => setPaused((p) => !p)}
                  >
                    {paused ? 'Start' : 'Pause'}
                  </Button>
                  <Button variant="primary" onClick={handleDone}>
                    Mark as done
                  </Button>
                  <Button variant="ghost" onClick={handleSkip}>
                    Skip
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted">No active task found.</p>
            )}
          </Card>

          <Card className="flex h-fit flex-col gap-4">
            <h2 className="text-lg font-semibold text-ink">Up next</h2>
            {upNext.length === 0 ? (
              <p className="text-sm text-muted">No remaining tasks.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {upNext.slice(0, 4).map((task) => (
                  <li key={task.id}>
                    <button
                      type="button"
                      onClick={() => selectActiveTask(task.id)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-left text-sm hover:bg-surface-2 cursor-pointer"
                    >
                      <span className="font-medium text-ink">{task.title}</span>
                      <span className="text-xs text-muted">{task.durationMin} m</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="border-t border-line pt-3 text-xs font-medium text-muted">
              Today: {todayDone} of {todayTasks.length} tasks done
            </p>
          </Card>
        </div>

        <div className="border-t border-line pt-4">
          <ButtonLink to="/schedule" variant="secondary">
            Back to schedule
          </ButtonLink>
        </div>
      </div>
    </AppShell>
  );
}
