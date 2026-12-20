# PanicPlan Web: agent rules (read on every task)
Product: deadline/exam rescue planner. DESKTOP-FIRST responsive web app (Vite + React + TypeScript + Tailwind). Context is in docs/. Read only the files the current prompt names.

1. Do only the phase named in the prompt. Nothing extra.
2. Follow docs/SCREENS.md (13 screens: layout, copy, link targets). Do not invent screens or rewrite copy.
3. THEMING: never hardcode colors, fonts, radii or shadows in components. Use only the semantic tokens in src/theme.css (see docs/THEME.md). A later prompt restyles the whole site by editing tokens and adding images, so keep styling centralized and keep an <Img> slot component for future images.
4. SECRETS: never print, log, commit or ask me to paste keys in chat. Frontend env = only VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local. Check whether they are set; never read their values. The Gemini key lives only in Supabase Edge Function secrets.
5. Planner logic = pure TypeScript in src/lib/planner with Vitest tests (phase P2).
6. Every screen needs loading, empty and error states; text labels as well as color; 44px minimum targets; visible keyboard focus; semantic HTML.
7. Layout: left sidebar at >=1024px, collapses to a top bar below; content fluid with max-width 1440px, centered. Never a phone-width column.
8. Small diffs. No new dependency without a one-line reason. Do not open design/screens PNGs unless the prompt says so.
9. Finish by updating docs/STATUS.md (10 lines max) and reply in 10 lines or fewer.
