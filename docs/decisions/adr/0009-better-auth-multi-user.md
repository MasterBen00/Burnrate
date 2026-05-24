# 0009 - Better Auth for multi-user hosted service mode

**Status:** Accepted
**Date:** 2026-05-24

## Context

Burnrate is live as a single-maintainer personal finance app. The maintainer now wants to invite friends and family to use the same hosted instance. That requires authentication, per-user data isolation, and minimal admin tooling before any new finance feature should be prioritized.

The app already has Turso/libSQL, Drizzle, server actions, Dexie offline cache, and pure analytics/export pipelines. Auth must fit that architecture without coupling UI to exports or teaching pure analyzers about sessions.

## Decision

We use **Better Auth** for F008 multi-user/auth.

- Sessions are database-backed, not JWT.
- Magic link is the primary sign-in method.
- Google OAuth is the secondary sign-in method.
- The auth library's account identity table is named `auth_accounts` to avoid colliding with Burnrate's financial `accounts` table.
- User data stays in a shared database and is isolated with a required `userId` column on every user-owned table.
- Server code derives `userId` from the authenticated session only. Clients never provide trusted ownership.
- Ownership failures return not-found semantics, not forbidden semantics, so one user cannot discover another user's data.

## Consequences

Good:

- Auth is handled by a maintained library instead of custom session code.
- Database sessions support revocation, sign-out-everywhere, and admin session recovery.
- Shared Turso database keeps operations simple for a small friends/family hosted service.
- Existing analyzers and exports remain pure because callers pass already-scoped data.

Bad:

- Every query and mutation touching user data must be audited and updated.
- Migrations are high-risk because production data must be backfilled to the maintainer's founder user.
- Dexie needs per-user namespacing to prevent shared-device cache leakage.
- Auth adds new env vars, email deliverability concerns, and legal/privacy surface area.

## Alternatives considered

- Auth.js / NextAuth v5: mature and acceptable, but Better Auth is a cleaner fit for typed Drizzle/libSQL usage and current app shape.
- Clerk: lower implementation effort, but introduces hosted-auth lock-in and paid-tier pressure for a small free app.
- Lucia: rejected because the project is no longer actively maintained.
- Roll our own auth: rejected categorically; auth bugs are not a good place for cleverness.
- Per-user Turso databases: stronger isolation, but operationally too complex for this stage.
