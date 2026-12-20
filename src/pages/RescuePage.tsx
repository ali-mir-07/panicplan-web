import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout';
import { Button, ButtonLink, Card, Chip } from '../components/ui';
import { usePlan } from '../state/PlanContext';
import type { RescueOptionId } from '../lib/planner';

export function RescuePage() {
  const { gapHours, rescueOptions, applyRescueOption } = usePlan();
  const navigate = useNavigate();

  const handleChoose = async (id: RescueOptionId) => {
    await applyRescueOption(id);
    navigate('/schedule');
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Your plan', to: '/plan/result' },
        { label: 'Rescue options' },
      ]}
      step={5}
    >
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Close the {gapHours} h gap
          </h1>
          <p className="mt-1 text-sm text-muted">
            Pick one trade-off so your schedule fits the time you actually have.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {rescueOptions.map((opt) => (
            <Card key={opt.id} className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-base font-semibold text-ink">{opt.title}</h2>
                <Chip tone={opt.closesGap && opt.id === 'A' ? 'solid' : 'outline'}>
                  {opt.tag}
                </Chip>
              </div>
              <p className="text-sm text-muted">{opt.description}</p>
              <div className="rounded-md border border-line bg-surface-2 p-3 text-xs">
                <p className="mb-1.5 font-semibold uppercase tracking-wide text-ink">
                  After this choice
                </p>
                <p className="mb-1.5 font-medium text-ink">
                  Needs {opt.neededHours} h · Has {opt.availableHours} h · {opt.status}
                </p>
                <ul className="list-disc space-y-1 pl-4 text-muted">
                  {opt.changes.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
              <div className="mt-auto pt-2">
                <Button
                  variant={opt.id === 'A' ? 'primary' : 'secondary'}
                  className="w-full"
                  onClick={() => void handleChoose(opt.id)}
                >
                  Choose option {opt.id}
                </Button>
              </div>
            </Card>
          ))}
        </div>

        <div className="border-t border-line pt-4">
          <ButtonLink to="/plan/result" variant="secondary">
            Back to plan
          </ButtonLink>
        </div>
      </div>
    </AppShell>
  );
}
