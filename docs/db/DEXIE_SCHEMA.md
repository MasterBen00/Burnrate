# Dexie Schema (IndexedDB mirror)

Dexie mirrors Turso row-for-row. Indexes are tuned for client read patterns, not write patterns.

---

## Database name

`burnrate` (single-tenant). When auth lands, the name becomes `burnrate:<userId>` so multi-user on the same device doesn't collide.

## Tables and indexes (v1)

```ts
db.version(1).stores({
  // Mirror tables
  accounts:     'id, type, archivedAt',
  categories:   'id, parentId, nature, archivedAt',
  transactions: 'id, occurredAt, accountId, categoryId, kind, syncStatus, [accountId+occurredAt], [categoryId+occurredAt]',
  tags:         'id, name',
  transaction_tags: '[transactionId+tagId], tagId',

  // Local-only tables
  outbox:       'id, status, nextAttemptAt, createdAt',
  meta:         'key',   // arbitrary kv store for "lastSyncAt", schema version, etc.
});
```

`id` is the primary key (uuid v7). Comma-separated entries after the PK declare indexed fields. Compound indexes use the `[a+b]` syntax.

## The `outbox` table

Local-only; never mirrored to Turso. See `SYNC_ENGINE.md` for the row shape.

## The `meta` table

Tiny KV store for housekeeping:

```
key                 | value
--------------------+----------------------------------
lastSyncAt          | 2026-05-22T10:34:00Z
schemaVersion       | 1
lastSeenTransactionId | <uuid>
```

## Mirroring discipline

- After every successful server mutation, the client upserts the returned row into the corresponding Dexie table.
- After every RSC-fetched page that returns entity rows, the client bulk-upserts into Dexie.
- Dexie reads never block UI rendering — the page renders from server-fetched data, then hydrates Zustand from Dexie if richer/cached data exists.

## Version upgrades

Each schema change bumps the version and provides an upgrade function. See `MIGRATIONS.md` for the pattern.

## What NOT to put in Dexie

- ❌ Anything sensitive in plain text (covered by `docs/security/SECURITY.md`; Phase 3 introduces optional encryption).
- ❌ Computed metrics. Compute on demand from cached transactions.
- ❌ Multi-user data without namespacing the DB name.
