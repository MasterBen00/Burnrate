# Pre-Deploy Features Design

**Date:** 2026-05-22
**Status:** Approved
**Scope:** Four features required before production deploy.

---

## Overview

Four missing MVP features implemented before Vercel deploy:

1. Transaction Edit Page — `/transactions/[id]/edit`
2. Transaction History Page — `/transactions`
3. Settings Page — `/settings`
4. Dexie Read-Cache — true offline reads

---

## 1. Transaction Edit Page

**Route:** `/transactions/[id]/edit`

### Changes to `QuickAddForm`

- Add `mode: 'create' | 'edit'` prop (default `'create'`).
- Add `initialValues?: CreateTransactionInput` prop.
- In edit mode, form pre-fills all fields from `initialValues`.
- In edit mode, submit calls `updateTransaction(id, input)` instead of `createTransaction(input)`.
- After successful save, redirect to `/transactions`.

### New files

- `src/app/transactions/[id]/edit/page.tsx` — server component. Fetches transaction by ID via `transactionById`, resolves accounts + categories lists, renders `EditTransactionClient`.
- `src/features/expenses/components/client/EditTransactionClient.tsx` — thin client wrapper that renders `QuickAddForm` in edit mode with pre-filled values.

### Edit entry points

- `RecentTransactions` table: add pencil icon link to `/transactions/[id]/edit` next to the delete button.
- Transaction history table (Feature 2): same pencil icon.

---

## 2. Transaction History Page

**Route:** `/transactions`

### Architecture

Server component. All filter state lives in URL query params — zero client-side filter state. Page re-renders on filter change via `<Link>` and `router.push`.

### Filters (URL query params)

| Param | Type | Default |
|---|---|---|
| `from` | ISO date string | First day of current month |
| `to` | ISO date string | Today |
| `accountId` | string | `''` (all) |
| `categoryId` | string | `''` (all) |
| `kind` | `expense\|income\|transfer\|''` | `''` (all) |
| `q` | string | `''` (note search) |
| `page` | number | `1` |

### Pagination

- 25 rows per page.
- Prev / Next links using `?page=N`.
- Server-rendered — no client JS required for navigation.

### New files

- `src/app/transactions/page.tsx` — server component, parses searchParams, calls `transactionsInRange` with filters, renders filter bar + table + pagination.
- `src/features/expenses/components/server/TransactionTable.tsx` — shared table component used by both `RecentTransactions` (no filters, limit 20) and the history page.
- `src/features/expenses/components/client/TransactionFilters.tsx` — client component for the filter form (controlled inputs that push to URL).

### Queries

Extend `transactionsInRange` in `features/expenses/queries.ts` to accept optional `accountId`, `categoryId`, `kind`, `q`, `page`, `limit` filter params.

### Nav

Add "Transactions" link to the nav bar on all pages.

---

## 3. Settings Page

**Route:** `/settings`

### Storage

Zustand store with `persist` middleware. Key: `burnrate-settings` in `localStorage`.

### Schema (Zod)

```ts
const SettingsSchema = z.object({
  currency: z.enum(['BDT', 'USD', 'EUR', 'GBP']).default('BDT'),
  timezone: z.string().default(''), // empty = browser Intl detected
  defaultAccountId: z.string().default(''),
  theme: z.enum(['light', 'dark', 'system']).default('system'),
});
```

### Theme

Use `next-themes` if already installed (check `package.json`). If not, apply a `data-theme` attribute on `<html>` via a `useEffect` in the settings store. shadcn/ui's CSS variables support this natively.

### Integration points

- `QuickAddForm`: reads `defaultAccountId` from settings store as fallback when no prop is passed.
- Client-side money/date formatters: pass `currency` and `timezone` from store.
- `layout.tsx`: wraps app in `ThemeProvider` (or equivalent) reading from settings store.

### New files

- `src/core/config/settings-store.ts` — Zustand store definition + `SettingsSchema`.
- `src/app/settings/page.tsx` — client component. React Hook Form + Zod. Loads accounts for the default-account selector. On save, writes to store. Changes are immediate.
- `src/features/accounts/queries.ts` — reuse `listAccountsForSelector` (already exists).

### Nav

Add "Settings" link to the nav bar on all pages.

---

## 4. Dexie Read-Cache (True Offline Reads)

### Strategy

Full sync on app init + write-through invalidation. `syncedAt` TTL of 5 minutes prevents redundant re-fetches on tab focus.

### Dexie tables

Mirrors Turso schema. Three tables:

| Table | Drizzle source |
|---|---|
| `transactions` | `transactions` |
| `accounts` | `accounts` |
| `categories` | `categories` |

### Sync flow

1. On app mount, `SyncProvider` reads `syncedAt` from `localStorage`.
2. If stale (null or >5 min old), calls `syncAll()`:
   - Three parallel server actions: `dumpTransactions()`, `dumpAccounts()`, `dumpCategories()`.
   - Each returns the full table as a typed array.
   - Dexie `bulkPut` replaces all rows.
   - Sets `syncedAt = Date.now()` in `localStorage`.
3. Every mutating server action calls `invalidateSync()` (sets `syncedAt = null` in `localStorage`).

### Offline reads

Client components that need to work offline use Dexie hooks via `useLiveQuery`. Server components continue to query Turso directly (they run server-side).

### New files

- `src/core/dexie/db.ts` — Dexie instance, schema version 1, three tables. (May partially exist — check before creating.)
- `src/core/dexie/sync.ts` — `syncAll()`, `invalidateSync()`, `getSyncAge()`.
- `src/core/dexie/hooks/useTransactions.ts` — `useLiveQuery` wrapper with filter params.
- `src/core/dexie/hooks/useAccounts.ts` — `useLiveQuery` wrapper.
- `src/core/dexie/hooks/useCategories.ts` — `useLiveQuery` wrapper.
- `src/features/expenses/sync-actions.ts` — `dumpTransactions()` server action.
- `src/features/accounts/sync-actions.ts` — `dumpAccounts()` server action.
- `src/features/categories/sync-actions.ts` — `dumpCategories()` server action.
- `src/app/_components/SyncProvider.tsx` — client component mounted in `layout.tsx` that runs `syncAll()` on mount. Lives in `app/` since it is an app-level integration concern, not a feature.

### Boundary rules compliance

- `core/dexie/` imports only from `core/domain/` and `core/lib/`. No `features/` imports.
- Dump server actions live in `features/*/sync-actions.ts` and call `core/db/` — valid per boundary rules.
- `SyncProvider` lives in `app/_components/` — it's the app-level integration layer, not a feature or core module.

---

## Nav bar (consolidated)

All pages get the same nav links:

```
Home / Transactions / Dashboard / Accounts / Categories / Exports / Settings
```

---

## Out of scope

- Offline writes (write outbox, conflict resolution) — Phase 2.
- Delta sync / watermark-based incremental sync — Phase 2.
- Settings sync across devices — Phase 2 (settings in DB).
- CSV / PDF export formatters — Phase 2.
