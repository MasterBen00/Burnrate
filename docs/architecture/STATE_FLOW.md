# State Flow — Zustand and the layers of state

## Four layers of state

| Layer | Lives in | Examples | Persistence |
|---|---|---|---|
| **Server state** | Turso | All canonical entities | Durable |
| **Client cache** | Dexie | Mirror of server state | Durable on device |
| **UI state** | Zustand | Lists currently visible, filters, modal open, draft form | Memory |
| **Ephemeral** | React local state (`useState`) | Focused input, hover state | Memory |

Each layer answers a different question. Don't mix them.

## Zustand store conventions

- One store per feature slice: `features/<feature>/store.ts`.
- Stores hold UI state and **derived views**, never canonical entity data.
- Stores never call `fetch`, never call server actions directly. They expose actions that components invoke.
- Stores never persist via `persist` middleware. Dexie is the persistence layer.

Anatomy of a typical slice store:

```ts
type ExpensesUI = {
  // derived view (snapshot pulled from Dexie)
  visibleIds: string[]
  filters: { range: DateRange, category: string | null, account: string | null }
  // optimistic overlay
  pending: Record<string, OptimisticEntry>
  // mutations on the UI state
  setRange(r: DateRange): void
  setCategory(id: string | null): void
  applyOptimistic(entry: OptimisticEntry): void
  reconcile(tempId: string, real: Transaction): void
  rollback(tempId: string): void
}
```

## Optimistic updates protocol

1. UI calls a slice action (e.g. `addExpense(input)`).
2. Slice action assigns a tempId (uuid v7) and calls `store.applyOptimistic({ tempId, input })`.
3. Slice action calls the server action.
4. On success → `store.reconcile(tempId, returnedRow)` and `dexie.transactions.put(returnedRow)`.
5. On failure → `store.rollback(tempId)` and surface the error.

The store never sees DB rows directly except as a result of the server action returning. It does see Dexie rows (when seeding the visible list).

## How RSC and Zustand cooperate

- Server components fetch initial data, render the shell, and pass typed data to client islands.
- Client islands seed the Zustand store on mount via `useEffect(() => store.seed(initialData), [])`.
- After seeding, the store is the source of truth for what the UI displays.
- Re-fetches happen via explicit user action (pull-to-refresh) or background revalidation when the tab regains focus.

## Forbidden in stores

- ❌ `fetch`, axios, server-action calls inside store actions. Wrap them in the feature's `actions.ts` module and let stores call _that_.
- ❌ `persist` middleware. Use Dexie.
- ❌ Cross-feature store imports. If two features need shared state, lift it to a `core/lib/ui-state.ts` module or pass it down explicitly.
- ❌ Storing computed metrics (burn rate, runway). Compute them on demand from analyzers; cache only if profiling shows a need.

## Stores in the MVP

- `features/expenses/store.ts` — transaction list view state, filters, optimistic overlay.
- `features/dashboard/store.ts` — selected period, chart view toggle.
- `features/exports/store.ts` — pending export request, last generated artifact (for re-download).

That's it. Accounts and categories are server-rendered with simple form mutations; no Zustand needed.
