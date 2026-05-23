# Burnrate

**Personal money management for financial awareness, spending control, and survival budgeting.**
The app's differentiator is **AI-ready exports**, not in-app AI.

- **Current auth/multi-user pivot** - `docs/features/008-multi-user.md`, `docs/decisions/adr/0009-better-auth-multi-user.md`

---

## Read this first

Every new AI session **must** start by reading `docs/SESSION_START.md`.
That file is the entrypoint to project context and tells you exactly which docs to load for the task at hand.

## Tech stack (locked)

Next.js (App Router) · TypeScript · Tailwind · shadcn/ui · Drizzle ORM · Turso (libSQL) · Dexie (IndexedDB) · Zustand · Zod · React Hook Form · Recharts · React PDF · next-pwa.

## Four rules you must never break

1. **Zod schemas in `features/*/dto.ts` and `core/domain/*.ts` are the single source of truth.** Drizzle row types, server action inputs, form types, and AI export shapes all derive from Zod. No hand-typed parallel definitions.
2. **No UI → export coupling.** Exports must derive from domain entities + analyzers only. `core/exports/**` may not import from `features/**` or `app/**`. Lint enforces this.
3. **Everything important is reconstructable from the `transactions` table.** Balances, burn rate, runway, debt-remaining — all derived. Stored aggregates (`balance_snapshots`) are caches, not authority.

4. **Multi-user data is always scoped by authenticated ownership.** Server code derives `userId` from the session only; clients never provide it. Ownership failures return not-found semantics so one user cannot discover another user's data.

## Two philosophies

- *Anti-overengineering.* No generic repositories, event buses, CQRS, DI containers, plugin systems in v1. Add abstraction only when the second use case exists. Prefer deletion over abstraction.
- *Clarity of financial understanding > accounting completeness.* This is not a ledger. It's a tool for awareness.

## Anti-AI-creep

The app generates structured intelligence artifacts. Users choose their external AI. No hidden in-app AI behavior, ever.

## If in doubt

Stop and ask. Never invent architecture on the fly — propose it, get approval, document it in `docs/decisions/adr/`, then build.

---

## Where things live

- **Project vision and principles** — `docs/PROJECT_CONTEXT.md`
- **What's done / in progress / next** — `docs/progress/CURRENT_STATE.md`
- **Architecture** — `docs/architecture/OVERVIEW.md` (start here, then drill into specific docs)
- **Conventions and anti-overengineering rules** — `docs/architecture/CONVENTIONS.md`
- **Boundary/import rules** — `docs/architecture/BOUNDARY_RULES.md`
- **Database schema** — `docs/db/SCHEMA.md`
- **AI export spec (marquee)** — `docs/exports/AI_EXPORT_SPEC.md`
- **Decisions log** — `docs/decisions/DECISIONS.md`
- **Feature specs** — `docs/features/`
- **Session workflows** — `docs/SESSION_START.md`, `docs/SESSION_END.md`, `docs/planning/SPRINT.md`

---

## Working agreement

- Use TodoWrite for any task with more than 2 steps.
- After every session, run the Session End protocol (`docs/SESSION_END.md`). Update docs **before** committing code.
- Architectural drift goes in `docs/progress/CURRENT_STATE.md` under "Known Issues". Don't silently absorb it.
