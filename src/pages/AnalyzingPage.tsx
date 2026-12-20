import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AppShell } from '../components/layout';
import { Button, Card, Chip, Img, ProgressBar } from '../components/ui';
import { usePlan } from '../state/PlanContext';
import { analyzeMaterial } from '../lib/analyze';

export function AnalyzingPage() {
  const navigate = useNavigate();
  const {
    uploadedFile,
    material,
    applyAnalyzedChapters,
    setErrorCode,
  } = usePlan();

  const [stepIndex, setStepIndex] = useState<1 | 2 | 3>(1);
  const [progress, setProgress] = useState(25);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    controllerRef.current = controller;

    const timeoutId = window.setTimeout(() => {
      controller.abort();
      setErrorCode('UNREADABLE');
      navigate('/plan/error', { replace: true });
    }, 60_000);

    const step2Timer = window.setTimeout(() => {
      setStepIndex(2);
      setProgress(55);
    }, 600);

    const step3Timer = window.setTimeout(() => {
      setStepIndex(3);
      setProgress(85);
    }, 2500);

    void (async () => {
      const res = await analyzeMaterial(
        {
          file: uploadedFile,
          text: uploadedFile ? undefined : material.pastedText,
        },
        { signal: controller.signal }
      );

      window.clearTimeout(timeoutId);
      window.clearTimeout(step2Timer);
      window.clearTimeout(step3Timer);

      if (controller.signal.aborted) {
        return;
      }

      if (res.ok) {
        setProgress(100);
        applyAnalyzedChapters(res.chapters, res.confidence);
        navigate('/plan/review', { replace: true });
      } else if (!res.aborted) {
        setErrorCode(res.code);
        navigate('/plan/error', { replace: true });
      }
    })();

    return () => {
      window.clearTimeout(timeoutId);
      window.clearTimeout(step2Timer);
      window.clearTimeout(step3Timer);
      controller.abort();
    };
  }, [uploadedFile, material.pastedText, applyAnalyzedChapters, setErrorCode, navigate]);

  const handleCancel = () => {
    controllerRef.current?.abort();
    navigate('/plan/material');
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Analyzing' },
      ]}
      step={2}
    >
      <div className="mx-auto flex max-w-xl flex-col items-center justify-center py-8">
        <Card className="flex w-full flex-col items-center gap-6 text-center">
          <Img slot="analyzing" alt="Analyzing material illustration" />
          <Loader2
            className="h-7 w-7 animate-spin text-primary"
            aria-hidden="true"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">
              Reading your syllabus…
            </h1>
            <p className="mt-1 text-sm text-muted">
              This usually takes 10 to 20 seconds.
            </p>
          </div>

          <ul className="flex w-full flex-col gap-3 text-left text-sm">
            <li className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface-2 px-4 py-3">
              <span className="font-medium text-ink">File received</span>
              <Chip tone="success">Done</Chip>
            </li>
            <li className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3">
              <span className="font-medium text-ink">Finding chapters and topics</span>
              <Chip tone={stepIndex > 2 ? 'success' : stepIndex === 2 ? 'solid' : 'outline'}>
                {stepIndex > 2 ? 'Done' : stepIndex === 2 ? 'In progress' : 'Waiting'}
              </Chip>
            </li>
            <li className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3">
              <span className={stepIndex === 3 ? 'font-medium text-ink' : 'text-muted'}>
                Estimating hours per chapter
              </span>
              <Chip tone={stepIndex === 3 ? 'solid' : 'outline'}>
                {stepIndex === 3 ? 'In progress' : 'Waiting'}
              </Chip>
            </li>
          </ul>

          <div className="w-full">
            <ProgressBar value={progress} label="Analysis progress" />
          </div>

          <div className="flex flex-col items-center gap-3">
            <Button variant="secondary" onClick={handleCancel}>
              Cancel
            </Button>
            <Link
              to="/plan/material?tab=type"
              className="text-sm text-muted underline hover:text-ink"
            >
              Taking too long? Type your chapters instead.
            </Link>
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
