import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Upload } from 'lucide-react';
import { AppShell } from '../components/layout';
import {
  Button,
  ButtonLink,
  Card,
  Field,
  Img,
  Tabs,
  Textarea,
} from '../components/ui';
import { usePlan, type MaterialTab } from '../state/PlanContext';
import { MAX_FILE_BYTES } from '../lib/analyze';

const MATERIAL_TABS: { value: MaterialTab; label: string }[] = [
  { value: 'upload', label: 'Upload file' },
  { value: 'paste', label: 'Paste text' },
  { value: 'type', label: 'Type chapters' },
];

export function MaterialPage() {
  const {
    material,
    uploadedFile,
    updateMaterial,
    setUploadedFile,
    setChaptersFromTyped,
    setErrorCode,
  } = usePlan();
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as MaterialTab) || material.tab;
  const [activeTab, setActiveTab] = useState<MaterialTab>(
    ['upload', 'paste', 'type'].includes(initialTab) ? initialTab : 'upload'
  );
  const [error, setError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();

  const handleTabChange = (tab: MaterialTab) => {
    setActiveTab(tab);
    updateMaterial({ tab });
    setError('');
  };

  const handleFileChange = (file?: File) => {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      setErrorCode('TOO_LARGE');
      setError('This file is larger than 10 MB.');
      setUploadedFile(null);
      updateMaterial({ fileName: '' });
      return;
    }
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const okExt = ['pdf', 'docx', 'txt', 'md', 'markdown', 'png', 'jpg', 'jpeg'].includes(ext);
    if (!okExt) {
      setErrorCode('UNSUPPORTED');
      setError('Unsupported file type. Use PDF, DOCX, TXT, MD, PNG, or JPG.');
      setUploadedFile(null);
      updateMaterial({ fileName: '' });
      return;
    }
    setUploadedFile(file);
    updateMaterial({ fileName: file.name });
    setError('');
  };

  const handlePrimary = () => {
    if (activeTab === 'type') {
      const lines = material.typedText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) {
        setError('Add at least one chapter line to continue.');
        return;
      }
      setChaptersFromTyped(lines);
      navigate('/plan/review');
      return;
    }

    const hasMaterial =
      Boolean(uploadedFile || material.fileName) || Boolean(material.pastedText.trim());
    if (!hasMaterial) {
      setError('Upload a file or paste text before analyzing.');
      return;
    }
    if (!material.consent) {
      setError('Please confirm the consent checkbox to analyze with AI.');
      return;
    }
    navigate('/plan/analyzing');
  };

  return (
    <AppShell
      breadcrumbs={[
        { label: 'Dashboard', to: '/' },
        { label: 'Material' },
      ]}
      step={2}
    >
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
          Step 2 · Add your material
        </h1>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_336px]">
          <Card className="flex flex-col gap-5">
            <Tabs
              ariaLabel="Material input mode"
              items={MATERIAL_TABS}
              value={activeTab}
              onChange={handleTabChange}
            />

            {activeTab === 'upload' ? (
              <div
                className="flex flex-col items-center justify-center gap-3 rounded-md border border-dashed border-line bg-surface-2 p-8 text-center"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFileChange(e.dataTransfer.files?.[0]);
                }}
              >
                <Img slot="upload" alt="Upload document illustration" />
                <Upload className="h-5 w-5 text-primary" aria-hidden="true" />
                <p className="text-sm font-medium text-ink">
                  Drag and drop a PDF, DOCX, TXT or image here
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md,image/png,image/jpeg"
                  className="sr-only"
                  aria-label="Choose material file"
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                />
                <Button
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose file
                </Button>
                <p className="text-xs text-muted">
                  {material.fileName ? `Selected: ${material.fileName}` : 'Max 10 MB'}
                </p>
              </div>
            ) : null}

            <Field
              label="Or paste text / type chapters (one per line)"
              htmlFor="material-textarea"
              error={error}
            >
              <Textarea
                id="material-textarea"
                value={activeTab === 'type' ? material.typedText : material.pastedText}
                onChange={(e) => {
                  setError('');
                  if (activeTab === 'type') {
                    updateMaterial({ typedText: e.target.value });
                  } else {
                    updateMaterial({ pastedText: e.target.value });
                  }
                }}
                placeholder={
                  activeTab === 'type'
                    ? 'Vectors\nLimits\nDifferentiation\nIntegration\nAnalytic Geometry'
                    : 'Paste your syllabus or list chapters here...'
                }
              />
            </Field>
          </Card>

          <Card className="flex h-fit flex-col gap-4">
            <h2 className="text-lg font-semibold text-ink">What happens next</h2>
            <ul className="list-disc space-y-2 pl-5 text-sm text-muted">
              <li>We extract chapters and key topics from your material.</li>
              <li>Each chapter gets an initial study-hour estimate.</li>
              <li>You review and edit everything before making your plan.</li>
            </ul>

            <label className="mt-2 flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-ink">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-primary"
                checked={material.consent}
                onChange={(e) => {
                  updateMaterial({ consent: e.target.checked });
                  setError('');
                }}
              />
              <span>
                I am 18+ and understand my file is sent to Google Gemini. It contains
                nothing personal or confidential.
              </span>
            </label>

            <p className="text-xs text-muted">
              Prefer no AI? Use Type chapters.
            </p>
          </Card>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-4">
          <ButtonLink to="/plan/setup" variant="secondary">
            Back
          </ButtonLink>
          <Button variant="primary" onClick={handlePrimary}>
            {activeTab === 'type' ? 'Continue to review' : 'Analyze with AI'}
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
