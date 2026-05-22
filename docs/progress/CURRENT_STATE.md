# Current State

_Single source of truth for what exists and what's next. Update at every Session End._

**Last updated:** 2026-05-22
**Updated by:** Session 5 — F004 (Dashboard)

---

## Completed

- [x] Documentation system + `CLAUDE.md`.
- [x] ADRs 0001–0006 recorded.
- [x] Drizzle schema (Turso/libSQL) + Dexie mirror schema.
- [x] Next.js 15 + Tailwind + shadcn primitives + Drizzle + libSQL scaffold (dev + build).
- [x] Domain Zod schemas (Transaction, Account, Category); `core/config/`; AI export spec.
- [x] **F001 — Expenses (data layer + minimal UI).**
- [x] **F002 — Accounts (full slice).**
- [x] **F003 — Categories (full slice).**
- [x] **F004 — Dashboard.**
  - **Pure analytics layer** (`src/core/analytics/`):
    - `metrics/balance.ts` — `computeBalance`, `computeBalances` (moved here from features/accounts; promoted on second use case).
    - `metrics/burnRate.ts` — `totalSpend`, `dailyBurn`, `monthlyBurn` (canonical "daily × 30").
    - `metrics/runway.ts` — `liquidAssets`, `runwayMonths` (returns null when burn ≤ 0).
    - `metrics/savingsRate.ts` — `incomeTotal`, `spendTotal`, `savingsRate`.
    - `metrics/discretionaryRatio.ts` — `discretionaryRatio`, `mandatoryRatio`. Uncategorized spend correctly excluded.
    - `metrics/categoryBreakdown.ts` — sorted (total DESC, name ASC); deterministic.
    - `metrics/cashflow.ts` — `cashflowSeries` with auto `chooseUnit` (day ≤60d, week ≤365d, month otherwise); transfers excluded; empty buckets suppressed.
    - `metrics/topTransactions.ts` — limited list, deterministic tie-breaker.
    - `pipelines/dashboardPipeline.ts` — composes all metrics into `DashboardData`.
  - **Test suite** (Vitest):
    - `vitest.config.ts` configured with `@` path alias.
    - 26 tests across `burnRate`, `discretionaryRatio`, `balance`, `cashflow`, `dashboardPipeline`. All passing. Includes determinism asserts (byte-equal across runs) and empty-state coverage.
  - **Dashboard slice** (`src/features/dashboard/`):
    - `dto.ts` — period preset enum + label map; re-exports DashboardData.
    - `queries.ts` — `loadDashboard(range)` fetches transactions + active accounts + all categories in parallel, runs the pipeline.
    - `components/server/MetricsCards.tsx` — 6 KPI cards (daily burn, monthly burn, runway, discretionary, savings rate, income).
    - `components/server/CategoryBreakdownList.tsx`, `components/server/TopTransactionsList.tsx`.
    - `components/client/PeriodSelector.tsx` — 5 presets + Custom (two date inputs); writes URL search params.
    - `components/client/CashflowChart.tsx` — Recharts AreaChart (net flow), no animations.
    - `components/client/CategoryDonut.tsx` — Recharts PieChart (top 5 + Other rollup).
  - **Route** `src/app/dashboard/page.tsx` — server component reading `searchParams`, resolving the date range via `core/lib/periods.ts`, calling the pipeline, rendering KPI cards + charts + breakdown lists.
  - Dashboard link added to nav on `/`, `/accounts`, `/categories`.
- [x] **`core/lib/periods.ts`** — `rangeToday`, `rangeThisWeek`, `resolvePeriod` etc. Pure, time-as-parameter.
- [x] **`core/lib/dates.ts`** — promoted `DateRange` + `DateRangeSchema` here from `features/expenses/dto.ts` (was a cross-feature concept). Expenses dto re-exports for backward compat.

## In Progress

_(none — handoff state)_

## Blocked

_(none)_

## Next Recommended Step

**F005 — Exports.** This is the marquee feature. The dashboard pipeline we just built is the template for the export pipeline; many analyzers will be reused.

1. Read `docs/exports/AI_EXPORT_SPEC.md`, `docs/exports/EXPORT_PIPELINE.md`, `docs/exports/MARKDOWN_FORMAT.md`, `docs/exports/JSON_SCHEMA.md`, and `docs/features/005-exports.md`.
2. Build `src/core/exports/exporters/RangeExporter.ts` — the loader + orchestrator.
3. Build `src/core/exports/formatters/markdown.ts` to produce the canonical 11-section output with token-aware truncation. Determinism enforced via Vitest snapshot tests.
4. Build `src/core/exports/formatters/json.ts` with deterministic key order and `schemaVersion: '1.0.0'`.
5. Build `src/core/exports/analyzers/*` — most are thin wrappers around the analytics metrics already shipped (e.g. `MetricsAnalyzer` reuses `dailyBurn`, `monthlyBurn`, etc.). The `prior-period` comparison metrics are new.
6. Build `src/core/exports/prompt-builders/` and `src/core/ai/prompts/general-analysis.md` + 2 more starter templates.
7. Build `features/exports/` slice + `/exports` route with form, preview, copy-to-clipboard + download.

After F005 lands, the MVP is complete.

## Known Issues

- **`/dashboard` First-Load JS = 229 kB** — Recharts (~95 kB) is the bulk. Other routes stay at 141 kB. Acceptable for a chart-heavy page; future tightening: evaluate replacing Recharts with a lighter lib (visx, custom SVG) once F005 ships and we know real-world feel.
- **Dashboard fetches ALL transactions**, not just in-range. Documented in `queries.ts`; required because runway needs current balance. Move to a SQL aggregate when MVP scale changes.
- **No edit UI for accounts or categories** (server actions exist).
- **No icon picker** for categories.
- **Drag-to-reorder** not implemented.
- **Transfer kind still not exposed in UI.**
- **Recharts is imported synchronously** by the dashboard server component. `next/dynamic` with `ssr: false` would let us delay it but only helps if we want a non-chart "initial frame" — for a chart-first page, eager import is fine. Logged as `F004-bundle-tighten` for revisit.

## Bundle (current)

```
/             3.16 kB feature  ·  142 kB First Load JS
/accounts     2.67 kB feature  ·  142 kB First Load JS
/categories   2.43 kB feature  ·  141 kB First Load JS
/dashboard    113 kB feature   ·  229 kB First Load JS   ← Recharts route-scoped
/api/health   122 B            ·  105 kB
```

Shared baseline is 105 kB. Route bundles stay cleanly scoped — no cross-pollution.
