# Sync Engine

**Status (2026-05-22):** Read-cache + offline writes implemented for transactions. Accounts/categories remain online-only.

- **Reads:** Dexie IndexedDB cache. `SyncProvider` runs `syncAll()` on app mount with a 5-minute TTL. Full table dumps via server actions. Three `useLiveQuery` hooks for client components.
- **Writes:** Offline-capable for transactions. `enqueueCreate/Update/Delete` in `features/expenses/offline.ts` write to Dexie optimistically and queue an `OutboxRow`. `FlushProvider` drains the queue via `core/dexie/flusher.ts` (exponential backoff, 5 max attempts, parks on failure). Server actions are idempotent (`applyOutboxCreate` uses `onConflictDoNothing`).
- **Outbox:** Implemented for transactions. Accounts/categories remain Phase 2.

---

## Philosophy

*Sync simplicity is prioritized over perfect distributed consistency in MVP and Phase 2.*

We use a serial outbox with last-write-wins. We do not use version vectors, CRDTs, or operational transform. See ADR-0003 for why.

## The outbox row

```ts
type OutboxRow = {
  id: string                    // uuid v7
  op: 'create' | 'update' | 'delete'
  entity: 'transaction' | 'account' | 'category'
  payload: Json                 // Zod-validated payload for the op
  attempts: number              // increments on each failure
  nextAttemptAt: ISOString      // earliest time to retry; populated on backoff
  createdAt: ISOString
  lastError: string | null
  status: 'pending' | 'in-flight' | 'parked'
}
```

## The flusher

A single client-side worker. Pseudocode:

```ts
async function flush() {
  if (!navigator.onLine) return;
  while (true) {
    const next = await dexie.outbox
      .where('status').equals('pending')
      .and(r => Date.parse(r.nextAttemptAt) <= Date.now())
      .first();
    if (!next) return;

    await dexie.outbox.update(next.id, { status: 'in-flight' });
    try {
      await applyMutation(next);                 // calls the appropriate server action
      await dexie.outbox.delete(next.id);
    } catch (err) {
      const attempts = next.attempts + 1;
      if (attempts >= MAX_ATTEMPTS) {
        await dexie.outbox.update(next.id, { status: 'parked', lastError: String(err), attempts });
        notifyUser('A sync failed; check the outbox.');
        return;
      }
      const delayMs = Math.min(BASE_BACKOFF_MS * 2 ** attempts, MAX_BACKOFF_MS);
      await dexie.outbox.update(next.id, {
        status: 'pending',
        attempts,
        nextAttemptAt: new Date(Date.now() + delayMs).toISOString(),
        lastError: String(err),
      });
    }
  }
}
```

## Trigger conditions

The flusher runs on:

- App startup (after Dexie initializes).
- `window.addEventListener('online', flush)`.
- After every successful local mutation (so single-shot writes drain immediately when online).
- Periodically every 60 seconds while the tab is foregrounded (cheap safety net).

## Conflict resolution

- Server compares incoming `updatedAt` with current row's `updatedAt`.
- Newer wins. Older drops silently.
- The server stores the previous value briefly under a `replaced_rows` debug table (Phase 3) to give the user a way to recover overwrites if needed. Out of scope for Phase 2.

## What the engine deliberately does NOT do

- ❌ Maintain version vectors per row.
- ❌ Surface a conflict UI.
- ❌ Reorder mutations for optimization.
- ❌ Batch mutations into transactions on the wire.
- ❌ Sync schemas. Schema changes are migrations, not sync events.

## Failure modes (also in `ERROR_HANDLING.md`)

| Failure | Behavior |
|---|---|
| Network drop mid-flight | mutation retried; idempotency via `op-id` header ensures no duplicates |
| Server 4xx (validation) | mutation parked immediately, surfaced to user, manual fix required |
| Server 5xx | exponential backoff retry up to MAX_ATTEMPTS |
| `MAX_ATTEMPTS` reached | row parked, badge on outbox UI, user can inspect and discard or retry |

## Multi-device (Phase 3, not Phase 2)

Phase 2 supports a single device going offline and reconnecting. True multi-device — two devices editing the same row while both offline — requires more sophisticated reconciliation. We will revisit when needed, with a new ADR.
