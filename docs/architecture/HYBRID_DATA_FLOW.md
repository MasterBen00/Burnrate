# Hybrid Data Flow — Turso ↔ Dexie ↔ Zustand

The contract between the three data stores. Read this before writing any code that touches data.

---

## Roles

| Store | Role | Lives where |
|---|---|---|
| **Turso (libSQL)** | Canonical source of truth | Server only — `core/db/` |
| **Dexie (IndexedDB)** | Client-side mirror + outbox | Client only — `core/dexie/` |
| **Zustand** | UI state, derived views, ephemeral selections | Client only — `features/*/store.ts` |

## Contract

1. **Turso is authoritative.** When in doubt, Turso wins.
2. **Dexie mirrors Turso row-for-row.** Same schema in spirit, modeled to fit Dexie's index limitations (`DEXIE_SCHEMA.md`).
3. **Zustand never holds canonical data.** It holds derived views (lists currently visible, current filters, optimistic-update overlays) and UI-only state (modal open, draft form values).

## Mutation flow (online, MVP)

```
User taps "Add expense"
   │
   ▼
Zustand: optimistic add ── temporary id (uuid v7) ── status='pending'
   │
   ▼
features/expenses/actions.ts: createTransaction(payload)
   │
   ▼
[server] Zod validate → Drizzle insert into Turso → return row
   │
   ▼
[client] receives row → Dexie upsert by id → Zustand reconciles (replace temp id, status='synced')
```

If the server action throws → Zustand rolls back the optimistic add, surfaces the error toast, and the user can retry.

## Mutation flow (offline, Phase 2)

```
User taps "Add expense" while offline
   │
   ▼
Zustand: optimistic add ── status='pending'
   │
   ▼
Dexie: insert into entity table (status='local') AND insert into outbox
   │
   ▼
... (network returns) ...
   │
   ▼
Sync engine drains outbox → calls server action → on success: Dexie row status='synced' → Zustand reconciles
```

See `SYNC_ENGINE.md` for the full protocol.

## Read flow

```
RSC page load:
  app/dashboard/page.tsx (server component)
    └── features/dashboard/queries.ts → Turso → renders shell with data
         │
         ▼
         hydrate client island → seed Dexie with returned data → Zustand reads from Dexie
```

After first load, every navigation is Dexie-first. The client decides when to revalidate against Turso (e.g. user-initiated refresh, or on focus after >5 minutes idle).

## Conflict policy (MVP)

There is none. MVP requires online for writes, so concurrent writes don't happen.

## Conflict policy (Phase 2, last-write-wins)

- Every row has `updatedAt`.
- On sync, server compares incoming `updatedAt` with current row.
- Whichever is newer wins. Older changes are silently dropped (acceptable for single-user, low-frequency edits).

## Forbidden patterns

- ❌ Client code importing from `core/db/` (Turso client). Lint-enforced.
- ❌ Server actions reading from Dexie. Impossible (Dexie is browser-only) but worth stating.
- ❌ Zustand persisting transaction data via `persist` middleware. Dexie is the persistence layer, not Zustand.
- ❌ Optimistic updates without a rollback path.
