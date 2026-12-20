# Theme system (Phase P5 — Academic Rescue)
All styling goes through CSS variables in `src/theme.css`, exposed to Tailwind v4 via `@theme`. Components use only semantic classes (`bg-surface`, `text-ink`, `border-line`, `bg-primary`, etc.).

## Final Tokens (WCAG AA verified)
- Neutrals: `--color-bg` `#F7F6FB`, `--color-surface` `#FFFFFF`, `--color-surface-2` `#F0EEF8`, `--color-ink` `#14122B`, `--color-muted` `#5F5C7A`, `--color-line` `#E4E1F0`
- Brand: `--color-primary` `#5B3DF5` (`--color-primary-hover` `#4A2DE0`, `--color-primary-ink` `#FFFFFF` — 6.12:1), `--color-accent` `#FF6B4A` (`--color-accent-soft` `#FFF0EC`, decorative/accents only)
- Status (adjusted for >= 4.5:1 on `-soft` tints): `--color-success` `#0B7A3B` / `--color-success-soft` `#E7F7EE` (4.90:1), `--color-warning` `#8A5700` / `--color-warning-soft` `#FFF4DF` (5.59:1), `--color-danger` `#B4232A` / `--color-danger-soft` `#FDECEC` (5.72:1)
- Shape & depth: `--radius-sm` `8px`, `--radius-md` `12px`, `--radius-lg` `18px`, `--radius-pill` `9999px`, `--shadow-card`, `--shadow-elevated`
- Fonts: `--font-sans` Inter, `--font-display` Plus Jakarta Sans
- Status never relies on color alone: chips keep text labels (`FITS`, `TIGHT`, `SHORT`, `STUDY`, `SKIM`, `SKIP`) plus distinct Lucide icons.
- Image slots: `<Img slot="hero|empty|empty-schedule|upload|analyzing|error|result-fit|result-risk|auth|card" />` loads original SVGs from `public/images/` with graceful fallback.
- Motion: page fade-in, gradient button hover/press, smooth progress/ring transitions (150–250 ms), respecting `prefers-reduced-motion`.
