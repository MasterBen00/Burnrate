# 001 — Expenses (Transactions)

**Status:** Implemented (MVP + transfer quick-add + settings default account)
**Phase:** MVP
**Spec version:** 1.0

---

## Overview

Capture every money movement — expenses, income, transfers — with the lowest possible friction. This is the most-touched surface in the app; if logging takes more than 3 seconds it fails.

## UX Goals

- Sub-3-second add path on mobile.
- Numeric keyboard auto-opens on the amount field.
- Settings default account, then last-used account, and "today" pre-selected.
- Quick-add reachable from any screen via FAB or `/add` deep link.
- Edit/delete from list with single tap → edit dialog.

## Data Model

Lives in `transactions` table. See `docs/db/SCHEMA.md`. MVP uses `kind ∈ {expense, income, transfer}` only.

For transfers: `accountId` is source, `toAccountId` is destination, `categoryId` is null.

## API

### Server actions (`features/expenses/actions.ts`)

- `createTransaction(input: CreateTransactionInput) → Transaction`
- `updateTransaction(id: TransactionId, input: UpdateTransactionInput) → Transaction`
- `deleteTransaction(id: TransactionId) → void`

All inputs Zod-validated via `features/expenses/dto.ts`.

### Server queries (`features/expenses/queries.ts`)

- `transactionsInRange(range: DateRange, filters?: TransactionFilters) → Transaction[]`
- `transactionById(id: TransactionId) → Transaction | null`
- `recentTransactions(limit: number) → Transaction[]`

### Bank-statement import

Open **Import bank statement** from Transactions. Select an active account, upload a UTF-8 CSV with headers, then map date, optional description, and either a signed amount or debit and credit columns. Preview separates new, invalid, and duplicate rows. Dupe matching uses date, direction, amount and a normalized description within the selected account and currency. The import runs in one database transaction and checks the preview again before saving. History can undo a batch, removing only transactions created by that import. Maximum statement size is 256 KB and 2,000 records.

Signed-out visitors can run **Preview sample CSV** on the homepage. It runs the statement parser and duplicate classifier against a bundled fictional CSV and one simulated existing expense.

The import form links to a sample CSV showing the default date and signed amount format, including a quoted description with a comma.

### Mobile transaction history

`GET /api/mobile/transactions` uses the mobile session and accepts `q`, `accountId`, `categoryId`, `from`, `to`, `page` and `limit`. Date boundaries are inclusive UTC dates. Account filtering includes transfers into and out of the account. The response contains `transactions`, `transactionTags` and `nextPage`, which is null on the final page.

## UX Flow — Quick add

1. User taps the FAB on any screen → `/add` opens as a bottom sheet (mobile) or centered dialog (desktop).
2. Amount field auto-focuses with numeric keyboard.
3. Type defaults to Expense. Account defaults to the Settings default account when configured, otherwise last-used.
4. If type is Expense/Income: category is required.
5. If type is Transfer: source account (`accountId`) and destination account (`toAccountId`) are required, must differ, and `categoryId` is omitted.
6. Date defaults to today. Note collapsed.
7. Submit → optimistic insert in UI → server action call → reconcile.
8. Success toast: "Saved" with Undo for 5 seconds.

## Edge Cases

- **Amount = 0** → blocked at validation. Toast: "Amount must be positive."
- **Account archived after transaction created** → existing transaction keeps its `accountId`; UI shows the account name greyed out. New transactions can't pick archived accounts.
- **Category archived** → transaction keeps its `categoryId`; reports group under "Archived: X".
- **Transfer to same account** → blocked at validation.
- **Future-dated transaction** → allowed (user may pre-log a known payment). Burn calculations only count transactions with `occurredAt <= now`.
- **Network failure mid-create** → Zustand rolls back optimistic insert; form preserved; toast offers retry.
- **Deleting a transaction that's a `recurring_instance`** → allowed; doesn't unlink from the rule. Rule continues to materialize new instances.

## Empty States

- First-ever screen view: "No transactions yet. Add your first one." with CTA → `/add`.
- Filtered list with no matches: "No transactions match your filters. Clear filters?"

## Performance

- Quick-add open → interactive: <100ms.
- Transaction list render of 500 rows: <300ms on mid-range mobile (uses virtualization beyond 100 rows).
- Optimistic add visible: <16ms (one frame).

## Mobile Behavior

- FAB on bottom-right; thumb-zone.
- Bottom sheet uses native swipe-to-dismiss.
- Amount input uses `inputmode="decimal"` for the correct keyboard.
- Long-press a list row for context menu (edit / duplicate / delete).

## Analytics Implications

- Feeds every metric in `core/analytics/metrics/` (burn, runway, discretionary ratio, etc.).
- Required for: daily/monthly/weekly burn, category breakdown, top transactions.

## Export Implications

- Every analyzer consumes `Transaction[]` from this feature.
- Markdown export's "Raw Transactions" section is paged output from `transactionsInRange`.
- JSON export's `transactions` array uses the canonical `Transaction` shape from `core/domain/transaction.ts`.

## Acceptance Criteria

1. User can create and delete expense/income/transfer transactions from the UI.
2. Quick-add can be completed in <3 seconds for a returning user (measured).
3. Validation rejects amount ≤ 0 and same-account transfers.
4. Transaction list renders 500 rows within budget on mid-range mobile.
5. Optimistic updates roll back cleanly on server failure.
6. Edits preserve `createdAt`, update `updatedAt`.
7. Deletion is soft for transactions referenced by recurring rules (Phase 2); hard delete in MVP because no rules exist.

## Out of Scope (MVP)

- Receipt attachments.
- Location capture.
- Multi-select bulk delete.
- Tags UI (column exists; no UI in MVP).
- Recurring/installment/debt transaction kinds.

## Open Questions

_(none)_

