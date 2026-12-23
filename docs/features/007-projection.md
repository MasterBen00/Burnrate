# 007 — Forward Balance Projection

**Status:** Done
**Phase:** Post-MVP polish
**Owner:** Session 19 (2026-05-24)
**Spec version:** 1.0

---

## Overview

The dashboard's static `N days runway` integer is the entire forward-looking story today. It tells the user *how long*, not *when*. Forward projection extends that into a curve: project liquid balance day-by-day across the next 90 days, layer in scheduled recurring rule fires, and visibly mark the first day the curve crosses zero. This turns "runway" from a number you intellectually understand into a date you emotionally understand.

## UX Goals

- One glance answers the question "when do I hit zero?"
- Recurring rule fires (salary, rent) visibly punctuate the curve — the user should see the payday bump and the rent-day cliff.
- When the curve never crosses zero in the horizon, the card is calm (no scary red marker), with a positive subtitle.
- Reuses the dashboard's existing visual language (Recharts, Paper & Ink card, compact axis ticks).

## Data Model

No schema change. Inputs are reconstructable from existing tables:

- Liquid starting balance via `liquidAssets({accounts, transactions})` from `core/analytics/metrics/runway.ts`.
- Recurring rules via `recurring_rules` table → `RecurringRule[]`.
- Baseline net flow per day from the last 30 days of `transactions`.

## API

- **Server query:** `loadProjection(todayIso: string, horizonDays?: number): Promise<ProjectionResult>` in `src/features/dashboard/queries.ts`.
- **Pure analyzer:** `projectBalance(input: ProjectInput): ProjectionResult` in `src/core/analytics/metrics/projection.ts`.

```ts
type ProjectionPoint = {
  date: string;           // YYYY-MM-DD (UTC day)
  balance: number;        // minor units
  recurringDelta: number; // signed minor units from rule fires that day (0 most days)
};

type ProjectionResult = {
  points: ProjectionPoint[];   // length = horizonDays + 1 (day 0..H inclusive)
  zeroCrossDate: string | null; // first day balance <= 0, or null
  startingBalance: number;
  endingBalance: number;
  baselineNetMinor: number;
};
```

The analyzer is pure: no clock reads, no I/O. `todayIso` is supplied by the caller.

## UX Flow

1. User opens `/dashboard`.
2. Server renders the runway hero, then directly below: a card titled **"Balance projection · next 90 days"** with the verdict line `"Hits zero on YYYY-MM-DD"` or `"Holds above zero across the window"`.
3. The Recharts area chart shows the curve, a red dashed `y=0` reference line, and (if applicable) a red dashed vertical at the zero-cross date with a `"0 day · MM-DD"` label.
4. Hovering surfaces the day-by-day projected balance.

## Edge Cases

- **No transactions yet** → analyzer returns horizon+1 points all at the starting balance; chart shows a flat line. Empty state of the chart kicks in if fewer than 2 points (defensive).
- **No recurring rules** → curve is a straight line slope = baselineNetMinor.
- **Already at or below zero** → `zeroCrossDate` = day 0; chart shows the marker at the leftmost x.
- **Infinite-runway scenario** (positive baseline + income rules) → `zeroCrossDate` = null; subtitle reads "Holds above zero across the window".
- **Paused or ended rules** → filtered out during projection.
- **Mid-month start** for monthly rules → still fires on its `dayOfMonth` within the horizon; `dayOfMonth` clamped to last day of months that are shorter (e.g., rule for the 31st fires on Feb 28).
- **Long horizon, lots of rules** → no perf issue at MVP scale; 90 × ~20 rules = trivial.

## Empty States

- Chart shows "Not enough data to project yet" + "Log a few transactions and we'll plot the curve" when `points.length < 2` (this is effectively unreachable from the current analyzer; defensive copy only).

## Performance

- Analyzer is O(horizonDays × activeRules). At default 90 × ~20 = 1.8k operations. Negligible.
- `loadProjection` makes 3 DB queries (`transactions`, `accounts`, `recurringRules`). Not consolidated with `loadDashboard` — both fetches happen in parallel via `Promise.all` in `app/dashboard/page.tsx`. Acceptable at MVP scale; consolidate with the planned SQL-aggregate balance migration.
- Chart is dynamically imported via `ProjectionChartIsland` to keep `/dashboard` First Load JS down.

## Mobile Behavior

- Card stretches full width.
- Recharts handles the responsive container.
- X-axis tick density auto-adjusts (every Nth point + last point, N = ceil(points / 6)).
- Tooltip + tick fonts are 11px to stay legible on mobile.

## Analytics Implications

- The analyzer composes existing analyzers (`liquidAssets`, recurring rule fire predicates derived from the export's `expectedOccurrencesInRange` shape) but does not feed others.
- `baselineNetMinor` exposed in the result for explainability — could power a future "your projection assumes you keep spending X/day" subtitle.

## Export Implications

- Not currently part of the AI export pipeline.
- Could be added as section 12 ("Projection") in `AI_EXPORT_SPEC.md` in a future spec bump — the analyzer is already pure and would slot in cleanly.

## Acceptance Criteria

1. New analyzer exists, is pure, has tests covering: horizon length, flat baseline, zero-cross detection, already-at-zero, never-crosses, income rule step-up, expense rule step-down, paused rules ignored, weekly cadence, determinism. **10 cases passing.**
2. Dashboard renders a "Balance projection · next 90 days" card under the runway hero.
3. Subtitle reads the verdict (hits-zero date or holds-above-zero).
4. Chart shows the curve, the `y=0` reference line, and a vertical marker if zero-crossed.
5. `?range=custom` without dates does not crash the dashboard.
6. `tsc --noEmit` clean, dev-server smoke for `/dashboard` returns 200.

All criteria met as of 2026-05-24.

## Out of Scope

- Confidence bands (p10/p50/p90).
- Trend detection on the baseline (acceleration / deceleration).
- Currency conversion for multi-currency accounts (projection runs in the primary currency of the first account).
- User-configurable horizon (locked to 90 days from the dashboard).
- Editing what-if scenarios ("what if I pause this rule?"). Category cuts and income/expense changes live in `010-what-if.md`.

## Open Questions

_None._
