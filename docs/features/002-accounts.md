# 002 — Accounts / Wallets

**Status:** Implemented
**Phase:** MVP
**Spec version:** 1.0

---

## Overview

Manage the user's accounts and wallets. Burnrate is opinionated: balances are **derived** from transactions, not stored. The user enters an opening balance once; every change after that is a transaction.

## UX Goals

- Accounts page is at-a-glance: name, type, current balance, last-30-day trend sparkline.
- Adding an account is a one-screen form: name, type, opening balance, currency. Done.
- Archive (soft delete) is preferred over delete. We never destroy historical context.

## Data Model

Lives in `accounts` table. See `docs/db/SCHEMA.md`. Balances are derived as:

```
balance(account) = openingBalance
                 + sum(amount where kind = 'income'   and accountId = account.id)
                 + sum(amount where kind = 'transfer' and toAccountId = account.id)
                 - sum(amount where kind = 'expense'  and accountId = account.id)
                 - sum(amount where kind = 'transfer' and accountId = account.id)
                 - sum(amount where kind in (debt/installment/recurring_expense) and accountId = account.id)
```

`balance_snapshots` is a cache populated by a background job (Phase 2); MVP computes on demand.

## API

### Server actions

- `createAccount(input) → Account`
- `updateAccount(id, input) → Account`
- `archiveAccount(id) → Account`
- `restoreAccount(id) → Account`

### Server queries

- `listAccounts(includeArchived?) → AccountWithBalance[]`
- `accountById(id) → AccountWithBalance | null`
- `accountBalanceAt(id, asOf?) → number` — for historical balance reporting.

## UX Flow — Add account

1. `/accounts` → "Add account" button → opens dialog.
2. Fields: name, type (Cash, Bank, Card, Savings, Emergency, bKash, Nagad, Digital Wallet), opening balance (defaults to 0), currency (defaults to user's primary).
3. Submit → server action → list updates.

## UX Flow - Edit account

1. `/accounts` shows each account as an `AccountCard`.
2. "Edit" expands an inline form on that card.
3. Fields: name and type.
4. Submit calls the existing `updateAccount` server action and revalidates `/accounts` and `/`.
5. Archive/restore stays on the same card and continues to preserve historical transactions.

Opening balance and include-in-burn/runway flags remain supported by the update DTO/action, but are not exposed in the UI yet. Add them only after real usage shows a need.

## Edge Cases

- **Archive account with non-zero balance** → warning dialog. Confirm proceeds; the account is hidden but the balance still counts toward runway unless `includeInRunway = false`.
- **Restore archived account** → un-archives; balance recomputes from history.
- **Delete (hard)** — not exposed in UI. Only "archive." Hard delete would orphan transactions and is unrecoverable.
- **Multi-currency accounts** — each account has a fixed currency. Cross-currency transfers create two transactions and need an FX field (Phase 3).
- **Opening balance changed after transactions exist** → allowed; recompute on next query. Add a TODO to surface a warning ("This shifts your historical balance by X").

## Empty States

- No accounts: onboarding screen explains the concept and asks for one to seed.

## Performance

- Account list with derived balances for 20 accounts: <100ms server time.
- Sparkline computation is per-account-per-30-days; runs on the server and is cached in the RSC render.

## Mobile Behavior

- Account cards are tap targets that open the per-account ledger view (Phase 2).
- Add via FAB on the accounts page.

## Analytics Implications

- `includeInRunway` flag controls which accounts contribute to the runway numerator.
- `includeInBurn` controls which expenses count toward burn (useful to exclude reimbursable accounts).

## Export Implications

- Exports include a "Accounts Snapshot" section listing each account, type, and current balance.
- Account totals are derived inside the export pipeline using the same balance formula.

## Acceptance Criteria

1. User can create, rename, change-type, archive, and restore an account.
2. Current balance shown matches the computed sum of contributing transactions.
3. Archived accounts hidden from default views.
4. Onboarding creates default accounts (Cash, bKash).
5. Multi-currency display works: BDT and USD accounts show their own currency formatting.

## Out of Scope (MVP)

- Per-account ledger view (Phase 2).
- Account-level reports.
- Bank sync / Plaid-style integration.
- Cross-currency conversion handling beyond storing the raw amount.
- Sparkline trend (Phase 2; MVP shows balance only).

## Open Questions

_(none)_
