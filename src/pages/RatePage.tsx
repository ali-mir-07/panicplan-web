import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout';
import {
  Button,
  ButtonLink,
  Card,
  Segmented,
  Table,
  Td,
  Th,
} from '../components/ui';
import { usePlan } from '../state/PlanContext';

const RATING_OPTIONS: { value: 1 | 2 | 3; label: string }[] = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
];

export function RatePage() {
  const { chapters, plan, updateChapter, persistCurrentPlan, isSaving } = usePlan();
  const navigate = useNavigate();
  const topChapter = plan.topPriority;

  const handleMakePlan = async () => {
    await persistCurrentPlan();
    navigate('/plan/result');
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Rate chapters' },
      ]}
      step={4}
    >
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Step 4 · Rate each chapter
        </h1>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card>
            {chapters.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">
                No chapters to rate. Go back to add chapters.
              </p>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>Chapter</Th>
                    <Th>Importance</Th>
                    <Th>Weakness</Th>
                    <Th>Hours</Th>
                  </tr>
                </thead>
                <tbody>
                  {chapters.map((ch) => (
                    <tr key={ch.id}>
                      <Td>
                        <div className="font-medium text-ink">{ch.title}</div>
                        <div className="text-xs text-muted">{ch.topics}</div>
                      </Td>
                      <Td>
                        <Segmented
                          ariaLabel={`Importance for ${ch.title}`}
                          options={RATING_OPTIONS}
                          value={ch.importance}
                          onChange={(val) =>
                            updateChapter(ch.id, { importance: val })
                          }
                        />
                      </Td>
                      <Td>
                        <Segmented
                          ariaLabel={`Weakness for ${ch.title}`}
                          options={RATING_OPTIONS}
                          value={ch.weakness}
                          onChange={(val) =>
                            updateChapter(ch.id, { weakness: val })
                          }
                        />
                      </Td>
                      <Td className="whitespace-nowrap text-muted">{ch.hours} h</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card>

          <Card className="flex h-fit flex-col gap-4">
            <h2 className="text-lg font-semibold text-ink">How priority works</h2>
            <p className="text-sm text-muted">
              Rate each chapter from 1 (low) to 3 (high) for exam importance and your
              current weakness. Defaults are 2 and 2.
            </p>
            <div className="rounded-md border border-line bg-surface-2 p-3 text-sm font-medium text-ink">
              Priority = importance × weakness ÷ hours
            </div>
            {topChapter ? (
              <div className="border-t border-line pt-3">
                <p className="text-xs uppercase tracking-wide text-muted">
                  Top priority chapter
                </p>
                <p className="mt-1 text-base font-semibold text-ink">
                  {topChapter.title}
                </p>
              </div>
            ) : null}
          </Card>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
          <ButtonLink to="/plan/review" variant="secondary">
            Back
          </ButtonLink>
          <Button
            variant="primary"
            disabled={isSaving}
            onClick={() => void handleMakePlan()}
          >
            {isSaving ? 'Saving…' : 'Make my plan'}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
