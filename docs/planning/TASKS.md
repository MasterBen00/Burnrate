# Tasks (living kanban)

Move items between sections as state changes. Newest at the top within each section.

---

## Backlog (Phase 1 — MVP)

- [ ] **F001-4** — Dexie cache + outbox table, populated on first load. (Deferred — MVP requires online for writes; revisit in Phase 2 with the sync engine.)
- [ ] **F002-1** — `accounts` CRUD; current balance derived view (no stored total).
- [ ] **F002-2** — Default seed accounts (Cash, bKash, Nagad, Primary Bank). Replaces the single-account stub in `src/core/db/seed.ts`.
- [ ] **F002-3** — Account selector in Quick-add form.
- [ ] **F003-1** — `categories` table with parent_id (hierarchical, 2 levels).
- [ ] **F003-2** — Default category seed (see `docs/features/003-categories.md`).
- [ ] **F003-3** — Category selector in Quick-add form.
- [ ] **F004-1** — Dashboard layout (server-rendered shell + chart islands).
- [ ] **F004-2** — Implement `burnRate`, `runway`, `discretionaryRatio` analyzers (pure, in `core/analytics/metrics/`).
- [ ] **F004-3** — Recharts line + pie for cashflow and category breakdown.
- [ ] **F005-1** — Export pipeline scaffolding (loader → analyzers → builder → formatter).
- [ ] **F005-2** — Markdown formatter producing the canonical sections from `AI_EXPORT_SPEC.md`.
- [ ] **F005-3** — JSON formatter (deterministic field order, semver schema field).
- [ ] **F005-4** — Prompt generator with 3 starter templates (general analysis, anomalies, survival).
- [ ] **F005-5** — Export center UI: range picker, format toggle, download.
- [ ] **Tests** — Vitest tests for `src/features/expenses/service.ts` and `src/core/lib/money.ts` (per `docs/testing/TESTING.md`).
- [ ] **Transfer UI** — expose the `transfer` kind in Quick-add once Accounts has multiple accounts.

## In Progress

_(empty — populated by Session Start protocol when work begins)_

## Blocked

_(empty)_

## Done

- [x] 2026-05-22 — **F001-1** — Transactions CRUD: server actions (`createTransaction`, `updateTransaction`, `deleteTransaction`) backed by Drizzle, Zod-validated in `dto.ts`.
- [x] 2026-05-22 — **F001-2** — Quick-add form (mobile-first, keyboard-friendly, defaults today + last-used account).
- [x] 2026-05-22 — **F001-3** — Transaction list view (server component table).
- [x] 2026-05-22 — **F000** — Scaffold + documentation system.
