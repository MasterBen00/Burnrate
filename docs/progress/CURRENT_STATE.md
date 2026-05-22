# Current State

_Single source of truth for what exists and what's next. Update at every Session End._

**Last updated:** 2026-05-22
**Updated by:** Session 4 — F003 (Categories)

---

## Completed

- [x] Documentation system + `CLAUDE.md` established.
- [x] ADRs 0001–0006 recorded.
- [x] Drizzle schema in `src/core/db/schema.ts`; Dexie cache schema in `src/core/dexie/db.ts`.
- [x] Next.js 15 + Tailwind + shadcn primitives + Drizzle + libSQL scaffold runs (dev + build).
- [x] Domain Zod schemas (Transaction, Account, Category) in `src/core/domain/`; `core/config/` (constants, limits, thresholds, flags); AI export spec in `docs/exports/AI_EXPORT_SPEC.md`.
- [x] **F001 — Expenses (data layer + minimal UI).**
- [x] **F002 — Accounts (full slice).**
- [x] **F003 — Categories.**
  - Zod inputs in `src/features/categories/dto.ts`.
  - `service.ts` pure helpers: `buildCategoryRow`, `buildTree`, `flattenTree`, `validateDepth`, `validateNoCycle` (all testable, deterministic).
  - `queries.ts`: `listCategories`, `listCategoryTree`, `listCategoriesForSelector`, `categoryById`, `categoryHasTransactions`.
  - Server actions: `createCategory`, `updateCategory`, `archiveCategory`, `restoreCategory`. `updateCategory` runs depth + cycle validation before the DB write.
  - `/categories` route with RSC tree view + add form + archive/restore.
- [x] **F003-2 — Default category tree seeded.** `ensureDefaults` plants the full 14-root tree (Food, Transport, Rent, Utilities, Education, Health, Family, Savings, Entertainment, Subscriptions, Debt Payment, Shopping, Income, Other) plus children for each parent on first install. Idempotent — leaves existing categories alone.
- [x] **F003-3 — Category selector in Quick-add.** Form now lists categories with parents at depth 0 and children indented at depth 1. Last-used category persisted via `localStorage`.
- [x] **`src/core/lib/errors.ts`** — Burnrate error taxonomy materialized (was previously only in docs). Server actions throw `ValidationError` on depth / cycle violations.
- [x] **ESLint convention** — underscored unused variables (`^_`) are now allowed across the project, matching the standard JS convention.

## In Progress

_(none — handoff state)_

## Blocked

_(none)_

## Next Recommended Step

**F004 — Dashboard.** First real analyzer work. Bigger lift than F001–F003 because it introduces the pure analytics pipeline.

1. Read `docs/features/004-dashboard.md` and `docs/exports/EXPORT_PIPELINE.md` (the analyzer interface).
2. Build pure metric calculators in `src/core/analytics/metrics/`: `burnRate.ts`, `runway.ts`, `discretionaryRatio.ts`, `savingsRate.ts`. Each takes `Transaction[]` (or `Transaction[] + Account[]`) and a `DateRange`; returns a number or structured result. No I/O, no `Date.now()`, no `Math.random()` — determinism rule.
3. Build `src/core/analytics/pipelines/dashboardPipeline.ts` that composes the metrics into `DashboardData`.
4. Build the `features/dashboard/` slice (`dto`, `queries` that load transactions + accounts + categories, then run the pipeline).
5. Add `/dashboard` route (server-rendered KPI cards + cashflow chart island).
6. Charts use Recharts behind `next/dynamic` to keep them out of the first-load bundle (BUDGETS.md).
7. Add Vitest tests for each metric with the fixture data described in `docs/testing/FIXTURES.md`. This is where tests really start mattering.

After F004, F005 (Exports) reuses the same analyzer interface inside the export pipeline.

## Known Issues

- **No edit UI for accounts or categories** (server actions exist; UI deferred — `F002-edit-ui`, `F003-edit-ui`).
- **No icon picker.** Schema supports `icon` (lucide name); UI accepts none yet. Color is a free-form hex input. A curated palette + picker is a Phase 2 polish item.
- **Drag-to-reorder categories** not implemented (Phase 2 per spec).
- **Balance derivation fetches all transaction rows** (acceptable at MVP scale; logged for SQL aggregate optimization).
- **No optimistic update on lists.** Server action → `revalidatePath` is the current path. Real optimistic UI lands with Zustand + the Dexie cache in Phase 2.
- **Transfer kind still not exposed in UI.**
- **No tests yet.** `computeBalance`, `buildTree`, `validateDepth`, `validateNoCycle`, `buildTransactionRow`, and money utilities are now the highest-value test targets. F004 will pull tests in alongside the analyzer work.

## Bundle (current)

```
/             3.02 kB feature  ·  141 kB First Load JS
/accounts     2.52 kB feature  ·  141 kB First Load JS
/categories   2.43 kB feature  ·  141 kB First Load JS
```

Shared client chunk stable across routes. Still ~10 kB over the `BUDGETS.md` 130 kB target — will reclaim when Recharts (F004) goes behind `next/dynamic` and PDF (F005) is opt-in.
