# Tasks (living kanban)

Move items between sections as state changes. Newest at the top within each section.

---

## Backlog (Phase 1 — MVP)

- [ ] **F001-4** — Dexie cache + outbox table, populated on first load. (Deferred — MVP requires online for writes; revisit in Phase 2 with the sync engine.)
- [ ] **F002-edit-ui** — Rename / change-type form for accounts.
- [ ] **F003-edit-ui** — Rename / change-nature / recolor / reparent form for categories.
- [ ] **F003-icon-picker** — Curated icon picker (lucide) and color palette for categories.
- [ ] **F004-bundle-tighten** — `/dashboard` First-Load is 229 kB (Recharts). Evaluate `next/dynamic({ ssr: false })` for the chart components and/or a lighter chart lib once F005 ships.
- [ ] **F005-1** — Export pipeline scaffolding (loader → analyzers → builder → formatter) in `src/core/exports/`.
- [ ] **F005-2** — Markdown formatter producing the canonical 11 sections from `AI_EXPORT_SPEC.md`. Vitest snapshot tests for determinism.
- [ ] **F005-3** — JSON formatter (deterministic key order, schema versioned).
- [ ] **F005-4** — Prompt generator with three starter templates (`general-analysis.md`, `survival-focus.md`, `savings-focus.md`) in `src/core/ai/prompts/`.
- [ ] **F005-5** — `/exports` Center UI: range picker, format toggle, target-model selector, intent selector, preview, copy, download.
- [ ] **F005-6** — Prior-period comparison metrics (Δ vs prior period) — new analyzers, used by the export's Headline Metrics table.
- [ ] **More tests** — Vitest tests for `runway`, `savingsRate`, `categoryBreakdown`, `topTransactions` (round out analytics coverage).
- [ ] **Transfer UI** — expose the `transfer` kind in Quick-add; needs destination-account selector and ValidationError mapping.
- [ ] **Balance SQL aggregate** — replace in-JS `computeBalances` fetch with a single aggregate query once perf budget tightens.

## In Progress

_(empty)_

## Blocked

_(empty)_

## Done

- [x] 2026-05-22 — **F004-4** — Recharts cashflow line + category donut (route-scoped via Next code-split).
- [x] 2026-05-22 — **F004-3** — `dashboardPipeline.ts` composing 7 metrics into `DashboardData`, Vitest covered.
- [x] 2026-05-22 — **F004-2** — Pure metric calculators in `src/core/analytics/metrics/` (balance, burnRate, runway, savingsRate, discretionaryRatio, cashflow, categoryBreakdown, topTransactions). 26 Vitest tests.
- [x] 2026-05-22 — **F004-1** — `/dashboard` route with period selector (5 presets + Custom) and 6 KPI cards.
- [x] 2026-05-22 — **Vitest setup** — `vitest.config.ts` with `@/` alias.
- [x] 2026-05-22 — **`core/lib/periods.ts`** — period preset → DateRange resolver.
- [x] 2026-05-22 — **DateRange promoted to `core/lib/dates.ts`** — was incorrectly living in features/expenses/dto.
- [x] 2026-05-22 — **`computeBalance` promoted to `core/analytics/metrics/balance.ts`** — second use case (accounts + dashboard runway).
- [x] 2026-05-22 — **F003-3** — Category selector in Quick-add.
- [x] 2026-05-22 — **F003-2** — Default category tree seeded.
- [x] 2026-05-22 — **F003-1** — Categories slice + /categories tree view.
- [x] 2026-05-22 — **`core/lib/errors.ts`** — error taxonomy materialized.
- [x] 2026-05-22 — **F002-3** — Account selector in Quick-add.
- [x] 2026-05-22 — **F002-2** — Default seed accounts.
- [x] 2026-05-22 — **F002-1** — Accounts CRUD with derived balance.
- [x] 2026-05-22 — **F001-1/-2/-3** — Transactions CRUD, Quick-add form, recent list.
- [x] 2026-05-22 — **F000** — Scaffold + documentation system.
