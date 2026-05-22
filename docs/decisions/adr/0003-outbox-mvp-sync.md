# 0003 — Outbox-based sync, last-write-wins, no version vectors in MVP

**Status:** Accepted
**Date:** 2026-05-22

## Context

We want offline writes eventually. Distributed-systems literature offers many sync models (CRDTs, OT, version vectors, two-phase commit). All are correct; most are overkill for a single-user, single-device personal finance app where conflicts are rare and recoverable.

## Decision

MVP sync — when introduced in Phase 2 — uses a **serial outbox** with **last-write-wins** semantics:

- All client mutations write to the Dexie `outbox` table with `{id, op, payload, attempts, createdAt}`.
- A single sync worker drains the outbox in order when `navigator.onLine === true`.
- Server applies each mutation; conflicts are resolved by taking the writer's `updatedAt` as authoritative.
- Failed mutations retry with exponential backoff, capped at 5 attempts before surfacing as a Known Issue and pausing the queue.

**Out of scope for MVP and Phase 2:**

- Version vectors.
- CRDT-based merge.
- Conflict resolution UI.
- Operational transform.

**Explicit philosophy:** *Sync simplicity is prioritized over perfect distributed consistency in MVP.*

## Consequences

**Good:**
- A few hundred lines of code instead of a few thousand.
- Failure modes are inspectable (you can see the outbox table).
- Easy to reason about; easy to debug.

**Bad:**
- If a user edits the same transaction on two devices simultaneously, one edit silently wins.
- Acceptable because: (a) single-device in MVP, (b) personal finance edits are infrequent and low-stakes per edit, (c) any data loss is bounded and visible in the transaction history.

## Alternatives considered

- *Version vectors:* deferred to Phase 3, when multi-device becomes real.
- *CRDTs:* rejected as overkill; even Linear and Notion get away without them for years.
- *Server-only writes (no outbox):* rejected — breaks offline-first promise.
