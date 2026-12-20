# Inputs needed from the user (ask only when the phase needs it)
- P1, P2: nothing.
- P3: .env.local with VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (user creates the file; you only check they are set). User enables Auth > Anonymous sign-ins and runs the SQL you give them in the Supabase SQL editor.
- P4: user adds GEMINI_API_KEY and GEMINI_MODEL in Supabase > Edge Functions > Secrets, and deploys the function (give exact CLI or dashboard steps).
- Never needed: Supabase secret/service_role key, database password. Never ask for any key in chat.
