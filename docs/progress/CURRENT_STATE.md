# Current State

_Single source of truth for what exists and what's next. Update at every Session End._

**Last updated:** 2026-05-22
**Updated by:** Session 2 — F001 (Expenses) data layer + minimal UI

---

## Completed

- [x] Project documentation and AI memory system established (`docs/`, `CLAUDE.md`).
- [x] Architecture defined and recorded in ADRs 0001–0006.
- [x] Database schema (Drizzle) defined in `src/core/db/schema.ts`; documented in `docs/db/SCHEMA.md`.
- [x] Dexie client cache schema defined in `src/core/dexie/db.ts`.
- [x] Next.js 15 + TypeScript + Tailwind + shadcn primitives + Drizzle + libSQL scaffold runs (`next dev`, `next build`).
- [x] Domain Zod schemas (Transaction, Account, Category) in `src/core/domain/`.
- [x] `core/config/` constants, limits, thresholds, flags.
- [x] AI export spec (`docs/exports/AI_EXPORT_SPEC.md`) — canonical markdown format and token policy.
- [x] Local DB working via `file:./dev.db`; migrations applied via `drizzle-kit migrate`.
- [x] **F001 — Expenses (data layer + minimal UI)** —
  - Zod input schemas in `src/features/expenses/dto.ts` (source of truth).
  - Pure service helpers in `src/features/expenses/service.ts` (`buildTransactionRow`).
  - Server queries in `src/features/expenses/queries.ts` (`recentTransactions`, `transactionById`, lite lookups).
  - Server actions in `src/features/expenses/actions.ts` (`createTransaction`, `deleteTransaction`, `updateTransactionNote`).
  - RSC list (`components/server/RecentTransactions.tsx`) + client quick-add form (`components/client/QuickAddForm.tsx`) + delete button.
  - Minimal default seed (`src/core/db/seed.ts`) creates a "Cash" account and "Other" category on first load so the app is usable before F002/F003.
  - `app/page.tsx` rewired: quick-add card on top, recent list below.
- [x] shadcn primitives written by hand (`button`, `input`, `label`, `card`) — avoids interactive `shadcn init`.
- [x] ESLint boundary config corrected — restriction now applies only to `core/exports/**`, `core/ai/**`, `core/analytics/**` (was incorrectly global).
- [x] `next.config.ts` updated for Next 15's `typedRoutes` top-level option.

## In Progress

_(none — handoff state)_

## Blocked

_(none)_

## Next Recommended Step

**F002 — Accounts (full slice).** The seed currently creates a single Cash account; F002 replaces this with proper CRUD and the default seed set (Cash, bKash, Nagad, Primary Bank).

1. Read `docs/features/002-accounts.md`.
2. Add `src/features/accounts/dto.ts` (Zod for Account create/update inputs).
3. Add `src/features/accounts/queries.ts` (`listAccounts`, `accountById`, balance derivation).
4. Add `src/features/accounts/actions.ts` (`createAccount`, `updateAccount`, `archiveAccount`).
5. Add `/accounts` route with list + add form.
6. Replace the single-account seed in `src/core/db/seed.ts` with the F002 default set, or remove it once `/onboarding` lands.
7. Wire the Quick-add form to accept an account selector instead of the hardcoded default.

After F002, F003 (Categories) follows the same pattern with the seed category tree from `docs/features/003-categories.md`.

## Known Issues

- **No category selector in Quick-add yet.** Form pins every transaction to the single seeded "Other" category. Will be lifted in F003 — the dto already supports arbitrary `categoryId` so the form is the only thing to change.
- **No account selector in Quick-add yet.** Same situation; lifted in F002.
- **No tests yet.** Per `docs/testing/TESTING.md`, the service helpers in `src/features/expenses/service.ts` and the money utilities in `src/core/lib/money.ts` are the most-valuable to test. Add when F001 gets revisited.
- **Transfer kind not exposed in UI.** Schema supports it; the form omits the `transfer` option for now. Add when F002 lands (transfers need a destination account selector).
- **`next-pwa` still emits during dev builds** — disabled in `dev` per `next.config.ts`, so this only matters on `build`. No regression.
- **No Turso instance provisioned.** Running against `file:./dev.db` locally. Production deploy requires real Turso URL + token (see `docs/deployment/VERCEL.md`).
