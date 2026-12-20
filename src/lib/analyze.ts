import mammoth from 'mammoth';
import { supabase } from './supabase';
import type { ChapterInput } from './planner';

export type AnalyzeErrorCode =
  | 'UNREADABLE'
  | 'UNSUPPORTED'
  | 'TOO_LARGE'
  | 'RATE_LIMITED';

export type AnalyzeConfidence = 'High' | 'Medium';

export interface AnalyzedChapter {
  title: string;
  topics: string[];
  estimatedHours: number;
  inferred?: boolean;
}

export type AnalyzeResult =
  | {
      ok: true;
      chapters: ChapterInput[];
      confidence: AnalyzeConfidence;
    }
  | {
      ok: false;
      code: AnalyzeErrorCode;
      aborted?: boolean;
    };

export const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ANALYZE_ERROR_DETAILS: Record<
  AnalyzeErrorCode,
  { reason: string; tips: string[] }
> = {
  UNREADABLE: {
    reason:
      'We could not extract chapters from this material. It may be scanned, blurry, password-protected, or empty.',
    tips: [
      'Export the file as a text-based PDF or TXT file.',
      'Paste just the table of contents into Paste text.',
      'Type your chapter titles directly to skip AI extraction.',
    ],
  },
  UNSUPPORTED: {
    reason:
      'This file format is not supported. Please use PDF, DOCX, TXT, MD, PNG, or JPG.',
    tips: [
      'Save or export your document as PDF, DOCX, or TXT.',
      'Take a clear PNG or JPG screenshot of the syllabus.',
      'Type your chapter titles directly instead.',
    ],
  },
  TOO_LARGE: {
    reason: 'This file is larger than the 10 MB limit.',
    tips: [
      'Upload only the table of contents or syllabus pages.',
      'Compress the PDF or resize large images under 10 MB.',
      'Copy and paste the chapter list into Paste text.',
    ],
  },
  RATE_LIMITED: {
    reason:
      'Too many analysis requests were sent in a short time. Please wait a moment and try again.',
    tips: [
      'Wait about a minute before retrying.',
      'Avoid uploading the same file repeatedly.',
      'Type your chapter titles directly to continue right away.',
    ],
  },
};

const DIRECT_MIME_MAP: Record<string, string> = {
  'application/pdf': 'application/pdf',
  'text/plain': 'text/plain',
  'text/markdown': 'text/markdown',
  'image/png': 'image/png',
  'image/jpeg': 'image/jpeg',
};

function inferMimeType(file: File): string | null {
  const lowerType = file.type.toLowerCase();
  if (DIRECT_MIME_MAP[lowerType]) return DIRECT_MIME_MAP[lowerType];
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pdf') return 'application/pdf';
  if (ext === 'txt') return 'text/plain';
  if (ext === 'md' || ext === 'markdown') return 'text/markdown';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'docx') return 'docx';
  return null;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function isErrorCode(val: unknown): val is AnalyzeErrorCode {
  return (
    val === 'UNREADABLE' ||
    val === 'UNSUPPORTED' ||
    val === 'TOO_LARGE' ||
    val === 'RATE_LIMITED'
  );
}

function toChapterInputs(raw: AnalyzedChapter[]): ChapterInput[] {
  const now = Date.now();
  return raw.slice(0, 25).map((ch, idx) => ({
    id: `ch-ai-${idx}-${now}`,
    title: ch.title.trim(),
    topics: Array.isArray(ch.topics) ? ch.topics.slice(0, 6).join(', ') : '',
    hours: Math.min(8, Math.max(0.5, Number(ch.estimatedHours) || 1)),
    importance: 2,
    weakness: 2,
  }));
}

export async function prepareAnalyzePayload(input: {
  file?: File | null;
  text?: string;
}): Promise<
  | { ok: true; body: Record<string, string> }
  | { ok: false; code: AnalyzeErrorCode }
> {
  if (input.file) {
    if (input.file.size > MAX_FILE_BYTES) {
      return { ok: false, code: 'TOO_LARGE' };
    }
    const mime = inferMimeType(input.file);
    if (!mime) {
      return { ok: false, code: 'UNSUPPORTED' };
    }
    if (mime === 'docx') {
      try {
        const buffer = await input.file.arrayBuffer();
        const extracted = await mammoth.extractRawText({ arrayBuffer: buffer });
        const text = extracted.value.trim();
        if (!text) return { ok: false, code: 'UNREADABLE' };
        return { ok: true, body: { text } };
      } catch {
        return { ok: false, code: 'UNREADABLE' };
      }
    }
    const buffer = await input.file.arrayBuffer();
    const dataBase64 = arrayBufferToBase64(buffer);
    return {
      ok: true,
      body: {
        fileName: input.file.name,
        mimeType: mime,
        dataBase64,
      },
    };
  }

  const trimmed = (input.text ?? '').trim();
  if (!trimmed) {
    return { ok: false, code: 'UNREADABLE' };
  }
  if (new TextEncoder().encode(trimmed).length > MAX_FILE_BYTES) {
    return { ok: false, code: 'TOO_LARGE' };
  }
  return { ok: true, body: { text: trimmed } };
}

export async function analyzeMaterial(
  input: { file?: File | null; text?: string },
  options?: { signal?: AbortSignal }
): Promise<AnalyzeResult> {
  const prepared = await prepareAnalyzePayload(input);
  if (!prepared.ok) {
    return prepared;
  }

  if (options?.signal?.aborted) {
    return { ok: false, code: 'UNREADABLE', aborted: true };
  }

  if (!supabase) {
    return { ok: false, code: 'UNREADABLE' };
  }

  try {
    const invokePromise = supabase.functions.invoke('analyze-material', {
      body: prepared.body,
    });

    const result = await new Promise<{ data: unknown; error: unknown }>(
      (resolve, reject) => {
        const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
        options?.signal?.addEventListener('abort', onAbort, { once: true });
        invokePromise.then(
          (res) => {
            options?.signal?.removeEventListener('abort', onAbort);
            resolve(res);
          },
          (err) => {
            options?.signal?.removeEventListener('abort', onAbort);
            reject(err);
          }
        );
      }
    );

    if (result.error) {
      const maybeData = result.data as { error?: unknown } | null;
      if (maybeData && isErrorCode(maybeData.error)) {
        return { ok: false, code: maybeData.error };
      }
      return { ok: false, code: 'UNREADABLE' };
    }

    const payload = result.data as {
      chapters?: AnalyzedChapter[];
      confidence?: unknown;
      error?: unknown;
    } | null;

    if (!payload) {
      return { ok: false, code: 'UNREADABLE' };
    }
    if (isErrorCode(payload.error)) {
      return { ok: false, code: payload.error };
    }
    if (!Array.isArray(payload.chapters) || payload.chapters.length === 0) {
      return { ok: false, code: 'UNREADABLE' };
    }

    const confidence: AnalyzeConfidence =
      payload.confidence === 'High' ? 'High' : 'Medium';

    return {
      ok: true,
      chapters: toChapterInputs(payload.chapters),
      confidence,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, code: 'UNREADABLE', aborted: true };
    }
    return { ok: false, code: 'UNREADABLE' };
  }
}
