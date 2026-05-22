# 0001 — Hybrid data architecture (Turso primary, Dexie cache + outbox)

**Status:** Accepted
**Date:** 2026-05-22

## Context

The app must work on flaky mobile connections, deploy to Vercel (serverless, ephemeral filesystem), and remain extensible toward multi-device sync. Possible models considered:

- **Client-only** — IndexedDB only, no server DB. Zero ops but locks data in one browser.
- **Turso only** — server-authoritative; no offline support.
- **Local SQLite for dev, Turso for prod** — splits the model in two; loses "local-first" claim.
- **Hybrid** — Turso source of truth, Dexie cache + outbox on client.

## Decision

We use **Hybrid**:

- **Turso** is the canonical source of truth.
- **Dexie (IndexedDB)** mirrors Turso tables 1:1 on the client, plus a dedicated `outbox` table for pending mutations.
- **Server actions and RSC** are the only writers/readers against Turso. The client never touches Drizzle directly.
- **Sync engine** drains the outbox when online (Phase 2; MVP requires online for writes).
- **Zustand** holds UI state derived from Dexie; it never owns canonical data.

## Consequences

**Good:**
- Offline reads from day one. Offline writes possible from Phase 2 with one subsystem swap.
- Vercel-friendly (serverless functions only talk to Turso; no filesystem dependence).
- Mobile-fast: after first load, navigation reads from Dexie, not the network.
- Future-ready for auth and multi-device sync via the same outbox model.

**Bad:**
- Two schemas to keep aligned (Drizzle + Dexie). Mitigation: both derive from Zod in `core/domain/`.
- More moving parts than a single-store model. Justified because the offline-first promise is core.
- Initial complexity cost paid before users see benefit. Acceptable because Phase 2 work would be much more invasive without this foundation.

## Alternatives considered

- *Client-only:* rejected — no path to multi-device without a major rewrite.
- *Turso only:* rejected — would break on every mobile connection drop.
- *Local SQLite for dev / Turso for prod:* rejected — divergent stacks, hard to test offline reliably.
