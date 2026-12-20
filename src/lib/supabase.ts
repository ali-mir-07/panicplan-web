import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

export interface SessionResult {
  ok: boolean;
  session: Session | null;
  error?: string;
}

export async function ensureAnonymousSession(): Promise<SessionResult> {
  if (!supabase) {
    return { ok: false, session: null, error: 'Supabase environment variables are not configured.' };
  }

  try {
    const { data: sessionData, error: getErr } = await supabase.auth.getSession();
    if (getErr) {
      return { ok: false, session: null, error: getErr.message };
    }
    if (sessionData.session) {
      return { ok: true, session: sessionData.session };
    }

    const { data: signInData, error: signInErr } = await supabase.auth.signInAnonymously();
    if (signInErr) {
      return { ok: false, session: null, error: signInErr.message };
    }
    return { ok: true, session: signInData.session };
  } catch (err) {
    return {
      ok: false,
      session: null,
      error: err instanceof Error ? err.message : 'Unable to reach saving service.',
    };
  }
}
