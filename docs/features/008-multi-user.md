# 008 — Multi-user (auth, data isolation, hosted service mode)

**Status:** Accepted - next build step
**Phase:** Phase 2 — pivot from personal tool to hosted service
**Owner:** Session 21 (2026-05-24, planning)
**Spec version:** 1.0

**Current implementation target:** Phase 2-5 implemented locally. Next work is production credential setup, deploy smoke, Resend inbox verification, Turso backup/restore drill, and real invitee verification.

---

## Overview

Until now Burnrate has been a single-tenant personal app: one Vercel deployment, one Turso database, one user implicit in every row. The maintainer wants to invite friends and family to use the same hosted instance. That changes the project from a tool into a service and requires three foundational pieces:

1. **Authentication** — users sign up, log in, and identify themselves to the app.
2. **Per-user data isolation** — every row in every user-data table is owned by exactly one user; queries and mutations are scoped so user A cannot see or modify user B's data.
3. **A minimal admin surface** — the maintainer can see who is using the app and recover lockouts.

This is the largest architectural change the project has taken since `F005` exports. It does **not** add new user-facing features; it makes the existing features safe to share. Treat it as foundation work whose acceptance criterion is "no behavior change for the maintainer's account, but a second user can sign up and have an entirely separate experience."

This spec also names what is **not** changing (analyzers, exports pipeline, Paper & Ink design, the AI-ready export philosophy), so reviewers can quickly assess scope.

## UX Goals

- **First-run feels welcoming, not bureaucratic.** Sign up → land on Quick Add with sane defaults (default accounts and categories seeded for the new user). No empty-app death.
- **One-tap auth.** Magic link (passwordless) primary; Google OAuth secondary. No traditional password creation, no reset flow to maintain.
- **Sessions feel persistent.** A user who logs in on their phone stays logged in for ~30 days unless they explicitly log out.
- **Account deletion is a real button**, not a "contact support" email. It actually deletes their data.
- **Data export is one click** — they get every row that's theirs as JSON before they leave.
- **The privacy posture is louder.** The Settings page already articulates the AI-ready / no-in-app-AI ethos; multi-user makes data isolation, retention, and ownership questions concrete. We need a Privacy Policy and a Terms page.
- **Admin presence is invisible to regular users.** No "logged in as admin" badge in the navbar; no role exposure.

## Scope: what changes, what does not

