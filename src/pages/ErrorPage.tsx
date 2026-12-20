import { AlertCircle } from 'lucide-react';
import { AppShell } from '../components/layout';
import { ButtonLink, Card, Img } from '../components/ui';
import { usePlan } from '../state/PlanContext';
import { ANALYZE_ERROR_DETAILS } from '../lib/analyze';

export function ErrorPage() {
  const { errorCode } = usePlan();
  const details = ANALYZE_ERROR_DETAILS[errorCode] ?? ANALYZE_ERROR_DETAILS.UNREADABLE;

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Error' },
      ]}
      step={2}
    >
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-8">
        <Card className="flex w-full flex-col items-center gap-5 text-center">
          <Img slot="error" alt="File error illustration" />
          <div className="flex h-10 w-10 items-center justify-center rounded-pill border border-danger/20 bg-danger-soft text-danger">
            <AlertCircle className="h-5 w-5" aria-hidden="true" />
          </div>

          <div>
            <h1 className="font-display text-2xl font-bold text-ink">
              We could not read this file
            </h1>
            <p className="mt-1 text-sm text-muted">{details.reason}</p>
          </div>

          <div className="w-full rounded-md border border-line bg-surface-2 p-4 text-left text-sm">
            <p className="mb-2 font-semibold text-ink">Try this</p>
            <ul className="list-disc space-y-1 pl-5 text-muted">
              {details.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <ButtonLink to="/plan/material" variant="secondary">
              Try another file
            </ButtonLink>
            <ButtonLink to="/plan/material?tab=type" variant="primary">
              Type chapters instead
            </ButtonLink>
          </div>

          <p className="text-xs font-mono text-muted">Error code: {errorCode}</p>
        </Card>
      </div>
    </AppShell>
  );
}
