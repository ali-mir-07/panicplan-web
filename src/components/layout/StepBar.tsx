import { Check } from 'lucide-react';

const STEPS = [
  { num: 1, label: 'Setup' },
  { num: 2, label: 'Material' },
  { num: 3, label: 'Review' },
  { num: 4, label: 'Rate' },
  { num: 5, label: 'Plan' },
];

export interface StepBarProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
}

export function StepBar({ currentStep }: StepBarProps) {
  return (
    <div className="border-b border-line bg-surface/90 px-4 py-3 lg:px-10">
      <ol
        aria-label="Plan creation steps"
        className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-2 gap-y-2 sm:gap-x-3"
      >
        {STEPS.map((step, idx) => {
          const isDone = step.num < currentStep;
          const isCurrent = step.num === currentStep;
          return (
            <li
              key={step.num}
              aria-current={isCurrent ? 'step' : undefined}
              className="flex items-center gap-2 text-sm"
            >
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-pill border text-xs font-bold transition-colors ${
                  isCurrent
                    ? 'border-primary bg-primary text-primary-ink shadow-card'
                    : isDone
                      ? 'border-success/30 bg-success-soft text-success'
                      : 'border-line bg-surface-2 text-muted'
                }`}
              >
                {isDone ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : step.num}
              </span>
              <span
                className={
                  isCurrent
                    ? 'font-bold text-ink'
                    : isDone
                      ? 'font-semibold text-success'
                      : 'text-muted'
                }
              >
                {step.label}
              </span>
              {idx < STEPS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={`hidden h-0.5 w-6 rounded-pill sm:inline-block ${
                    isDone ? 'bg-success/50' : 'bg-line'
                  }`}
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
