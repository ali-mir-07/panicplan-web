import { Trash2, Plus } from 'lucide-react';
import { AppShell } from '../components/layout';
import {
  Button,
  ButtonLink,
  Card,
  Chip,
  Input,
  Table,
  Td,
  Th,
} from '../components/ui';
import { usePlan } from '../state/PlanContext';

export function ReviewPage() {
  const {
    chapters,
    neededHours,
    analysisConfidence,
    addChapter,
    updateChapter,
    removeChapter,
  } = usePlan();
  const confidenceLabel = analysisConfidence ?? 'Medium';

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Review chapters' },
      ]}
      step={3}
    >
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Step 3 · Review the chapters
        </h1>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card className="flex flex-col gap-4">
            {chapters.length === 0 ? (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <p className="text-sm font-medium text-ink">No chapters added yet</p>
                <p className="text-xs text-muted">
                  Add a chapter below or go back to upload your syllabus.
                </p>
              </div>
            ) : (
              <Table>
                <thead>
                  <tr>
                    <Th>#</Th>
                    <Th>Chapter</Th>
                    <Th>Topics</Th>
                    <Th>Est. hours</Th>
                    <Th>Remove</Th>
                  </tr>
                </thead>
                <tbody>
                  {chapters.map((ch, idx) => (
                    <tr key={ch.id}>
                      <Td className="text-muted">{idx + 1}</Td>
                      <Td className="min-w-[180px]">
                        <Input
                          aria-label={`Chapter ${idx + 1} title`}
                          value={ch.title}
                          onChange={(e) =>
                            updateChapter(ch.id, { title: e.target.value })
                          }
                        />
                      </Td>
                      <Td className="min-w-[200px] text-xs text-muted">
                        {ch.topics}
                      </Td>
                      <Td className="w-28">
                        <Input
                          aria-label={`Chapter ${idx + 1} estimated hours`}
                          type="number"
                          min={0.5}
                          max={40}
                          step={0.5}
                          value={ch.hours}
                          onChange={(e) =>
                            updateChapter(ch.id, {
                              hours: parseFloat(e.target.value) || 0,
                            })
                          }
                        />
                      </Td>
                      <Td className="w-20">
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove ${ch.title}`}
                          onClick={() => removeChapter(ch.id)}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}

            <div>
              <Button variant="secondary" onClick={addChapter}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                + Add chapter
              </Button>
            </div>
          </Card>

          <Card className="flex h-fit flex-col gap-4">
            <h2 className="text-lg font-semibold text-ink">What the AI found</h2>
            <div className="flex flex-col gap-1 text-sm">
              <p className="font-semibold text-ink">{chapters.length} chapters</p>
              <p className="text-muted">{neededHours} h estimated in total</p>
            </div>
            <div>
              <Chip tone={confidenceLabel === 'High' ? 'success' : 'warning'}>
                Confidence: {confidenceLabel}
              </Chip>
            </div>
            <p className="text-xs text-muted">
              Hours are estimates based on chapter length and topic count. Edit any row
              that feels too high or too low before rating.
            </p>
          </Card>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
          <ButtonLink to="/plan/material" variant="secondary">
            Back
          </ButtonLink>
          <ButtonLink to="/plan/rate" variant="primary">
            Continue to rating
          </ButtonLink>
        </div>
      </div>
    </AppShell>
  );
}
