# UI Redesign: Premium Dark Fintech

**Date:** 2026-05-23
**Status:** Design approved by user, awaiting plan
**Scope:** Full aesthetic overhaul of the existing surface. No new features. Same Tailwind + shadcn/ui + Radix + Recharts stack. Same Zod-driven types and feature boundaries.

---

## 1. Direction

A Premium Dark Fintech aesthetic — deep dark surfaces, soft floating cards, refined typography, emerald accent. Dark mode is the primary designed experience; light mode gets a polished variant that follows the same design language.

References: Stripe Dashboard, Linear, Mercury (for the dark surface treatment); Robinhood (for the data-forward typography).

## 2. Locked decisions

| Decision | Value | Notes |
|---|---|---|
| Visual direction | Premium Dark Fintech | Card style: floating with soft shadow, not bordered. |
| Accent color | Emerald (existing) | Kept for brand continuity — same hue family as today's `#10b981`. Re-shaded for dark + light. |
| Density | Comfortable | Generous-but-not-airy spacing. ~16px gutters, ~22px card padding. Stripe-Dashboard reference. |
| Card treatment | Floating shadow + 1px translucent ring | No hard borders. `box-shadow: 0 4px 24px -8px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04)`. |
| Theme support | Dark default + polished light variant | Both designed to spec. Existing Settings light/dark/system toggle stays. |
| UI typography | Inter | Existing. Keep. |
| Numeric typography | JetBrains Mono | All dollar amounts, percentages, dates. Sans for labels and prose. |

## 3. Design tokens

CSS variables in `src/app/globals.css` get rewritten. The Tailwind config that maps tokens to utility classes (`bg-background`, `text-foreground`, `border-border`, etc.) does **not** change — existing components keep working because they consume tokens, not hex codes.

### 3.1 Dark (primary)

```css
:root[data-theme="dark"], .dark {
  /* Surfaces — true-dark, slightly cool */
  --bg-base: 230 14% 6%;       /* page background — near-black */
  --bg-elev-1: 228 13% 10%;    /* card background */
  --bg-elev-2: 226 12% 14%;    /* hover / nested card */
  --bg-elev-3: 224 11% 18%;    /* popover / dialog */

  /* Text */
  --fg: 220 14% 96%;           /* primary text */
  --fg-muted: 220 9% 62%;      /* secondary / labels */
  --fg-subtle: 220 8% 48%;     /* tertiary / placeholders */

  /* Lines */
  --border: 220 14% 18%;       /* hairline */
  --ring: 160 70% 50%;         /* focus ring — emerald */

  /* Accent (emerald, re-shaded for dark) */
  --accent: 160 70% 45%;       /* primary action */
  --accent-fg: 220 14% 8%;     /* text on accent */
  --accent-soft: 160 50% 18%;  /* subtle accent backgrounds (pills, hover) */

  /* Semantic */
  --positive: 160 70% 55%;
  --negative: 350 80% 65%;     /* rose, not pure red — easier on dark */
  --warning: 38 92% 60%;

  /* Chart palette (5-tone, accent-led) */
  --chart-1: 160 70% 55%;      /* emerald */
  --chart-2: 200 80% 60%;      /* sky */
  --chart-3: 38 92% 60%;       /* amber */
  --chart-4: 280 65% 65%;      /* violet */
  --chart-5: 220 14% 60%;      /* neutral */
}
```

### 3.2 Light (polished variant)

```css
:root {
  --bg-base: 0 0% 99%;
  --bg-elev-1: 0 0% 100%;      /* cards float on the page */
  --bg-elev-2: 220 14% 96%;
  --bg-elev-3: 0 0% 100%;

  --fg: 220 14% 12%;
  --fg-muted: 220 9% 42%;
  --fg-subtle: 220 8% 58%;

  --border: 220 14% 90%;
  --ring: 160 84% 39%;

  --accent: 160 84% 39%;
  --accent-fg: 0 0% 100%;
  --accent-soft: 160 70% 94%;

  --positive: 160 84% 39%;
  --negative: 0 72% 51%;
  --warning: 38 92% 50%;

  --chart-1: 160 84% 39%;
  --chart-2: 217 91% 55%;
  --chart-3: 38 92% 50%;
  --chart-4: 280 65% 55%;
  --chart-5: 220 14% 50%;
}
```

### 3.3 Typography

```css
:root {
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, 'SF Mono', monospace;
}
```

Both fonts load via `next/font` in `app/layout.tsx`. Inter is already in use; JetBrains Mono is added. No external CDN — fonts are self-hosted by Next.

**Numeric rule:** any element rendering a monetary amount, percentage, date, or count uses `font-mono`. We add a `.tabular` utility (already in `globals.css`) and a new `.numeric` utility that applies `font-family: var(--font-mono); font-variant-numeric: tabular-nums; letter-spacing: -0.02em;`.

### 3.4 Shadow / elevation scale

```css
--shadow-card: 0 4px 24px -8px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.04);  /* dark */
--shadow-card-light: 0 1px 2px rgba(16,24,40,0.04), 0 8px 24px -12px rgba(16,24,40,0.12);  /* light */
--shadow-popover: 0 16px 48px -12px rgba(0,0,0,0.7);  /* dark dialogs */
```

Cards use `--shadow-card` regardless of theme via a CSS variable that swaps under `.dark`.

### 3.5 Radius scale

| Token | Value | Used for |
|---|---|---|
| `--radius-sm` | 6px | Small chips, badges |
| `--radius` | 10px | Buttons, inputs (was 6px) |
| `--radius-lg` | 14px | Cards, dialogs (was 8px) |
| `--radius-xl` | 20px | KPI hero card on dashboard |

## 4. Component changes

