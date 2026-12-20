import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout';
import {
  Banner,
  Button,
  ButtonLink,
  Card,
  Chip,
  ProgressBar,
  Table,
  Td,
  Th,
} from '../components/ui';
import { usePlan } from '../state/PlanContext';

export function ResultPage() {
  const { plan, persistCurrentSchedule, isSaving } = usePlan();
  const navigate = useNavigate();
  const {
    chapters,
    availableHours,
    neededHours,
    plannedHours,
    gapHours,
    status: fitStatus,
    studyCount,
    skimCount,
    skipCount,
  } = plan;

  const handleBuildSchedule = async () => {
    await persistCurrentSchedule();
    navigate('/schedule');
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Your plan' },
      ]}
      step={5}
    >
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Step 5 · Your plan result
        </h1>

        <Banner>
          <div className="flex flex-wrap items-center gap-3">
            <Chip
              tone={
                fitStatus === 'SHORT'
                  ? 'danger'
                  : fitStatus === 'TIGHT'
                    ? 'warning'
                    : 'success'
              }
            >
              {fitStatus}
            </Chip>
            <p className="text-sm font-medium text-ink">
              You need {neededHours} h but have {availableHours} h. The gap is {gapHours} h.
            </p>
          </div>
          {fitStatus === 'SHORT' ? (
            <ButtonLink to="/plan/rescue" variant="primary" size="sm">
              See rescue options
            </ButtonLink>
          ) : null}
        </Banner>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card>
            <Table>
              <thead>
                <tr>
                  <Th>#</Th>
                  <Th>Chapter</Th>
                  <Th>Needs</Th>
                  <Th>Action</Th>
                  <Th>Planned</Th>
                </tr>
              </thead>
              <tbody>
                {chapters.map((ch, idx) => (
                  <tr key={ch.id}>
                    <Td className="text-muted">{idx + 1}</Td>
                    <Td>
                      <div className="font-medium text-ink">{ch.title}</div>
                      <div className="text-xs text-muted">Score {ch.score.toFixed(1)}</div>
                    </Td>
                    <Td className="text-muted">{ch.hours} h</Td>
                    <Td>
                      <Chip
                        tone={
                          ch.action === 'STUDY'
                            ? 'solid'
                            : ch.action === 'SKIM'
                              ? 'outline'
                              : 'dashed'
                        }
                      >
                        {ch.action}
                      </Chip>
                    </Td>
                    <Td className="font-medium text-ink">{ch.plannedHours} h</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>

          <Card className="flex h-fit flex-col gap-4">
            <h2 className="text-lg font-semibold text-ink">Coverage</h2>
            <p className="text-sm font-medium text-ink">
              {plannedHours} h of {availableHours} h planned
            </p>
            <ProgressBar
              value={plannedHours}
              max={Math.max(availableHours, 1)}
              label="Planned coverage"
            />
            <p className="text-xs text-muted">
              {studyCount} Study · {skimCount} Skim · {skipCount} Skip
            </p>

            <div className="mt-2 flex flex-col gap-2">
              <Button
                variant="primary"
                disabled={isSaving}
                onClick={() => void handleBuildSchedule()}
              >
                {isSaving ? 'Saving…' : 'Build my schedule'}
              </Button>
              <ButtonLink to="/plan/rescue" variant="secondary">
                Rescue options
              </ButtonLink>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
