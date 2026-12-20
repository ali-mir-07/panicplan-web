# Status
P1 complete: Vite + React + TS + Tailwind v4 UI shell, 13 screens, theme tokens.
P2 complete: pure planner engine in `src/lib/planner` with 13 passing Vitest tests.
P3 complete: Supabase anon auth + Postgres schema (`supabase/migrations/001_init.sql`) + `db.ts` wired.
P4 complete: Gemini Edge Function + client analysis helper wired (nothing deployed).
Added `mammoth`: extracts raw text from `.docx` files in the browser before sending to the Edge Function.
Added `supabase/functions/analyze-material/index.ts` (Deno, CORS, JWT on, 10 MB cap, schema validation/clamping).
Added `src/lib/analyze.ts` (PDF/TXT/MD/PNG/JPG direct, DOCX via mammoth, UNSUPPORTED/TOO_LARGE checks).
Wired Material (`Max 10 MB`, consent required), Analyzing (progress states, 60 s timeout, AbortController Cancel), Review (confidence chip), and Error (code-specific copy).
Verified: `npm test` (13/13 passed), `npm run build` passed. Next: P5 (theme & visual polish).
