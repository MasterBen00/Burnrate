# 0004 — Vertical feature slices over horizontal layers

**Status:** Accepted
**Date:** 2026-05-22

## Context

Two common organizing principles for a typed full-stack app:

- **Horizontal layers** — group by role: `components/`, `hooks/`, `services/`, `actions/`, `queries/`. Each layer holds all features.
- **Vertical slices** — group by feature: `features/expenses/`, `features/accounts/`, etc. Each slice holds its own components, hooks, services, actions, queries.

For an AI-assisted project where new sessions need to load context for a specific feature quickly, the choice matters: in horizontal layout, loading a feature means reading fragments from 6+ folders.

## Decision

We organize code by **vertical feature slice** under `src/features/<feature>/`.

Cross-cutting concerns that don't belong to a single feature live under `src/core/` (db, dexie, sync, ai, exports, analytics, config, domain, lib, types, instrumentation).

Layer roles within a slice:

- `dto.ts` — Zod schemas (source of truth).
- `service.ts` — pure business logic.
- `queries.ts` — server-side reads.
- `actions.ts` — server actions (mutations).
- `store.ts` — Zustand (only if needed).
- `components/server/` — RSC.
- `components/client/` — `'use client'`.
- `hooks/` — client hooks.

## Consequences

**Good:**
- Loading `features/expenses/` in a new AI session = full context for that feature.
- Boundaries are obvious: cross-feature imports are immediately visible and questionable.
- New developers (human or AI) can grep a feature folder and have the answer.

**Bad:**
- Cross-feature shared components risk being placed twice or stuffed into `core/` prematurely. Mitigation: only promote to `core/` after the second use case, never the first.

## Alternatives considered

- *Horizontal layers:* rejected; fragments context across folders, bad for AI sessions.
- *Hybrid (some horizontal, some vertical):* rejected; ambiguity about where things go is worse than either pure choice.
