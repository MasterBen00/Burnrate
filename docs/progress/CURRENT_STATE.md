# Current State

_Single source of truth for what exists and what's next. Update at every Session End._

**Last updated:** 2026-05-22
**Updated by:** Session 3 — F002 (Accounts)

---

## Completed

- [x] Project documentation and AI memory system established (`docs/`, `CLAUDE.md`).
- [x] Architecture defined and recorded in ADRs 0001–0006.
- [x] Database schema (Drizzle) in `src/core/db/schema.ts`; documented in `docs/db/SCHEMA.md`.
- [x] Dexie client cache schema in `src/core/dexie/db.ts`.
- [x] Next.js 15 + TypeScript + Tailwind + shadcn primitives + Drizzle + libSQL scaffold runs (dev + build).
- [x] Domain Zod schemas (Transaction, Account, Category) in `src/core/domain/`.
- [x] `core/config/` constants, limits, thresholds, flags.
- [x] AI export spec (`docs/exports/AI_EXPORT_SPEC.md`) — canonical markdown format and token policy.
- [x] Local DB working via `file:./dev.db`; migrations applied via `drizzle-kit migrate`.
- [x] **F001 — Expenses (data layer + minimal UI)** — Zod dto, service, queries, actions; quick-add form; recent list with delete.
- [x] **F002 — Accounts** —
  - Zod inputs in `src/features/accounts/dto.ts`; `AccountWithBalance` shape adds derived balance to the canonical `Account`.
  - `src/features/accounts/service.ts`: pure `buildAccountRow`, `computeBalance`, `computeBalances` (testable, deterministic).
  - `src/features/accounts/queries.ts`: `listAccountsWithBalances`, `accountById`, `listAccountsForSelector`, `accountHasTransactions`.
  - Server actions: `createAccount`, `updateAccount`, `archiveAccount`, `restoreAccount`.
  - `/accounts` route with RSC list of cards (name, type, currency, derived balance) + add form + archive/restore button.
  - Nav links between `/` and `/accounts`.
- [x] **F002-2 — Default seed extended.** `ensureDefaults` now seeds Cash, bKash, Nagad, Primary Bank on first install (idempotent — leaves existing data alone).
- [x] **F002-3 — Account selector in Quick-add.** Form now shows real accounts, defaults to last-used (via `localStorage`), derives currency from selected account, persists choice across submits.
- [x] New shadcn primitive: `src/components/ui/select.tsx` — styled native `<select>` (radix Select deferred until a feature actually needs search/virtualization).

## In Progress

_(none — handoff state)_

## Blocked

_(none)_

## Next Recommended Step

**F003 — Categories.** The Quick-add form is pinned to a single seed category ("Other"). F003 replaces the single-category seed with the default tree from `docs/features/003-categories.md` and adds the selector.

1. Read `docs/features/003-categories.md`.
2. Build `src/features/categories/` slice (dto, service, queries, actions) mirroring the accounts slice.
3. Update `src/core/db/seed.ts` to replace the single "Other" category with the default tree when no categories exist.
4. Add `/categories` route (list + add form).
5. Add category selector to Quick-add (`F003-3`), mirroring how the account selector landed.
6. Move the hierarchy validation logic (no >2 levels, no cycles) into `service.ts` as pure functions.

After F003, all three foundational entities are in place. F004 (Dashboard) follows — first real analyzer work.

## Known Issues

- **No edit UI for accounts.** Server action `updateAccount` exists; client form is archive/restore only. Rename/change-type added when there's a real need.
- **No "delete account" path.** By design — archive preserves history. Spec calls for archive over delete; we are following it.
- **Multi-currency conversion not implemented.** Each account is single-currency; cross-currency transfers will need an FX field (Phase 3, per spec out-of-scope).
- **Balance derivation fetches all transaction rows.** Fine at MVP scale (<2000 rows). When `BUDGETS.md` thresholds tighten, move to SQL aggregate (one query with `GROUP BY accountId` + a UNION for transfer credits).
- **No optimistic update on the list.** Same as F001 — pending Zustand store work in Phase 2.
- **Transfer kind still not exposed in UI.** Schema supports it. Will land when transfers become useful (probably alongside Phase 2 multi-account flows).
- **No tests yet.** `computeBalance` is the most-valuable test target now alongside `buildTransactionRow` and money utilities.
- **No Turso instance provisioned.** Local-only via `file:./dev.db`.

## Bundle (current)

```
/           2.85 kB feature  ·  141 kB First Load JS
/accounts   2.48 kB feature  ·  141 kB First Load JS
```

Shared client chunk dominates First Load. Still ~10 kB over `BUDGETS.md` target (130 kB). Will reclaim when charts (F004) and PDF (F005) go behind dynamic import.
