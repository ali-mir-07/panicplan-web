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
    <div className="border-b border-line bg-surface px-4 py-3 lg:px-10">
      <ol
        aria-label="Plan creation steps"
        className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-2"
      >
        {STEPS.map((step) => {
          const isDone = step.num < currentStep;
          const isCurrent = step.num === currentStep;
          return (
            <li
              key={step.num}
              aria-current={isCurrent ? 'step' : undefined}
              className="flex items-center gap-2 text-sm"
            >
              <span
                className={`inline-flex h-7 w-7 items-center justify-center rounded-pill border text-xs font-semibold ${
                  isCurrent
                    ? 'border-primary bg-primary text-primary-ink'
                    : isDone
                      ? 'border-muted bg-surface-2 text-ink'
                      : 'border-line bg-surface text-muted'
                }`}
              >
                {step.num}
              </span>
              <span
                className={
                  isCurrent
                    ? 'font-bold text-ink'
                    : isDone
                      ? 'font-medium text-ink'
                      : 'text-muted'
                }
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
