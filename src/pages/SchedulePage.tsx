import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout';
import { ReplanModal } from '../components/ReplanModal';
import {
  Button,
  Card,
  Chip,
  Img,
  ProgressBar,
  Tabs,
} from '../components/ui';
import { usePlan } from '../state/PlanContext';
import type { ScheduleTask } from '../lib/planner';

export function SchedulePage() {
  const {
    schedule,
    selectActiveTask,
    openReplanModal,
    canUndoReplan,
    undoReplan,
  } = usePlan();
  const [day, setDay] = useState<string>('1');
  const navigate = useNavigate();

  const maxDay = Math.max(3, ...schedule.map((t) => t.day));
  const dayTabs = Array.from({ length: maxDay }, (_, idx) => {
    const num = idx + 1;
    return {
      value: String(num),
      label: num === 1 ? 'Day 1 · Today' : `Day ${num}`,
    };
  });

  const dayTasks = schedule.filter((t) => t.day === Number(day));
  const todayStudyTasks = schedule.filter(
    (t) => t.day === 1 && (t.kind === 'study' || t.kind === 'skim')
  );
  const todayBreaks = schedule.filter(
    (t) => t.day === 1 && (t.kind === 'break' || t.kind === 'lunch')
  );
  const todayMinutes = todayStudyTasks.reduce((s, t) => s + t.durationMin, 0);
  const doneCount = todayStudyTasks.filter((t) => t.status === 'done').length;

  const handleStartFirst = () => {
    const first = todayStudyTasks[0];
    if (first) {
      selectActiveTask(first.id);
    }
    navigate('/focus');
  };

  const renderBlockClass = (task: ScheduleTask) => {
    if (task.kind === 'study') {
      return 'border border-primary/20 border-l-4 border-l-primary bg-surface text-ink shadow-card';
    }
    if (task.kind === 'skim') {
      return 'border border-dashed border-accent/40 border-l-4 border-l-accent bg-accent-soft/50 text-ink';
    }
    return 'border border-line bg-surface-2/80 text-muted';
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Schedule' },
      ]}
    >
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Your schedule
          </h1>
          {canUndoReplan ? (
            <Button variant="secondary" onClick={undoReplan}>
              Undo re-plan
            </Button>
          ) : null}
        </div>

        <Tabs
          ariaLabel="Schedule days"
          items={dayTabs}
          value={day}
          onChange={setDay}
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card className="flex flex-col gap-3">
            {dayTasks.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <Img slot="empty-schedule" alt="Empty schedule illustration" />
                <p className="text-sm text-muted">
                  No tasks scheduled for this day.
                </p>
              </div>
            ) : (
              dayTasks.map((task) => (
                <div
                  key={task.id}
                  className="grid grid-cols-1 gap-2 sm:grid-cols-[110px_1fr] sm:items-stretch"
                >
                  <div className="flex items-center text-xs font-medium text-muted">
                    {task.startLabel} – {task.endLabel}
                  </div>
                  <div
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-md px-4 py-3 ${renderBlockClass(
                      task
                    )}`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{task.title}</p>
                      <p className="text-xs text-muted">{task.topics}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted">
                        {task.durationMin} min
                      </span>
                      <Chip
                        tone={
                          task.kind === 'study'
                            ? 'solid'
                            : task.kind === 'skim'
                              ? 'outline'
                              : 'neutral'
                        }
                      >
                        {task.kind === 'study'
                          ? 'Study'
                          : task.kind === 'skim'
                            ? 'Skim'
                            : task.kind === 'lunch'
                              ? 'Lunch'
                              : 'Break'}
                      </Chip>
                      {task.status === 'done' ? (
                        <Chip tone="success">DONE</Chip>
                      ) : task.status === 'skipped' ? (
                        <Chip tone="dashed">SKIPPED</Chip>
                      ) : null}
                    </div>
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card className="flex h-fit flex-col gap-4">
            <h2 className="text-lg font-semibold text-ink">Today</h2>
            <p className="text-sm font-medium text-ink">
              {(todayMinutes / 60).toFixed(1)} h planned
            </p>
            <p className="text-xs text-muted">
              {todayStudyTasks.length} tasks · {todayBreaks.length} breaks
            </p>
            <ProgressBar
              value={doneCount}
              max={Math.max(todayStudyTasks.length, 1)}
              label="Today progress"
            />
            <div className="flex flex-col gap-2">
              <Button variant="primary" onClick={handleStartFirst}>
                Start first task
              </Button>
              <Button variant="secondary" onClick={openReplanModal}>
                Re-plan remaining
              </Button>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-line pt-3">
              <Chip tone="solid">Study</Chip>
              <Chip tone="outline">Skim</Chip>
              <Chip tone="neutral">Break / Lunch</Chip>
            </div>
            <p className="text-xs text-muted">
              Finish each block in Focus mode to keep your progress bar up to date.
            </p>
          </Card>
        </div>
      </div>

      <ReplanModal />
    </AppShell>
  );
}
