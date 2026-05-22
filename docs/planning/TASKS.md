# Tasks (living kanban)

Move items between sections as state changes. Newest at the top within each section.

---

## Backlog (Phase 1 — MVP)

- [ ] **F001-4** — Dexie cache + outbox table, populated on first load. (Deferred — MVP requires online for writes; revisit in Phase 2 with the sync engine.)
- [ ] **F002-edit-ui** — Add a client form for renaming an account / changing its type (uses the existing `updateAccount` server action).
- [ ] **F003-1** — `categories` slice with parent_id hierarchy (2 levels).
- [ ] **F003-2** — Default category seed tree (see `docs/features/003-categories.md`); replace the single "Other" stub in `src/core/db/seed.ts`.
- [ ] **F003-3** — Category selector in Quick-add (mirrors how F002-3 landed).
- [ ] **F004-1** — Dashboard layout (server-rendered shell + chart islands).
- [ ] **F004-2** — Implement `burnRate`, `runway`, `discretionaryRatio` analyzers (pure, in `core/analytics/metrics/`).
- [ ] **F004-3** — Recharts line + pie for cashflow and category breakdown (behind dynamic import for bundle budget).
- [ ] **F005-1** — Export pipeline scaffolding (loader → analyzers → builder → formatter).
- [ ] **F005-2** — Markdown formatter producing the canonical sections from `AI_EXPORT_SPEC.md`.
- [ ] **F005-3** — JSON formatter (deterministic field order, semver schema field).
- [ ] **F005-4** — Prompt generator with 3 starter templates (general analysis, anomalies, survival).
- [ ] **F005-5** — Export center UI: range picker, format toggle, download.
- [ ] **Tests** — Vitest tests for `src/features/expenses/service.ts`, `src/features/accounts/service.ts` (`computeBalance` first), and `src/core/lib/money.ts` (per `docs/testing/TESTING.md`).
- [ ] **Transfer UI** — expose the `transfer` kind in Quick-add; needs destination-account selector and ValidationError mapping for same-account transfers.
- [ ] **Balance SQL aggregate** — replace the in-JS `computeBalances` fetch with a single SQL aggregate query once `BUDGETS.md` thresholds tighten.

## In Progress

_(empty — populated by Session Start protocol when work begins)_

## Blocked

_(empty)_

## Done

- [x] 2026-05-22 — **F002-3** — Account selector in Quick-add, last-used persisted via localStorage.
- [x] 2026-05-22 — **F002-2** — Default seed accounts (Cash, bKash, Nagad, Primary Bank) seeded only on fresh installs.
- [x] 2026-05-22 — **F002-1** — Accounts CRUD: createAccount / updateAccount / archiveAccount / restoreAccount with derived balance view.
- [x] 2026-05-22 — **F001-1** — Transactions CRUD: server actions backed by Drizzle, Zod-validated in `dto.ts`.
- [x] 2026-05-22 — **F001-2** — Quick-add form (mobile-first, keyboard-friendly).
- [x] 2026-05-22 — **F001-3** — Transaction list view (server component table).
- [x] 2026-05-22 — **F000** — Scaffold + documentation system.
