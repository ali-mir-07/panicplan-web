import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  MinusCircle,
  Zap,
} from 'lucide-react';
import { AppShell } from '../components/layout';
import {
  Banner,
  Button,
  ButtonLink,
  Card,
  Chip,
  Img,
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

  const coveragePct =
    availableHours > 0 ? Math.min(100, Math.round((plannedHours / availableHours) * 100)) : 0;
  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - coveragePct / 100);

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
            <Img
              slot={fitStatus === 'FITS' ? 'result-fit' : 'result-risk'}
              alt={fitStatus === 'FITS' ? 'Plan fits' : 'Plan at risk'}
              className="!h-14 !w-20 shrink-0"
            />
            <Chip
              tone={
                fitStatus === 'SHORT'
                  ? 'danger'
                  : fitStatus === 'TIGHT'
                    ? 'warning'
                    : 'success'
              }
              icon={
                fitStatus === 'SHORT' ? (
                  <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                ) : fitStatus === 'TIGHT' ? (
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                )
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
                        icon={
                          ch.action === 'STUDY' ? (
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : ch.action === 'SKIM' ? (
                            <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          )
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
            <div className="flex items-center gap-4">
              <svg
                viewBox="0 0 100 100"
                className="h-24 w-24 shrink-0"
                role="img"
                aria-label={`${coveragePct}% coverage`}
              >
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--color-surface-2)"
                  strokeWidth="10"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--color-primary)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  transform="rotate(-90 50 50)"
                  style={{ transition: 'stroke-dashoffset 250ms ease-out' }}
                />
                <text
                  x="50"
                  y="54"
                  textAnchor="middle"
                  className="fill-ink text-sm font-bold"
                >
                  {coveragePct}%
                </text>
              </svg>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-semibold text-ink">
                  {plannedHours} h of {availableHours} h planned
                </p>
                <p className="text-xs text-muted">
                  {studyCount} Study · {skimCount} Skim · {skipCount} Skip
                </p>
              </div>
            </div>
            <ProgressBar
              value={plannedHours}
              max={Math.max(availableHours, 1)}
              label="Planned coverage"
            />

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