### Changes
- New `users` table (and any auth-library-required adjacent tables: `sessions`, `accounts` for OAuth identity links, `verifications`).
- New `userId text('user_id').notNull()` column on every user-data table (see Data Model).
- Every server query and server action acquires the current session and scopes by `userId`.
- `ensureDefaults` runs **per user on first login**, not at app boot.
- Dexie cache is **per-user namespaced** so a shared device doesn't leak.
- New routes: `/signup`, `/login`, `/auth/callback`, `/account` (the signed-in user's profile/delete), `/admin` (maintainer only).
- New legal pages: `/legal/privacy`, `/legal/terms`.
- New env vars for the chosen auth library + email sender.

### Does NOT change
- Pure analyzers (`core/analytics/metrics/**`, `core/exports/**`). They take typed input; the input now comes from a userId-scoped query.
- The export pipeline section structure, schema version (`1.0.0`), or deterministic output.
- The Paper & Ink visual system.
- The "no in-app AI; exports only" philosophy.
- The three hard rules in `CLAUDE.md` (Zod source of truth, no UI→export coupling, everything reconstructable from `transactions`).

## Data Model

### New auth tables

Created by the chosen auth library (Better Auth — see [Auth library choice](#auth-library-choice)). Approximate shape:

```sql
users
  id           text primary key       -- canonical user identifier
  email        text not null unique
  emailVerified integer (boolean) not null default false
  name         text
  image        text                   -- avatar URL from OAuth
  role         text not null default 'user'  -- 'user' | 'admin'
  createdAt    text not null
  updatedAt    text not null

sessions
  id           text primary key
  userId       text not null references users(id) on delete cascade
  expiresAt    text not null
  token        text not null unique
  ipAddress    text
  userAgent    text

accounts                              -- ⚠ naming collision with our financial accounts table
  id           text primary key       -- this is OAuth account identity, not money
  userId       text not null references users(id) on delete cascade
  providerId   text not null          -- 'google' | 'credential' (magic link)
  accountId    text not null          -- provider's user id
  password     text                   -- null for OAuth, used for magic-link flow
  createdAt    text not null
  updatedAt    text not null

verifications                         -- magic-link tokens
  id           text primary key
  identifier   text not null          -- email
  value        text not null          -- token
  expiresAt    text not null
  createdAt    text not null
```

> **Naming note.** Better Auth's `accounts` table collides with our existing `accounts` (money) table. Two equally valid solutions: (a) rename the auth library's table via its config to `auth_accounts`, or (b) rename our finance table to `money_accounts`. **Decision: rename the auth library's table** (lower-blast-radius; doesn't ripple through every query, dump, export, and domain Zod schema in the project). Configure Better Auth with `database.modelName.account = 'auth_accounts'`.

### Schema modifications to existing tables

Every table that holds user-owned data gets a `userId text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' })` column and an index on it. Specifically:

| Table | New column | Notes |
|---|---|---|
| `accounts` (finance) | `userId` | composite index `(userId, archivedAt)` |
| `categories` | `userId` | composite index `(userId, parentId)` and `(userId, nature)` |
| `transactions` | `userId` | composite index `(userId, occurredAt)`, replaces or supplements `tx_occurred_at_idx` |
| `recurring_rules` | `userId` | composite index `(userId, pausedAt)` |
| `tags` | `userId` | `unique(userId, name)` instead of global `unique(name)` |
| `debts` | `userId` | composite index `(userId, closedAt)` |
| `installments` | `userId` | composite index `(userId, completedAt)` |
| `subscriptions` | `userId` | composite index `(userId, canceledAt)` |
| `balance_snapshots` | `userId` | composite index `(userId, accountId, asOf)` |
| `transaction_tags` | _(inherited via FK)_ | no direct userId; each row's `transactionId` already implies a user, but **all writes must verify that both the transaction and the tag belong to the current user** before inserting |

`balance_snapshots` and `transaction_tags` are caches/join tables; their userId is derivable but storing it directly makes scoped queries simpler and removes a class of "forgot to join" bugs. Worth the extra integer per row.

### Migration: existing production data → first user

Production already has the maintainer's transactions. Two options:

- **Option 1 — Reassign to a founder user.** During the migration, create a single `users` row for the maintainer (`role='admin'`, email = `bensonhedge00@gmail.com`), then backfill `userId = '<maintainer-id>'` on every row of every table. **This is the chosen path.**
- **Option 2 — Wipe production.** Cleaner schema migration but throws away ~30 days of real data. Rejected.

Migration file outline (Drizzle migrations, applied in order):

1. **`add-auth-tables.sql`** — create `users`, `sessions`, `auth_accounts`, `verifications`.
2. **`seed-founder-user.sql`** — insert the maintainer's row with a known ID (read from `MAINTAINER_USER_ID` env var at migration time, generated once).
3. **`add-userid-columns.sql`** — add `user_id` nullable to each user-data table with a `FOREIGN KEY ... REFERENCES users(id)`.
4. **`backfill-userid.sql`** — `UPDATE accounts SET user_id = $MAINTAINER_USER_ID;` (and equivalent for every table).
5. **`enforce-userid-not-null.sql`** — `ALTER TABLE accounts ALTER COLUMN user_id SET NOT NULL;` (Turso/libSQL supports this; verify before relying on it).
6. **`add-userid-indexes.sql`** — composite indexes per table above.
7. **`drop-global-unique-constraints.sql`** — e.g., `tags.name` unique → scoped unique.

Migrations are deployed via the existing `drizzle-kit migrate` path. **Each migration is run inside a transaction**; the backfill step is idempotent.

### Zod schema impact

Every domain Zod schema in `core/domain/**.ts` gains a `userId: z.string().min(1)` field. This propagates to:

- Drizzle row validation (forced by the Zod schemas being the parser at every boundary).
- Server action inputs — but `userId` is **never accepted from the client**; it is derived from the session in the server action and merged into the parsed input. See [API contract](#api).
- Form types in clients — `userId` is omitted from form Zod schemas (clients should not even know their userId exists in the data shape; the server attaches it).
- Export JSON — `userId` is **stripped** from exported JSON because exports are user-scoped already and emitting it would leak internal identifiers.

The omit/pick patterns will live alongside the existing schemas:

```ts
// core/domain/transaction.ts
export const TransactionSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  // ...existing fields
});

export const TransactionExportSchema = TransactionSchema.omit({ userId: true });
export const TransactionInputSchema = TransactionSchema.omit({ userId: true, id: true, createdAt: true, updatedAt: true });
```

## API

### Server-action ownership invariant

**Every server action that reads or writes user data must follow this template:**

```ts
'use server';

export async function someAction(rawInput: SomeInput) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) throw new UnauthorizedError();
  const userId = session.user.id;

  const input = SomeInputSchema.parse(rawInput);     // input never contains userId
  const owned = await assertOwnership(userId, input.entityId); // if updating existing
  await db.insert(...).values({ ...input, userId });
}
```

`assertOwnership` is a small helper in `core/auth/ownership.ts`:

```ts
export async function assertOwnership(userId: string, transactionId: string): Promise<void> {
  const [row] = await db.select({ userId: transactions.userId }).from(transactions).where(eq(transactions.id, transactionId)).limit(1);
  if (!row || row.userId !== userId) throw new NotFoundError(); // 404 not 403 — don't leak existence
}
```

> **Important:** ownership failures return `NotFoundError`, never `ForbiddenError`. Returning 403 would tell user A that the row exists and belongs to user B; 404 conceals that.

This pattern is non-negotiable and goes in `CONVENTIONS.md` as a fourth project rule.

### Server queries

Every query in `features/*/queries.ts` accepts an explicit `userId` parameter and uses it in its `where` clause. There is **no implicit "current user"** at the query layer; the caller (server action or page) reads the session and passes the userId in. This is partly for testability (queries stay pure-ish) and partly so that admin endpoints can run the same queries with a different userId.

```ts
// before
export async function recentTransactions(limit: number) { ... }

// after
export async function recentTransactions(userId: string, limit: number) {
  return db.select().from(transactions).where(eq(transactions.userId, userId))...
}
```

### Route handlers

The chosen auth library mounts at `/api/auth/*`. No other custom route handlers are added.

### Session retrieval shorthand

A single `requireUser()` helper in `core/auth/session.ts`:

```ts
export async function requireUser(): Promise<{ id: string; email: string; role: 'user' | 'admin' }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect('/login');
  return session.user;
}
```

Pages call `requireUser()` at the top; server actions throw instead of redirecting.

## Auth library choice

**Decision: [Better Auth](https://better-auth.com).**

Considered:

- **Better Auth** ✅ — modern, type-safe, sits cleanly with Drizzle and SQLite/libSQL, supports magic link + OAuth + sessions in DB, ships its own admin plugin, ~10kb runtime, MIT.
- **Auth.js / NextAuth v5** — mature, well-documented, larger community. Adapter for Drizzle exists but session model is more bolted-on, and the v4→v5 migration churn is still settling. Acceptable second choice.
- **Lucia Auth** — abandoned by maintainer. Out.
- **Clerk** — hosted, frictionless, but adds a third-party SaaS dependency and pricing ($25/mo at 10k MAU). For a free-personal-friend-tier app this is overkill and creates external lock-in. Out.
- **Roll our own** — categorically out. Auth is a category of bug you want a library for.

### Sessions

Database-backed sessions (Better Auth default), not JWT. Rationale:

- We have a real DB anyway; the marginal cost of a session table is zero.
- Revocation is trivial — delete the row.
- Token rotation is library-handled.
- JWTs are stateless, which sounds nice until "this user reported a stolen device and we need to log them out now."

Session length: 30 days, sliding (renews on activity).

### Methods

- **Magic link (email)** — primary. Resend or AWS SES as the sending provider (Resend has a generous free tier; recommend it).
- **Google OAuth** — secondary. Lower friction for friends already signed into Google.
- **Email + password** — explicitly **not** offered. Avoids the entire password-storage + reset-flow surface.

### Email sender

Resend free tier (3000/month, 100/day). Sufficient for foreseeable scale. Failure mode if magic-link email fails to send: surface a clear retry, log to Vercel.

## UX Flow

### First-time signup
1. User visits `/`. They're not signed in → middleware redirects to `/login`.
2. `/login` shows two options: "Continue with Google" and "Email me a magic link".
3. Magic link path: user types email → server creates a `verifications` row → email sent → user clicks link → callback verifies token → session created → user lands on `/`.
4. `/` is now the signed-in Quick Add. `ensureDefaults(userId)` runs server-side on this first request and seeds the user's default accounts (Cash, City Bank) and category tree.
5. The user's first transaction creates a row scoped to their `userId`.

### Returning user
1. Visit `/`. Session cookie present and valid → straight to Quick Add.
2. Session expired → redirect to `/login`.

### Account deletion
1. User goes to `/account` → clicks "Delete my account" → confirmation modal.
2. Server action: verifies session, exports their data as JSON (downloads to their browser), then `delete from users where id = ? cascade` — every owning table cascades, every row touching their data is gone.
3. Session destroyed, user redirected to `/`.

### Data export (pre-delete or anytime)
1. `/account` has a "Download all my data" button → server action returns `{accounts, categories, transactions, recurring_rules, ...}` JSON file. Reuses the existing exports pipeline scoped to the user.

### Admin
1. Maintainer navigates to `/admin`. Middleware checks `session.user.role === 'admin'` else 404.
2. `/admin` shows: total user count, signups in last 7d, users with last-activity > 30d, per-user-counts of transactions / accounts.
3. Per-user actions: **revoke session** (for the locked-out friend), **promote/demote role**. Notably **no "view their data" button** — even the maintainer is not entitled to see other users' financial data. (See [Privacy posture](#privacy-posture).)

## Edge Cases

- **A user signs up twice with two different methods using the same email.** Better Auth links them by email. Document this in the FAQ.
- **Session expires mid-form-submit.** The server action throws `UnauthorizedError`; the client surfaces "Please sign in again — your draft was preserved" with the form values restored from local state.
- **Magic link clicked from a different device than where it was requested.** Better Auth allows or denies this based on config; **set to allow** for our case (people open email on their phone, app on laptop).
- **OAuth user revokes Google access externally.** Next login attempt fails gracefully with "Reconnect Google or use magic link."
- **The maintainer's account is somehow deleted.** Soft-protect: the seed script also creates the maintainer's user with a hardcoded `role='admin'` and the migration enforces `role` is preserved on update unless changed by another admin (zero other admins exist). Belt-and-suspenders: a database-level CHECK on `users` would be `count(role='admin') >= 1`, but SQLite/libSQL doesn't support cross-row CHECK constraints; enforce in the demote action instead.
- **Multiple sessions for the same user.** Allowed and normal (phone + laptop). Logging out logs out only the current session.
- **Stolen device.** `/account` has a "Sign out everywhere" button that deletes every session row for the user.
- **A user has 0 transactions but tries to generate an export.** Existing analyzer empty-state behavior already handles this; no new path needed.

## Empty States

- New signup → first visit to `/` shows the existing first-run welcome card (Session 19) — already shipped, no change needed.
- New signup → `/dashboard` shows existing zero-data states (cashflow says "Not enough data", projection says flat line at starting-balance 0).

## Performance

- **Indexing.** Every user-data table needs `(userId, ...)` composite indexes. Existing indexes (e.g., `tx_occurred_at_idx`) should be either dropped in favor of composite versions or kept if also useful — most existing analyses now run as `(userId, occurredAt)` which subsumes the old `(occurredAt)` index for our usage.
- **Query cost.** `userId` filter is selective in a multi-tenant DB. With composite indexes the cost is comparable to single-user; without them the cost is O(table size) per request. **No migration ships without the composite indexes.**
- **Session lookup.** Every server action / page begins with a session lookup. Better Auth caches this within a request and uses an indexed `sessions.token` lookup, so cost is ~1 indexed read per request. Acceptable.
- **Connection pool.** Turso libSQL handles this; nothing to do.
- **Cold start on Vercel.** Adding auth adds ~30-60kb to the first server request bundle. The `/login` page itself must be lightweight (no Recharts, no Dexie).

## Mobile Behavior

- `/login` is a centered card, one-handed-friendly, with large tap targets for the two auth method buttons.
- Magic-link emails open in the device's default browser. After auth completes the session cookie is set; same-device flow works seamlessly. Cross-device flow (request on laptop, click on phone) shows a "you're logged in elsewhere now" confirmation.
- Account-deletion confirmation is a full-sheet modal on mobile to make accidental tap harder.

## Analytics Implications

- **Pure analyzers do not change.** They take typed input; the input now comes from a userId-scoped query.
- **One subtle thing:** `liquidAssets({accounts, transactions})` is used both in the dashboard (runway) and projection (`loadProjection`). The caller filters by userId before passing arrays in. The analyzer itself does not need to know about userId.
- **Cross-user comparisons are explicitly out of scope.** The maintainer cannot run "what's everyone's average burn rate?" — privacy posture forbids it.

## Export Implications

- Every export is scoped to the calling user. `generateExport` reads `userId` from the session, queries scoped, hands the pure exporter typed user-scoped data.
- `TransactionExportSchema` omits `userId` — the JSON the user downloads contains only their own data, but the `userId` field is stripped to avoid leaking internal identifiers.
- The `sourceHash` includes `userId` implicitly (because the underlying data is scoped), but the hash itself stays an FNV-1a of (range + transactions). No format change needed.
- **Schema version stays `1.0.0`.** No public field changes.

## Privacy posture

This section deserves its own callout because financial data of other people is a different kind of liability from your own.

- **The maintainer cannot read other users' financial data.** No admin "view as user" feature. No "export everyone's data" function. The maintainer is the operator, not a god-user. This is a deliberate design constraint.
- **Server logs.** Vercel access logs contain URLs and IPs. They do not contain bodies. Server actions log only via `console.error` with sanitized messages — never amounts, account names, or notes. The existing analytics path does not log user data; double-check after the change.
- **Database backups.** Turso provides point-in-time recovery. The maintainer has access to those backups (necessary for ops). Document this in the privacy policy.
- **Data export rights.** `/account` "Download all my data" is GDPR-aligned out of the box.
- **Data deletion rights.** `/account` "Delete my account" cascades and is irreversible. Document the 30-day backup retention so users know their data may persist in backups for that long.
- **Third-party data sharing.** None. Burnrate sends finance data nowhere. This is unchanged from the existing posture; the Settings card text gets a small tweak to reflect "your data is private to your account."
- **Cookies.** One session cookie. Document it. Not analytics-tracking; no third-party cookies.

### Privacy policy page (`/legal/privacy`)
Static MDX or hardcoded Markdown component. Boilerplate but specific:

- What we collect (email; whatever you log; OAuth profile name+image if used).
- What we don't collect (no payment data, no third-party trackers, no analytics).
- Where it's stored (Turso DB, region X).
- How long we keep it (until you delete it, plus up to 30 days in backups).
- Your rights: export, delete, correct.
- Contact email for requests.

### Terms (`/legal/terms`)
Light-touch: "this is a personal-use tool offered free of charge. We don't guarantee uptime. You're responsible for your own data accuracy. We may shut it down with reasonable notice."

Both pages get a "Last updated: YYYY-MM-DD" line and a tiny version stamp so updates are auditable.

## Acceptance Criteria

1. New `users` table exists. The maintainer's existing data is owned by exactly one user row.
2. A second user can sign up via magic link, and their data does not appear in the maintainer's queries (verified by integration test).
3. Every server action that reads or writes user data resolves `userId` from the session, never from the client.
4. Every query in `features/*/queries.ts` accepts an explicit `userId` parameter.
5. `/login`, `/signup` (redirects to `/login`), `/account`, `/admin` routes exist and behave per UX Flow.
6. `/legal/privacy` and `/legal/terms` exist and are linked from the footer (new — there is no footer today; add a minimal one).
7. Account deletion truly deletes — verified by inserting test data, deleting, querying back. Zero rows for that userId remain in any table.
8. "Download all my data" returns a JSON file containing every table's rows scoped to the user.
9. Admin sees user count and last-activity. Admin cannot view another user's transactions.
10. Magic-link email actually arrives (smoke test with a real inbox).
11. `npx tsc --noEmit` clean. Vitest suite green. `next build` clean. Production deploy succeeds.
12. The maintainer's account, after migration, can still log in via OAuth or magic link with no data loss.

## Out of Scope

- **Roles beyond admin/user.** No editors, no read-only viewers, no household/family sharing. (A future spec may add a "household" concept where multiple user accounts share a single data scope — that's its own spec.)
- **Per-user customization of which currencies are available** (still BDT/USD/EUR/GBP).
- **Stripe / billing.** App stays free.
- **Push notifications, real-time sync between devices** — Dexie + outbox handles single-device offline-write replay. Multi-device real-time is a separate feature.
- **Multi-tenant analytics or anonymized aggregates** ("most users spend X on dining"). Privacy posture forbids it.
- **Federated login beyond Google** (Apple, GitHub, etc.). Adding more providers post-launch is trivial; not a launch blocker.
- **Two-factor auth.** Magic link is already passwordless; adding a second factor on top of a single-factor email magic link is unusual. Reconsider if the maintainer wants stronger guarantees later.

## Implementation Phases

This is large enough to warrant phased delivery. Each phase ends with a working app.

### Phase 1 — Foundations (1 session)
- Install Better Auth, configure with Drizzle + libSQL adapter and Resend email.
- Schema migration: add `users`, `sessions`, `auth_accounts`, `verifications`. Seed maintainer user.
- `/login` page + `/api/auth/*` route handler.
- `requireUser()` helper.
- Middleware: redirect unauthenticated `/`, `/dashboard`, `/transactions`, etc. to `/login`.
- At end of phase: maintainer can log in via magic link to a Burnrate that **still treats them as the sole user** (no userId on rows yet, but they're forced to authenticate).

### Phase 2 — Data isolation (2 sessions)
- Schema migration: add `userId` columns + backfill maintainer's data + composite indexes.
- Update every Drizzle row Zod schema in `core/domain/**.ts` to include `userId`.
- Update every query in `features/*/queries.ts` to accept and use `userId`.
- Update every server action in `features/*/actions.ts` to resolve `userId` from session and pass it to queries.
- `assertOwnership` helper for update/delete paths.
- Update `core/db/seed.ts` → `ensureDefaults(userId)` runs on first session per user.
- Update `core/dexie/sync.ts` to namespace by userId (e.g., `dbName = 'burnrate-{userId}'`).
- Integration test: create two users, verify cross-tenant isolation.
- At end of phase: a second user can be created (manually via DB or admin tool — UI for signup comes in Phase 3) and has fully isolated data.

### Phase 3 — Public-facing surfaces (1 session)
- `/signup` flow (effectively the same as `/login` for magic link).
- Footer with privacy + terms links.
- `/legal/privacy` and `/legal/terms` MDX pages.
- `/account` page: profile (email, name), "Download all my data", "Sign out everywhere", "Delete my account."
- Settings "Data & privacy" card text updated to reflect multi-user reality.
- At end of phase: ready to invite real users.

### Phase 4 — Admin (1 session)
- `/admin` route, role-gated.
- User list with: email, signup date, last-activity, row counts.
- Per-user actions: revoke sessions, promote/demote role.
- At end of phase: maintainer has the bare-minimum operator tooling.

### Phase 5 — Hardening before public invite (1 session)
- Real Resend sender configured with verified domain.
- Rate-limit magic-link requests per email per hour (Better Auth has this built-in; configure it).
- Vercel logs reviewed for any user-data leakage.
- Backup/restore drill: snapshot Turso, restore to a staging DB, verify integrity.
- Smoke test: maintainer + one trusted invitee both sign up, generate weekly digests independently, verify isolation.

**Total estimate: 5-7 sessions** depending on how clean each migration runs. The data-isolation phase is the riskiest; budget for one extra session there.

## Implementation Task Breakdown

Use these chunks as the unit of work. The maintainer will ask for them one at a time. Do not skip ahead unless the requested task explicitly depends on combining two chunks.

### Phase 1 - Auth foundation

- [x] **F008-01 - Dependency and env scaffold**
  - Add Better Auth and Resend dependencies.
  - Add documented env vars: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `MAINTAINER_USER_ID`.
  - Update `.env.example` or equivalent env documentation without committing secret values.
  - Acceptance: app still typechecks after install; missing envs fail clearly in server-only code.

- [x] **F008-02 - Auth database schema**
  - Add Drizzle schema for `users`, `sessions`, `auth_accounts`, and `verifications`.
  - Avoid the Better Auth `accounts` naming collision by using `auth_accounts`.
  - Generate and review the migration.
  - Acceptance: migration creates only auth tables and indexes; existing finance tables remain unchanged.

- [x] **F008-03 - Founder/admin seed path**
  - Add a deterministic founder user creation path using `MAINTAINER_USER_ID`.
  - Set maintainer role to `admin`.
  - Keep the seed idempotent.
  - Acceptance: running seed/migration twice does not duplicate the founder user.

- [x] **F008-04 - Better Auth server/client wiring**
  - Add `src/core/auth/server.ts` and `src/core/auth/client.ts`.
  - Configure database-backed sessions, magic link, Google OAuth, and Resend email sending.
  - Add the `/api/auth/[...all]` route handler.
  - Acceptance: auth route builds and exposes Better Auth handlers without importing client-only modules.

- [x] **F008-05 - Session helpers**
  - Add `requireUser()` for pages and a server-action helper that throws `UnauthorizedError`.
  - Return only `{ id, email, role }` to app code.
  - Acceptance: helper is server-only, typed, and does not create feature imports.

- [x] **F008-06 - Login and signup surfaces**
  - Add `/login` with magic-link and Google sign-in options.
  - Add `/signup` as a redirect or thin alias to `/login`.
  - Match the Paper & Ink visual system with a small, mobile-friendly auth surface.
  - Acceptance: unauthenticated users can request a magic link or choose Google; no password UI exists.

- [x] **F008-07 - Route gating middleware**
  - Add middleware to redirect protected app routes to `/login`.
  - Keep auth routes, legal routes, static assets, and health checks public.
  - Acceptance: protected pages require a session; `/login`, `/api/auth/*`, and `/api/health` do not loop.

- [x] **F008-08 - App shell session awareness**
  - Read the session in the app shell/navigation where needed.
  - Add sign-out affordance without exposing admin role in regular navigation.
  - Preserve current single-user data behavior after login; do not add `userId` to finance rows yet.
  - Acceptance: maintainer can log in and use the existing app as before.

- [x] **F008-09 - Phase 1 verification**
  - Run typecheck, lint, build, and focused auth smoke tests.
  - Smoke protected route redirect and successful logged-in navigation.
  - Update docs/session log with what landed and any env setup notes.
  - Acceptance: Phase 1 is deployable even though full data isolation is not implemented yet.

### Phase 2 - Data isolation

- [x] **F008-10 - Add userId columns and backfill plan**
  - Add nullable `user_id` columns to user-data tables.
  - Backfill all existing rows to the founder user.
  - Add/review migration safety notes for Turso/libSQL.
  - Acceptance: existing production data maps to exactly one founder user.

- [x] **F008-11 - Enforce ownership indexes and constraints**
  - Make `user_id` required after backfill.
  - Add composite `user_id` indexes listed in the Data Model section.
  - Adjust scoped unique constraints such as tags.
  - Acceptance: no user-data table can contain an unowned row.

- [x] **F008-12 - Domain Zod ownership fields**
  - Add `userId` to domain schemas in `core/domain/**`.
  - Derive input/export schemas by omitting `userId` where client/export shapes should not expose it.
  - Acceptance: no hand-written parallel types are introduced.

- [x] **F008-13 - Query scoping**
  - Update every `features/*/queries.ts` user-data query to accept explicit `userId`.
  - Add `userId` predicates to reads and aggregates.
  - Acceptance: code search finds no user-data query without an ownership predicate.

- [x] **F008-14 - Action scoping and ownership checks**
  - Update every user-data server action to resolve session-derived `userId`.
  - Add `assertOwnership` helpers for update/delete paths.
  - Return not-found semantics for cross-user ownership failures.
  - Acceptance: clients never submit trusted `userId`; mutation tests cover cross-user denial.

- [x] **F008-15 - Per-user defaults**
  - Change `ensureDefaults()` to `ensureDefaults(userId)`.
  - Run defaults on first authenticated app entry for each user.
  - Acceptance: a new user gets default accounts/categories without seeing founder data.

- [x] **F008-16 - Dexie per-user namespace**
  - Namespace Dexie databases/cache by `userId`.
  - Ensure logout/sign-in as another user cannot reveal previous cached rows.
  - Acceptance: shared-device user switch does not leak cached finance data.

- [x] **F008-17 - Isolation tests**
  - Add integration tests with two users and overlapping finance rows.
  - Verify reads, updates, deletes, exports, and dashboard queries are isolated.
  - Acceptance: cross-user data isolation is proven in tests.

### Phase 3 - Account, legal, and public surfaces

- [x] **F008-18 - Account page shell**
  - Add `/account` with profile summary, active sessions summary, and sign-out actions.
  - Acceptance: signed-in users can manage their own session.

- [x] **F008-19 - Download all my data**
  - Add account-level JSON export containing every row owned by the current user.
  - Keep internal `userId` out of user-facing export payloads unless needed for integrity metadata.
  - Acceptance: export contains only the current user's data.

- [x] **F008-20 - Delete account cascade**
  - Add confirmation UI and server action to delete the current user and all owned rows.
  - Destroy sessions after deletion.
  - Acceptance: zero rows remain for that user across all user-data tables.

- [x] **F008-21 - Legal pages and footer**
  - Add `/legal/privacy`, `/legal/terms`, and a minimal footer with links.
  - Include data retention, backups, cookies, no in-app AI, and deletion/export rights.
  - Acceptance: pages are public and dated.

- [x] **F008-22 - Settings privacy copy**
  - Update the Settings "Data & privacy" card for multi-user reality.
  - Acceptance: copy states that data is private to the user's account and exports remain user-controlled.

### Phase 4 - Admin

- [x] **F008-23 - Admin route gate**
  - Add `/admin` with role-gated access.
  - Return 404/not-found for non-admin users.
  - Acceptance: regular users cannot discover admin contents.

- [x] **F008-24 - Admin metrics and user list**
  - Show total users, signups, last activity, and per-user row counts.
  - Do not add a way to view another user's financial data.
  - Acceptance: admin visibility is operational metadata only.

- [x] **F008-25 - Admin session and role actions**
  - Add revoke sessions and promote/demote role actions.
  - Prevent demoting/deleting the last admin.
  - Acceptance: admin recovery works without violating privacy posture.

### Phase 5 - Hardening

- [x] **F008-26 - Email deliverability and rate limits**
  - Verify Resend sender/domain.
  - Configure magic-link request rate limits.
  - Acceptance: real inbox magic-link smoke test passes.

- [x] **F008-27 - Log and privacy audit**
  - Review server/client logs for email, amount, note, and account-name leakage.
  - Acceptance: logs contain no financial payloads.

- [x] **F008-28 - Backup/restore drill**
  - Snapshot Turso, restore to staging, and verify founder + second-user data integrity.
  - Acceptance: restore process is documented and tested.

- [x] **F008-29 - Invitee smoke test**
  - Maintainer and one trusted invitee sign up.
  - Each logs transactions and generates exports independently.
  - Acceptance: both users confirm isolated data and successful weekly digest generation.

## Risks

- **Bug class: forgotten userId filter.** Single query missing `where userId = ?` leaks one user's data to another. Mitigation: a code-search lint rule that flags any query against a user-data table missing a `userId` clause; manual review of every `features/*/queries.ts` after Phase 2.
- **Bug class: ownership check skipped on mutation.** User B issues "delete transaction X" where X belongs to user A. Mitigation: `assertOwnership` is part of every update/delete server action; review every action after Phase 2.
- **Migration failure on production.** `not null` constraint enforcement might fail on Turso/libSQL. Test the full migration sequence on a snapshot before running on prod.
- **Resend domain verification delay.** DNS records take time to propagate; do this before Phase 5.
- **Public-launch support load.** Even one user can take significant time. Set expectations with friends/family: "this is a hobby project, expect bugs, your data is your responsibility to back up via export."

## Decisions ratified (2026-05-24)

- **Auth methods at launch:** magic link **+** Google OAuth. Both shipped from Phase 1.
- **Admin URL:** `/admin` (role-gated). Bot probing is accepted; security comes from the role check.

## Open Questions

- **OAuth providers besides Google?** Defer until after public launch unless someone specifically asks (Apple, GitHub trivial to add post-launch).
- **Per-user database vs. shared DB with userId scoping?** Spec assumes shared DB. Per-user databases (Turso supports programmatic DB creation) would be the strongest isolation but operationally complex. Revisit only if a data-isolation incident or scale forces it.
- **Household / shared budget for couples?** A real ask from a real family member could justify a follow-up spec. Out of scope for this one.
- **MFA for the maintainer's admin account specifically?** Worth considering at Phase 4 — the maintainer's account has elevated impact even though it can't read other users' data.

---

## Appendix A — Files that will be touched

This is not exhaustive; it's the surface area for planning purposes.

### New files
- `src/core/auth/client.ts`, `src/core/auth/server.ts`, `src/core/auth/session.ts`, `src/core/auth/ownership.ts`
- `src/app/login/page.tsx`, `src/app/account/page.tsx`, `src/app/admin/page.tsx`
- `src/app/legal/privacy/page.tsx`, `src/app/legal/terms/page.tsx`
- `src/app/api/auth/[...all]/route.ts` (Better Auth catch-all)
- `src/middleware.ts` (route gating)
- `drizzle/0010-auth-tables.sql` … `0016-userid-indexes.sql` (seven migrations)
- `src/features/account/components/...` (delete account, download data)
- `src/features/admin/queries.ts`, `src/features/admin/components/...`
- `docs/decisions/adr/0009-better-auth-multi-user.md`

### Modified files
- `src/core/db/schema.ts` — every user-data table
- `src/core/db/seed.ts` — `ensureDefaults` takes userId
- `src/core/dexie/sync.ts` — per-user namespace
- `src/core/domain/{account,category,transaction,recurringRule,tag,debt,installment,subscription}.ts` — add userId to Zod schemas
- `src/features/{accounts,categories,expenses,recurring,dashboard,exports}/queries.ts` — every query takes userId
- `src/features/{accounts,categories,expenses,recurring,exports}/actions.ts` — every server action resolves session
- `src/app/_components/NavBar.tsx` — add user menu (avatar + sign out)
- `src/app/layout.tsx` — auth provider, footer
- `src/app/settings/page.tsx` — privacy card text update
- `src/app/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/transactions/page.tsx`, etc. — `requireUser()` at top
- `src/features/exports/actions.ts` — `generateExport` reads session
- `package.json` — `better-auth`, `@better-auth/drizzle`, `resend` deps
- `next.config.ts` — env validation
- `docs/db/SCHEMA.md` — document new tables + userId columns
- `docs/architecture/BOUNDARY_RULES.md` — add the "no userId from client" rule
- `docs/architecture/CONVENTIONS.md` — add the ownership-check rule as a fourth project rule
- `CLAUDE.md` — update the "three rules" to four if approved, or document the multi-user invariants in a new section

### Env vars added
- `BETTER_AUTH_SECRET` — session signing
- `BETTER_AUTH_URL` — canonical app URL
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `RESEND_API_KEY`, `RESEND_FROM_EMAIL`
- `MAINTAINER_USER_ID` (used by migration once; rotate out afterward)

---

## Appendix B — What's deliberately not in this spec

- **Code snippets for the Better Auth config** — that belongs in the implementation PR, not the spec.
- **Exact SQL for every migration** — outlined above; the actual SQL is generated by `drizzle-kit` and reviewed at PR time.
- **Email templates** — the magic-link email content matters but is one paragraph and can be designed during implementation.
- **Visual design of `/login`, `/account`, `/admin`** — Paper & Ink primitives already exist; designer-eye is needed at implementation time, not spec time.
