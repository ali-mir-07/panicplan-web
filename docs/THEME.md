# Theme system (restyle later without touching components)
All styling goes through CSS variables in src/theme.css, exposed to Tailwind via @theme. Components use only semantic classes (bg-surface, text-ink, border-line, bg-primary...). 
Tokens: --color-bg, --color-surface, --color-surface-2, --color-ink, --color-muted, --color-line, --color-primary, --color-primary-ink, --color-accent, --color-success, --color-warning, --color-danger (+ -soft variants for success/warning/danger), --radius-sm/md/lg/pill, --shadow-card, --font-sans, --font-display.
Default values = greyscale wireframe look (bg #F2F2F5, surface #FFFFFF, ink #1A1A1F, muted #6B707A, line #C7CCD6, primary #1F1F24, primary-ink #FFFFFF, accent #2161EB).
Status must never rely on color alone: always keep text labels (FITS, TIGHT, SHORT, STUDY, SKIM, SKIP).
Image slots: component <Img slot="hero|empty|auth|card" /> renders a neutral placeholder block now; a later theme prompt swaps in real images/illustrations.
Later theme prompt (P5): new palette, fonts, gradients, illustrations, hero imagery, micro-interactions, dark mode optional, all by editing theme.css and the <Img> slots.
