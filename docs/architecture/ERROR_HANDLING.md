# Error Handling

A small, opinionated error taxonomy. No silent failures, no leaked stack traces, no `alert()`.

---

## Error classes (`core/lib/errors.ts`)

```ts
class BurnrateError extends Error {
  constructor(message: string, public readonly cause?: unknown) { super(message); }
}

// Domain
class ValidationError   extends BurnrateError {}   // 400 — input failed Zod parse
class NotFoundError     extends BurnrateError {}   // 404 — entity missing
class ConflictError     extends BurnrateError {}   // 409 — duplicate, version mismatch

// Infra
class DatabaseError     extends BurnrateError {}   // 5xx — Turso/libSQL failure
class NetworkError      extends BurnrateError {}   // browser offline / fetch failed
class SyncError         extends BurnrateError {}   // outbox flush failed permanently

// Export
class ExportError       extends BurnrateError {}   // formatter/analyzer failure
class TokenBudgetError  extends BurnrateError {}   // even after truncation, won't fit
```

## Where errors are thrown

- **Server actions** throw the appropriate subclass after catching low-level errors.
- **Analyzers and formatters** throw `ExportError` only for data-shape violations they cannot recover from.
- **Dexie operations** throw `DatabaseError` (with `cause` set to the underlying Dexie error).
- **Fetch / network code** throws `NetworkError` with the original error attached.

## Where errors are caught

Three layers:

1. **Pure functions don't catch.** Analyzers, formatters, summarizers let errors propagate. The orchestrator decides what to do.
2. **Service / action layer** catches infra errors, decides whether to retry or surface, may rethrow as a domain error if appropriate.
3. **UI** catches at the boundary: forms catch ValidationError to display field errors; pages catch unexpected errors and render an error boundary.

## Offline failures

When `navigator.onLine === false` and the user attempts a mutation:

**MVP:** form submission throws `NetworkError`. Toast: "You're offline. Please reconnect and retry." Form state preserved.

**Phase 2:** mutation writes to Dexie outbox immediately, UI shows the row with a "Pending" badge, sync engine drains when online.

## Sync retries (Phase 2)

Documented in detail in `SYNC_ENGINE.md`. Summary:

- Server 4xx → no retry. Park immediately. User must fix or discard.
- Server 5xx / network → exponential backoff, max 5 attempts.
- After 5 attempts → parked. Outbox UI surfaces parked rows; user can inspect or discard.

## Export failures

Failure modes and responses:

| Failure | Action |
|---|---|
| Loader returns 0 transactions | Generate export anyway; TL;DR says "no activity in range". Not an error. |
| Single analyzer throws | Log the failure; substitute a placeholder analyzer result (`"Could not compute X"`); continue. The export still ships. |
| Formatter throws | Bubble up `ExportError`; show user a "Couldn't generate export" toast with a copy-debug-info button. |
| Token budget exceeded after collapse | Throw `TokenBudgetError`; offer the user the option to switch to chunked output. |

## Partial writes

Server actions are wrapped in a Drizzle transaction whenever they touch >1 row. A failure mid-mutation rolls back; the client sees one clean error and rolls back its optimistic update.

For multi-step flows that can't fit in one transaction (none in MVP, possibly in Phase 2 for recurring rule expansion), we document the compensating actions in the feature spec.

## Optimistic rollback protocol

In Zustand stores:

```ts
applyOptimistic(entry) {
  set(state => ({ pending: { ...state.pending, [entry.tempId]: entry } }));
}
reconcile(tempId, real) {
  set(state => {
    const { [tempId]: _, ...rest } = state.pending;
    return { pending: rest, visibleIds: replaceTempId(state.visibleIds, tempId, real.id) };
  });
}
rollback(tempId) {
  set(state => {
    const { [tempId]: _, ...rest } = state.pending;
    return { pending: rest, visibleIds: state.visibleIds.filter(id => id !== tempId) };
  });
}
```

Every optimistic action **must** call exactly one of `reconcile` or `rollback`. A `try { ... } catch { rollback() }` is the standard pattern.

## What we never do

- ❌ `try { ... } catch {}` (silent swallow).
- ❌ Logging an error and proceeding as if nothing happened.
- ❌ Returning a sentinel value (like `null`) to indicate failure when the type doesn't permit it.
- ❌ Showing technical error messages to the user. ("PostgreSQL constraint violation" — no. "Could not save this expense. Try again?" — yes.)
