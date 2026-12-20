import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout';
import {
  Button,
  ButtonLink,
  Card,
  Field,
  Input,
  Segmented,
} from '../components/ui';
import { usePlan, type PlanType } from '../state/PlanContext';
import { validateSetup } from '../lib/planner';

const TYPE_OPTIONS: { value: PlanType; label: string }[] = [
  { value: 'Exam', label: 'Exam' },
  { value: 'Assignment', label: 'Assignment' },
  { value: 'Book / course', label: 'Book / course' },
  { value: 'Other', label: 'Other' },
];

export function SetupPage() {
  const { setup, chapters, updateSetup, availableHours } = usePlan();
  const navigate = useNavigate();
  const [errors, setErrors] = useState<{
    deadline?: string;
    hours?: string;
    chapters?: string;
  }>({});

  const validate = () => {
    const result = validateSetup(
      {
        deadlineDate: setup.deadlineDate,
        deadlineTime: setup.deadlineTime,
        hoursPerDay: setup.hoursPerDay,
        chapters,
      },
      new Date()
    );
    setErrors(result.errors);
    return result.valid;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (validate()) {
      navigate('/plan/material');
    }
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'New rescue plan' },
      ]}
      step={1}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-6" noValidate>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Step 1 · What is the deadline?
        </h1>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card className="flex flex-col gap-5">
            <Field label="Plan name" htmlFor="plan-name">
              <Input
                id="plan-name"
                value={setup.name}
                onChange={(e) => updateSetup({ name: e.target.value })}
                placeholder="e.g. Calculus Midterm"
              />
            </Field>

            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium text-ink">Type</span>
              <Segmented
                ariaLabel="Plan type"
                options={TYPE_OPTIONS}
                value={setup.type}
                onChange={(value) => updateSetup({ type: value })}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field
                label="Deadline date"
                htmlFor="deadline-date"
                error={errors.deadline}
              >
                <Input
                  id="deadline-date"
                  type="date"
                  value={setup.deadlineDate}
                  onChange={(e) => updateSetup({ deadlineDate: e.target.value })}
                />
              </Field>
              <Field label="Deadline time" htmlFor="deadline-time">
                <Input
                  id="deadline-time"
                  type="time"
                  value={setup.deadlineTime}
                  onChange={(e) => updateSetup({ deadlineTime: e.target.value })}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field
                label="Free hours per day"
                htmlFor="hours-per-day"
                hint="0.5 to 16 hours"
                error={errors.hours}
              >
                <Input
                  id="hours-per-day"
                  type="number"
                  min={0.5}
                  max={16}
                  step={0.5}
                  value={setup.hoursPerDay}
                  onChange={(e) =>
                    updateSetup({ hoursPerDay: parseFloat(e.target.value) })
                  }
                />
              </Field>
              <Field label="Daily start time" htmlFor="start-time">
                <Input
                  id="start-time"
                  type="time"
                  value={setup.startTime}
                  onChange={(e) => updateSetup({ startTime: e.target.value })}
                />
              </Field>
              <Field label="Days left (auto)" htmlFor="days-left">
                <Input
                  id="days-left"
                  type="text"
                  readOnly
                  value={`${setup.daysLeft} ${setup.daysLeft === 1 ? 'day' : 'days'}`}
                  className="bg-surface-2 text-muted"
                />
              </Field>
            </div>
            {errors.chapters ? (
              <p role="alert" className="text-xs font-medium text-danger">
                {errors.chapters}
              </p>
            ) : null}
          </Card>

          <Card className="flex h-fit flex-col gap-4">
            <h2 className="text-lg font-semibold text-ink">Your time budget</h2>
            <p className="text-4xl font-bold tracking-tight text-ink">
              {availableHours} h
            </p>
            <p className="text-sm text-muted">
              {setup.daysLeft} days × {Number.isFinite(setup.hoursPerDay) ? setup.hoursPerDay : 0} h per day
            </p>
            <div className="rounded-md border border-line bg-surface-2 p-3 text-xs text-muted">
              Tip: leave a little buffer each day for short breaks and review so your plan
              stays realistic.
            </div>
          </Card>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
          <ButtonLink to="/" variant="secondary">
            Cancel
          </ButtonLink>
          <Button type="submit" variant="primary">
            Continue to material
          </Button>
        </div>
      </form>
    </AppShell>
  );
}
