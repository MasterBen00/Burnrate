# Design System

Tokens, type, spacing. Tailored to feel like a quiet paper-and-ink fintech dashboard.

---

## Aesthetic

- **Paper & ink.** Warm off-white surfaces, charcoal type, hairline borders, and emerald as the primary financial accent.
- **Calm.** Generous whitespace, low chroma, restrained colors.
- **Confident typography.** Type does the work; ornament does not.
- **Desktop-first for the app shell.** Current redesign prioritizes the web layout; mobile remains functional but is not the design source.
- **Information-dense, never noisy.** Charts, tables, and forms are compact enough for repeated daily use.
- **Runway as the marquee.** Dashboard hero treatment centers a large runway number and a simple emerald fuel gauge.
- **State is visible.** Runway uses calm labels plus danger/warning/accent gauge colors so urgency is legible without shouting.

## Color tokens (light + dark)

```
--bg-base       light: hsl(42 36% 95%)      dark: hsl(50 10% 8%)
--bg-elev-1     light: hsl(42 36% 97%)      dark: hsl(48 9% 11%)
--bg-elev-2     light: hsl(42 24% 91%)      dark: hsl(48 8% 15%)
--fg            light: hsl(60 5% 11%)       dark: hsl(42 30% 94%)
--fg-muted      light: hsl(42 4% 41%)       dark: hsl(42 10% 64%)
--border        light: hsl(40 17% 80%)      dark: hsl(44 8% 24%)

--accent        emerald-500 — primary action, "saved" states
--warning       amber-500   — anomalies, attention needed
--danger        rose-500    — errors, destructive
--positive      emerald-500 — income, savings
--negative      rose-500    — expense (used sparingly; we don't paint everything red)

--chart-1..5    a calm 5-color palette for series and category breakdowns
```

Color is loaded via CSS variables in `globals.css` so dark mode is a single class toggle on `<html>`.

## Typography

- **Sans:** Inter. Variable font.
- **Mono:** JetBrains Mono. Used for numbers in tables, dashboard metrics, and exports.
- Scale (rem):

| Token | Size | Use |
|---|---|---|
| `text-xs` | 0.75 | metadata, badges |
| `text-sm` | 0.875 | body, table rows |
| `text-base` | 1.0 | default |
| `text-lg` | 1.125 | section headings |
| `text-xl` | 1.25 | card titles |
| `text-2xl` | 1.5 | screen titles |
| `text-display` | responsive clamp | dashboard runway hero only |

Numbers in tables and charts use **tabular-nums** (`font-variant-numeric: tabular-nums`). Do not use negative letter spacing.

## Spacing

Multiples of 4px. Tailwind defaults are fine. Standard rhythm:

- Card padding: `p-5` for ordinary cards, `p-8` for the dashboard runway hero.
- Section spacing: `gap-6` between cards.
- Touch targets: minimum 44px height for any tappable element on mobile.
- Desktop pages use a wider `max-w-5xl` / `max-w-6xl` shell where the workflow benefits from side-by-side form and list panes.
- The primary nav is a grouped pill: daily workflow links first, setup/export/settings links second.

## Components (shadcn + our extensions)

Base shadcn primitives installed: `button`, `input`, `label`, `select`, `dialog`, `sheet`, `popover`, `tabs`, `card`, `table`, `dropdown-menu`, `toast`, `tooltip`, `skeleton`, `separator`, `badge`.

Our own composed components (documented in `COMPONENTS.md` as they land):

- `MoneyDisplay` — renders an amount with locale + currency, negative styling, optional sign override.
- `BurnCard` — KPI card for dashboard metrics.
- `CategoryPill` — colored badge for category labels.
- `QuickAddSheet` — bottom sheet for mobile quick-add.
- `RangePicker` — date range picker tuned for finance periods (last 7, last 30, this month, custom).

## Motion

- Spring-based transitions for sheets, dialogs (`framer-motion` if needed; avoid it for v1 if CSS suffices).
- Charts animate on mount only, not on every re-render. Idle animations are not "calm."
- Reduced-motion preference respected globally.

## Iconography

Lucide icons. One icon set throughout. Category icons are stored as Lucide names in the DB.

## Charts

Recharts. Custom styles in `core/lib/chart-theme.ts`:

- Axes drawn in `--fg-muted`, gridlines in `--border` at 50% opacity.
- Series use `--chart-1..5` in series order.
- Tooltips use the elevated card background with the same typography as the rest of the app.
- Aspect ratios fixed per chart type to avoid mobile reflow jank.

## Accessibility

- Contrast ratios: 4.5:1 minimum for body text, 3:1 for UI elements.
- Focus rings on every interactive element. Never `outline: none` without a replacement.
- Forms: every input has a `<label>`. Errors associated via `aria-describedby`.
