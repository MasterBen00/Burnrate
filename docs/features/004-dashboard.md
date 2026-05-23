# 004 — Dashboard

**Status:** Implemented
**Phase:** MVP
**Spec version:** 1.0

---

## Overview

The home screen. At-a-glance financial state in a single calm view. Three KPI cards (burn / runway / discretionary ratio), one cashflow line, one category donut, recent activity.

## UX Goals

- Loads with meaningful data in <2s on 4G.
- Server-rendered shell + client chart islands; first paint immediate.
- Period selector (Today, This Week, This Month, Last 30, Custom). Default: This Month.

## Data Model

Reads from `transactions`, `accounts`, `categories`. No new tables.

## API

### Server queries (`features/dashboard/queries.ts`)

- `dashboardSummary(range: DateRange) → DashboardData`

where `DashboardData` is:

```ts
{
  metrics: {
    dailyBurn: number
    monthlyBurn: number
    runwayMonths: number | null
    discretionaryRatio: number
    savingsRate: number
  }
  cashflow: { date: ISO, in: number, out: number, net: number }[]
  categoryBreakdown: { categoryId, name, color, total }[]
  topTransactions: Transaction[]    // top 5
  recent: Transaction[]              // last 5
}
```

All metrics computed by `core/analytics/pipelines/dashboardPipeline.ts` — a pure function over `Transaction[]` and `Account[]`.

## UX Flow

1. RSC fetches `dashboardSummary` in parallel with shadcn skeletons rendering.
2. Three `BurnCard`s render at the top.
3. `CashflowChartIsland` dynamically loads the Recharts cashflow chart with `cashflow` series.
4. `CategoryDonutIsland` dynamically loads the Recharts category donut.
5. Recent list below; clicking a row opens edit dialog.

## Edge Cases

- **No transactions in range** → KPI cards show "—"; charts show empty state with copy.
- **Burn = 0 (no expenses)** → runway is `Infinity` → display as "∞" or "Indefinite", whichever feels less alarming.
- **Account count changes mid-view** → no automatic refetch; user pulls to refresh.
- **Custom range >1 year** → query still runs; chart auto-bins (daily → weekly → monthly) based on point count to keep <120 points.

## Empty States

- Zero transactions ever: hero card "Log your first expense" with a CTA.
- Transactions exist but none in range: charts grey, "No activity in this period."

## Performance

- Server pipeline target: <250ms for 1 year of data on Turso.
- Client hydration of charts: <300ms.
- Total time-to-interactive: <1.5s on 4G mid-range mobile.
- Bundle: dashboard route first-load is 119 kB after chart dynamic splitting; Recharts loads in client chunks only when charts hydrate.

## Mobile Behavior

- Single column on mobile; KPI cards stack.
- Charts use aspect ratios that fit one screen without scrolling.
- Pull-to-refresh triggers a re-fetch.

## Analytics Implications

- Drives almost every analyzer in the MVP. The dashboard pipeline is the canonical reference for "current state" calculations.

## Export Implications

- The Markdown export's "Headline Metrics" table mirrors the KPI cards.
- The "Cashflow Timeline" export section uses the same `cashflow` array (downsampled if needed).

## Acceptance Criteria

1. Dashboard renders in <2s on 4G mid-range mobile.
2. All three KPI metrics match values computed by the export pipeline for the same range (byte-equal where numerical).
3. Period selector works for all 5 presets + custom.
4. Empty states render correctly when no data exists.
5. Pull-to-refresh works on mobile.

## Out of Scope (MVP)

- Calendar heatmap.
- Per-account dashboards.
- Goal-tracking widgets.
- "Forecast" projections (Phase 2/3).
- Drill-down on chart click (Phase 2; clicks open relevant filtered list).

## Open Questions

_(none)_