Every change lives inside the existing files — no new architecture, no new layers. Boundary rules (`docs/architecture/BOUNDARY_RULES.md`) are untouched.

### 4.1 Updated existing components (`src/components/ui/`)

| File | Change |
|---|---|
| `button.tsx` | New variants: emerald-accented `default`, ghost has accent-soft hover, danger uses rose. `--radius` from 6px → 10px. Subtle inner highlight via `inset 0 1px 0 rgba(255,255,255,0.06)`. |
| `card.tsx` | Use `--shadow-card`, remove `border-border`, switch background to `--bg-elev-1`. `--radius-lg` 14px. `CardHeader` padding stays. |
| `input.tsx` | Background `--bg-elev-2` in dark / `--bg-elev-1` in light. 1px translucent ring. `--radius` 10px. Focus state: emerald ring. |
| `select.tsx` | Same treatment as input. |
| `label.tsx` | Color `--fg-muted`, slightly increased letter-spacing. Uppercase optional via prop. |
| `dialog.tsx` | Use `--bg-elev-3` background, `--shadow-popover`. Backdrop opacity 0.7 with blur 8px. |

### 4.2 New components (`src/components/ui/`)

| File | Purpose |
|---|---|
| `kpi-card.tsx` | Shared dashboard KPI tile — label (uppercase, muted), value (mono, large), delta with arrow indicator, optional sparkline slot. Replaces ad-hoc divs on dashboard. |
| `money.tsx` | `<Money value={cents} currency="USD" />` renders a properly-formatted monetary value in mono with positive/negative/neutral color from `intent` prop. Used everywhere money is displayed. |
| `stat-pill.tsx` | Small pill for percentages, deltas, tags. Uses `--accent-soft` or semantic-soft backgrounds. |
| `skeleton.tsx` | Pulsing skeleton block for loading states. Used by future `loading.tsx` files. |

### 4.3 Application components

| File | Change |
|---|---|
| `src/app/_components/NavBar.tsx` | Restyled to match dark surface. Logo unchanged. Active link gets `--accent-soft` background instead of `--bg-muted`. Hamburger button styled. Mobile menu uses `--bg-elev-2`. |
| `src/app/layout.tsx` | Load Inter + JetBrains Mono via `next/font`. Update `themeColor` metadata to new dark surface hex. |
| `src/app/_components/ThemeScript.tsx` | Already SSR-safe — no change. |

### 4.4 Page-level visual changes

Each page keeps its existing data and feature set. Visual changes:

- **`/` (Home)** — Quick-add card uses new floating shadow style. Recent list gets `<Money>` for amounts, mono dates, restyled rows with hover state.
- **`/dashboard`** — KPI strip rebuilt with `<KpiCard>` components. Recharts color palette updated to use chart tokens. Chart card backgrounds match new surface.
- **`/transactions`** — Table restyled (zebra removed, hover row), mono amounts via `<Money>`, filter chip styling, pagination buttons use new Button.
- **`/accounts`, `/categories`, `/recurring`** — Cards restyled. Inline edit forms inherit new Input/Select.
- **`/exports`** — Format selector chips restyled. Preview panel uses `--bg-elev-2`. Download card uses accent.
- **`/settings`** — Theme toggle changes from a Select dropdown to a 3-button segmented control (Light · Dark · System) for one-click selection. Form rows restyled.
- **`/transactions/[id]/edit`** — Same as Home QuickAdd visually.

## 5. Out of scope

These are explicitly **not** in this redesign:

- New features, new routes, new data fields.
- Changing the Zod schemas or domain types.
- Changing server actions, queries, or Dexie sync.
- Changing the export pipeline or AI prompt templates.
- Mobile-specific UX beyond what responsive Tailwind already gives us (no native gestures, no bottom nav).
- Animations beyond existing Radix transitions and Tailwind hover states. No motion library is added.
- A11y audit beyond keeping existing focus rings and `aria-*` attributes.

## 6. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Recharts colors get out of sync with theme tokens. | Chart components read CSS variables via `getComputedStyle` once on mount, not hardcoded hexes. |
| JetBrains Mono adds bundle weight. | Use `next/font` with `display: 'swap'` and subset to Latin. ~25 KB compressed. |
| Light mode gets visually neglected once dark is fleshed out. | Spec includes both palettes. Plan must include a "light mode pass" task with screenshot checkpoint. |
| Color tokens drift between `globals.css` and Tailwind config. | Tailwind config already references `hsl(var(--token))`. Don't introduce hardcoded hexes in components. |
| `--radius` change from 6px → 10px may look off on existing inputs that overlap with non-restyled surfaces. | Refresh every input/select/button in one pass (Phase 1 of plan), not incrementally. |

## 7. Acceptance criteria

The redesign is done when:

1. All 9 routes render with the new tokens in both `.dark` and light mode.
2. Every monetary amount in the app uses `<Money>` (or equivalent mono treatment) — no raw `$1,234.56` strings in JSX.
3. Recharts charts use the new chart palette tokens, not hardcoded hexes.
4. `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` all pass.
5. Manual smoke test: open each route in dark mode, toggle to light, verify nothing is broken or invisible.
6. Lighthouse score does not regress more than 2 points on `/dashboard`.

## 8. Sequencing hint for the plan

A natural ordering (the implementation plan will refine this):

1. **Tokens + fonts** — update `globals.css`, load fonts in layout, add `<Money>` and `.numeric` utility.
2. **shadcn primitives** — Button, Card, Input, Select, Label, Dialog.
3. **App components** — NavBar, KpiCard, StatPill, Skeleton.
4. **Pages** — Home, then Dashboard, then Transactions, then everything else.
5. **Charts + palette wiring** — Recharts tokens.
6. **Light mode polish pass** — toggle and walk every page.
7. **Verification** — checklist in §7.
