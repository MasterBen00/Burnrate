# Architecture Overview

Read this once to build the mental model. Then refer to it only when something feels off.

---

## One-screen summary

**Current pivot:** F008 adds auth and per-user data isolation. The layer model remains the same, but every page/server action that touches user data must resolve a session first, pass `userId` into feature queries, and keep analyzers/exports pure over already-scoped inputs.

```
┌──────────────────────────────────────────────────────────────────────┐
│  app/  (Next.js App Router)                                          │
│  Server components by default. Client islands for forms, charts.     │
├──────────────────────────────────────────────────────────────────────┤
│  features/<feature>/                                                 │
│    dto.ts (Zod) · service.ts · queries.ts · actions.ts · store.ts    │
│    components/{server,client}/ · hooks/                              │
├──────────────────────────────────────────────────────────────────────┤
│  core/                                                               │
│    db/      ── Drizzle + Turso                                       │
│    dexie/   ── IndexedDB mirror + outbox                             │
│    sync/    ── outbox flusher (Phase 2)                              │
│    ai/      ── prompts, token budget, chunking, summarizers          │
│    exports/ ── analyzers · prompt-builders · formatters · exporters  │
│    analytics/  metrics · pipelines · time windows                    │
│    config/  ── flags, limits, thresholds, constants                  │
│    domain/  ── Zod entities (Transaction, Account, Category)         │
│    lib/     ── money, dates, formatters                              │
│    types/   ── branded IDs, utility types                            │
│    instrumentation/ ── timing hooks (no vendor)                      │
└──────────────────────────────────────────────────────────────────────┘

         Turso  ◄────── server actions / RSC ◄────── client
           ▲                                              │
           │                                              ▼
           └──── outbox flusher ◄────── Dexie outbox ◄─── UI mutations
                                                          │
                                                          ▼
                                                  Zustand store
```

## Hybrid data contract

- **Turso** is canonical.
- **Dexie** mirrors Turso row-for-row plus an `outbox` table for pending mutations.
- **Server actions + RSC** are the only DB writers/readers against Turso.
- **The client never imports `core/db/`.** It reads from Dexie and writes to the outbox.

Full lifecycles: `DATA_FLOW.md`.

## Layer responsibilities

| Layer | Owns | Forbidden from |
|---|---|---|
| `app/` | Routing, page shells, layouts | Business logic, direct DB access |
| `features/` | Feature logic, UI, slice-local state | Cross-feature imports (route through `core/`) |
| `core/db/` | Drizzle schema, Turso client | UI, React |
| `core/dexie/` | Client-side mirror, outbox | Server-only modules |
| `core/exports/` | Pure export pipeline | UI, features, app routes |
| `core/ai/` | Prompts, token budget, summarizers | All I/O |
| `core/analytics/` | Metrics, pipelines | All I/O |
| `core/domain/` | Zod entities | Everything else; domain is leaf-level |

## Six hard rules

1. **Zod is source of truth.** No parallel TS types.
2. **Server actions for writes, RSC for reads.** The only `/api/*` route in MVP is `/api/health` (and later `/api/export/[format]` for streaming downloads).
3. **All mutations route through the outbox.** Same path online and offline.
4. **`core/analytics` and `core/exports` are pure.** No DB access, no React, no I/O.
5. **Server components are the default.** Client components are explicit islands.
6. **User ownership is server-derived.** In F008+, user-data queries and mutations are scoped by `userId` from the authenticated session; clients never provide trusted ownership.

## Anti-overengineering rules (full list in `CONVENTIONS.md`)

- No generic repositories.
- No event buses.
- No CQRS.
- No DI containers.
- No plugin systems.
- Add abstraction on the second use case, never the first.
- Prefer deletion over abstraction.
- Every new subsystem must justify its runtime cost **and** cognitive cost.

## See also

- `DATA_FLOW.md` — transaction lifecycle, export flow, outbox lifecycle.
- `HYBRID_DATA_FLOW.md` — Turso/Dexie/Zustand contract in depth.
- `SYNC_ENGINE.md` — outbox flusher protocol.
- `STATE_FLOW.md` — Zustand architecture.
- `COMPONENT_BOUNDARIES.md` — server vs client.
- `FOLDER_STRUCTURE.md` — every folder explained.
- `CONVENTIONS.md` — coding rules.
- `BOUNDARY_RULES.md` — forbidden imports.
- `ERROR_HANDLING.md` — failure modes.
- `SCALING_STRATEGY.md`, `MIGRATION_STRATEGY.md` — future paths.
- `DOMAIN_GLOSSARY.md` — definitions.
