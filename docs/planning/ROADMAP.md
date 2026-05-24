# Roadmap

**Current roadmap override:** F008 auth/multi-user is the next build step. Use Better Auth with magic link + Google OAuth, shared DB per-user isolation, account/legal/admin surfaces. Ignore older roadmap mentions of Lucia or Clerk.

Phases are scope buckets, not timelines. A phase ships when its acceptance criteria pass.

---

## Phase 0 — Foundation (this session)

- Docs and AI memory system populated.
- Next.js skeleton with Tailwind, shadcn, Drizzle, Dexie, Turso wired.
- Zod domain schemas defined.
- `core/` folder structure with stub files.
- Runnable `next dev`, passes typecheck/lint/build.

**Acceptance:** a new AI session can read `SESSION_START.md` and immediately start implementing Feature 001.

## Phase 1 — MVP (Track + Export, lean)

The smallest version usable daily.

- **Feature 001** — Expense entry (quick-add, list view, edit, delete).
- **Feature 002** — Accounts/wallets (CRUD, current balance derived from transactions).
- **Feature 003** — Categories (default tree, custom add/edit, hierarchical).
- **Feature 004** — Dashboard (daily burn, monthly burn, cashflow line, top categories).
- **Feature 005** — Exports (Markdown + JSON, AI-ready format, prompt generator, download).

**Out of scope for MVP:**

- PWA install + offline writes (offline reads work; offline writes deferred to Phase 2).
- Recurring expenses, subscriptions, debts, installments.
- PDF reports.
- Receipt attachments, location tracking.
- Calendar heatmaps, advanced anomaly visualizations.
- Auth.

**Acceptance:** maintainer uses it daily for 30 days; one monthly export → Claude produces useful analysis.

## Phase 2 — Offline + Recurring + PDF

- **Sync engine v1** — outbox flusher, retries, online detection, conflict handling (last-write-wins).
- **Recurring expenses** — rules engine that materializes into transactions.
- **Subscriptions** — detection + manual management.
- **Debts and installments** — entity model + paydown projection.
- **PDF reports** — React PDF, monthly snapshot.
- **PWA** — installable, offline shell, offline read fully functional.
- **CSV export.**
- **Calendar heatmap.**

## Phase 3 — Behavioral analytics + multi-device

- **Behavioral analyzers** — late-night spend, post-payday spike, merchant repeat patterns.
- **Auth** — single-user → multi-user, Lucia or Clerk.
- **Multi-device sync** — version vectors, conflict resolution UI.
- **Encrypted exports.**
- **Receipt attachments** with object storage.

## Phase 4+ — Scaling concerns

See `docs/architecture/SCALING_STRATEGY.md` and `docs/architecture/MIGRATION_STRATEGY.md`.

Possibilities, not commitments: background jobs (QStash / Inngest), worker queues for large exports, PostgreSQL migration if Turso ceases to fit, desktop wrapper (Tauri), biometric lock.

---

## Idea backlog

Speculative ideas live in `docs/future/FUTURE_IDEAS.md` to keep this roadmap clean.
