# Session Start Protocol

**Every new AI session must run this protocol before writing code.**

The goal: load enough context to act correctly, without burning the context window on speculative reading.

---

## Step 1 — Load the bootstrap (auto-loaded)

`CLAUDE.md` at the project root is loaded automatically. It contains the three hard rules and the map of where things live. Do not re-read it; you already have it.

## Step 2 — Load the living state

Read in this order:

1. `docs/progress/CURRENT_STATE.md` — what's done, what's in progress, what's next, known issues.
2. `docs/planning/TASKS.md` — the kanban; pick the next task or confirm the one the user named.
3. `docs/planning/MVP_SCOPE.md` — only if you're unsure whether something belongs in this sprint.

## Step 3 — Load the task's slice

**Current priority override:** F008 multi-user/auth is the next build step. If `CURRENT_STATE.md` says F008 is active, immediately load `docs/features/008-multi-user.md` and `docs/decisions/adr/0009-better-auth-multi-user.md` before proposing work.

For the task you're about to work on:

- If it's a **feature task**: read `docs/features/NNN-<feature>.md` end to end.
- If it's a **schema change**: read `docs/db/SCHEMA.md`.
- If it's an **export change**: read `docs/exports/AI_EXPORT_SPEC.md` and `docs/exports/EXPORT_PIPELINE.md`.
- If it's a **sync/offline change**: read `docs/architecture/SYNC_ENGINE.md` and `docs/architecture/DATA_FLOW.md`.
- If it's a **UI change**: read `docs/ui/DESIGN_SYSTEM.md` and the relevant feature spec.

Skim `docs/architecture/OVERVIEW.md` only if you don't already have an accurate mental model. Don't deep-read it on every session.

## Step 4 — Load the constraints

Skim, do not deep-read:

- `docs/architecture/CONVENTIONS.md` — coding rules and anti-overengineering rules.
- `docs/architecture/BOUNDARY_RULES.md` — forbidden imports.
- The two most recent ADRs in `docs/decisions/adr/`.

## Step 5 — Summarize your understanding

Before touching code, post a short message to the user:

> Loaded context. Working on **<task>**. Understanding: **<one-paragraph summary of what the task requires and how it fits>**. Proposed approach: **<3-5 bullet points>**. Risks/unknowns: **<list>**. Proceed?

## Step 6 — Wait for approval before:

- Adding a new dependency.
- Introducing a new architectural pattern (a new layer, a new abstraction, a new subsystem).
- Modifying anything in `core/exports/**`, `core/ai/**`, or `core/domain/**`.
- Changing the database schema.
- Changing a hard rule documented in `CLAUDE.md` or `CONVENTIONS.md`.

For routine implementation work inside an already-specced feature, you may proceed without waiting.

---

## Token budget guidance

Steps 1-4 should consume roughly **5,000-10,000 tokens** of context — small enough to leave plenty of room for the actual work. If you find yourself wanting to load more than this, you're probably reading speculatively. Stop and ask what's actually needed.
