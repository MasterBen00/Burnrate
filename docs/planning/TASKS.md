# Tasks (living kanban)

Move items between sections as state changes. Newest at the top within each section.

---

## Backlog (Phase 1 — MVP)

- [ ] **F001-4** — Dexie cache + outbox table, populated on first load. (Deferred — MVP requires online for writes; revisit in Phase 2 with the sync engine.)
- [ ] **F002-edit-ui** — Rename / change-type form (uses existing `updateAccount` server action).
- [ ] **F003-edit-ui** — Rename / change-nature / recolor / reparent form (uses existing `updateCategory` server action with depth+cycle validation).
- [ ] **F003-icon-picker** — Curated icon picker (lucide) and color palette for categories.
- [ ] **F004-1** — Dashboard route shell (`/dashboard`), server-rendered KPI card layout.
- [ ] **F004-2** — Pure metric calculators in `src/core/analytics/metrics/`: `burnRate.ts`, `runway.ts`, `discretionaryRatio.ts`, `savingsRate.ts`. With Vitest tests.
- [ ] **F004-3** — `core/analytics/pipelines/dashboardPipeline.ts` composing the metrics into `DashboardData`. With Vitest tests.
- [ ] **F004-4** — Recharts cashflow line + category donut, loaded via `next/dynamic` to keep them out of First-Load JS.
- [ ] **F005-1** — Export pipeline scaffolding (loader → analyzers → builder → formatter) in `src/core/exports/`.
- [ ] **F005-2** — Markdown formatter producing the canonical sections from `AI_EXPORT_SPEC.md`.
- [ ] **F005-3** — JSON formatter (deterministic field order, schema versioned).
- [ ] **F005-4** — Prompt generator with three starter templates (general, anomaly-focus stub, survival-focus stub) in `src/core/ai/prompts/`.
- [ ] **F005-5** — Export Center UI: range picker, format toggle, target-model selector, intent selector, download.
- [ ] **Tests** — Vitest tests for `computeBalance`, `buildTree`, `validateDepth`, `validateNoCycle`, `buildTransactionRow`, and money utilities.
- [ ] **Transfer UI** — expose the `transfer` kind in Quick-add; needs destination-account selector and ValidationError mapping.
- [ ] **Balance SQL aggregate** — replace in-JS `computeBalances` fetch with a single aggregate query once perf budget tightens.

## In Progress

_(empty — populated by Session Start protocol when work begins)_

## Blocked

_(empty)_

## Done

- [x] 2026-05-22 — **F003-3** — Category selector in Quick-add with last-used persistence.
- [x] 2026-05-22 — **F003-2** — Default category tree seeded (14 roots + children) on fresh installs.
- [x] 2026-05-22 — **F003-1** — Categories slice: dto/service/queries/actions + /categories tree view, depth + cycle validation in `service.ts`.
- [x] 2026-05-22 — **`core/lib/errors.ts`** — error taxonomy materialized.
- [x] 2026-05-22 — **F002-3** — Account selector in Quick-add, last-used via localStorage.
- [x] 2026-05-22 — **F002-2** — Default seed accounts (Cash, bKash, Nagad, Primary Bank).
- [x] 2026-05-22 — **F002-1** — Accounts CRUD with derived balance.
- [x] 2026-05-22 — **F001-1/-2/-3** — Transactions CRUD, Quick-add form, recent list.
- [x] 2026-05-22 — **F000** — Scaffold + documentation system.
