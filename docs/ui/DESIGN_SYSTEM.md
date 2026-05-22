# Design System

Tokens, type, spacing. Tailored to feel like Linear meets a modern fintech dashboard.

---

## Aesthetic

- **Calm.** Generous whitespace, low chroma, restrained colors.
- **Confident typography.** Type does the work; ornament does not.
- **Mobile-first.** Every screen designed for one-thumb operation first.
- **Information-dense, never noisy.** Charts and tables that respect the user's attention.

## Color tokens (light + dark)

```
--bg-base       light: hsl(0 0% 99%)        dark: hsl(220 14% 8%)
--bg-elev-1     light: hsl(220 14% 96%)     dark: hsl(220 14% 11%)
--bg-elev-2     light: hsl(220 14% 92%)     dark: hsl(220 14% 14%)
--fg            light: hsl(220 14% 12%)     dark: hsl(220 14% 96%)
--fg-muted      light: hsl(220 10% 40%)     dark: hsl(220 10% 65%)
--border        light: hsl(220 14% 88%)     dark: hsl(220 14% 18%)

--accent        emerald-500 — primary action, "saved" states
--warning       amber-500   — anomalies, attention needed
--danger        rose-500    — errors, destructive
--positive      emerald-500 — income, savings
--negative      rose-500    — expense (used sparingly; we don't paint everything red)

--chart-1..5    a calm 5-color palette for series and category breakdowns
```

Color is loaded via CSS variables in `globals.css` so dark mode is a single class toggle on `<html>`.

## Typography

- **Sans:** Inter (or Geist Sans). Variable font.
- **Mono:** Geist Mono. Used for numbers in tables and exports.
- Scale (rem):

| Token | Size | Use |
|---|---|---|
| `text-xs` | 0.75 | metadata, badges |
| `text-sm` | 0.875 | body, table rows |
| `text-base` | 1.0 | default |
| `text-lg` | 1.125 | section headings |
| `text-xl` | 1.25 | card titles |
| `text-2xl` | 1.5 | screen titles |
| `text-display` | 2.25 | dashboard hero numbers |

Numbers in tables and charts use **tabular-nums** (`font-variant-numeric: tabular-nums`).

## Spacing

Multiples of 4px. Tailwind defaults are fine. Standard rhythm:

- Card padding: `p-4` mobile, `p-6` desktop.
- Section spacing: `gap-6` between cards.
- Touch targets: minimum 44px height for any tappable element on mobile.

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
