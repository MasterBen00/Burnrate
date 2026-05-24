# Migration Strategy

Specific migration paths we will use if the future demands them. Each is documented so the work is foreseeable, not surprising.

---

## Migration 1 — Adding auth

**Status:** Active next step as F008. ADR 0009 chooses Better Auth, magic link + Google OAuth, database-backed sessions, and shared-DB per-user isolation.

**Trigger:** sharing the app with anyone else, or installing on multiple devices.

**Steps:**

1. Use Better Auth per ADR 0009. Configure auth account identity table as `auth_accounts` to avoid colliding with financial `accounts`.
2. Add `users`, `sessions`, `auth_accounts`, and `verifications`; add `userId` column to every existing user-data table in Phase 2.
3. Backfill: existing rows get the maintainer's `userId`. One-shot migration.
4. Add server-side middleware that injects `userId` into every query.
5. Write cross-user isolation tests.
6. Wire auth UI (sign in, sign out, account settings).
7. Update Dexie schema to namespace by user (one Dexie DB per `userId`).

**Effort estimate:** 2-3 sessions.

## Migration 2 — Background jobs for large exports

**Trigger:** multi-year exports exceed Vercel's 60s function timeout (~10 years of monthly = 120 months, ~3,600 transactions; PDF generation may be the constraint, not the data volume).

**Steps:**

1. Add a job runner. Pick in an ADR. Default candidate: QStash + Vercel cron.
2. Add `exports` table: `{id, userId, format, range, status, artifactUrl, createdAt}`.
3. Refactor export server action to enqueue a job instead of running inline.
4. PDF / large markdown runs in the job; writes artifact to object storage (Cloudflare R2 or Vercel Blob).
5. Status polled by the client; notification on completion.

**Effort estimate:** 1-2 sessions, plus storage provisioning.

## Migration 3 — Turso → Postgres

**Trigger:** specific feature requirement Turso can't meet (e.g., full-text search at scale, JSONB indexing, geo queries) — none anticipated.

**Steps:**

1. Pick Postgres host (Neon, Supabase). New ADR.
2. Drizzle supports both; swap the `dialect: 'sqlite'` for `dialect: 'postgresql'` in `drizzle.config.ts`.
3. Schema review: SQLite uses `text PRIMARY KEY` for UUIDs; Postgres uses `uuid` type. Migration script translates.
4. Data dump from Turso, transform, load into Postgres.
5. Cutover during a maintenance window (single user, so trivial). Multi-user requires more care.

**Effort estimate:** 1 session if no app changes; more if we adopt Postgres-specific features.

## Migration 4 — Desktop wrapper (Tauri)

**Trigger:** the maintainer wants a native shell with biometric lock, OS notifications, deeper file access.

**Steps:**

1. New Tauri project alongside the Next.js app.
2. Tauri shell embeds the deployed web app (or bundled static build).
3. Native bridges for biometric lock, file system access, OS notifications.
4. PWA service worker stays for browser users.

**Effort estimate:** 3-4 sessions, mostly Rust learning curve.

## Migration 5 — Phase 2 sync engine activation

**Trigger:** offline writes become required (when does this happen? Honestly, the maintainer wanting to log in airplane mode).

**Steps:**

1. Implement the `flush()` function per `SYNC_ENGINE.md`.
2. Refactor server actions to be idempotent: add `op-id` deduplication via a server-side `applied_ops` table or natural-key dedupe.
3. Wire the flusher trigger points (online event, post-mutation, periodic).
4. Add the outbox UI (a small panel in Settings showing pending and parked mutations).
5. Add the conflict-resolution branch (last-write-wins).

**Effort estimate:** 2 sessions.

## Anti-patterns to resist

- ❌ Migrating "just in case." Each migration earns its way in by a real trigger.
- ❌ Half-migrating. If we start Migration 3 (Turso → Postgres), we finish it in one continuous push, not over weeks.
- ❌ Skipping the ADR step. Migrations are big decisions; they deserve documentation.
