# Deployment — Vercel + Turso

## Hosts

- **App:** Vercel free tier.
- **Database:** Turso (libSQL) free tier.

## Environments

| Env | Branch | URL pattern |
|---|---|---|
| Production | `main` | `burnrate.vercel.app` (or a custom domain) |
| Preview | every PR | `burnrate-git-<branch>.vercel.app` |
| Local | n/a | `localhost:3000` |

## Required environment variables

| Key | Where set | Notes |
|---|---|---|
| `TURSO_DATABASE_URL` | Vercel + local `.env.local` | `libsql://...` URL |
| `TURSO_AUTH_TOKEN` | Vercel + local `.env.local` | long-lived |
| `BETTER_AUTH_SECRET` | Vercel + local `.env.local` | 32+ chars; session/auth signing secret |
| `BETTER_AUTH_URL` | Vercel + local `.env.local` | canonical app URL; `http://localhost:3000` locally |
| `GOOGLE_CLIENT_ID` | Vercel + local `.env.local` | Google OAuth client id |
| `GOOGLE_CLIENT_SECRET` | Vercel + local `.env.local` | Google OAuth client secret |
| `RESEND_API_KEY` | Vercel + local `.env.local` | Resend API key for magic-link email |
| `RESEND_FROM_EMAIL` | Vercel + local `.env.local` | verified sender, e.g. `Burnrate <auth@example.com>` |
| `MAINTAINER_USER_ID` | Vercel + local `.env.local` | stable founder/admin user id for F008 seed/migration |
| `NEXT_PUBLIC_APP_NAME` | Vercel | exposed to client; "Burnrate" |
| `NEXT_PUBLIC_BUILD_VERSION` | Vercel build step | sha or semver |

`.env.example` mirrors this. Update both when adding a new variable.

## First-time deploy

```bash
# 1. Provision Turso DB
turso db create burnrate
turso db tokens create burnrate

# 2. Set env vars in Vercel project settings (production scope).

# 3. Push schema
TURSO_DATABASE_URL=... TURSO_AUTH_TOKEN=... pnpm db:migrate

# 4. Connect repo to Vercel; trigger deploy.
```

## Build settings

- Framework preset: **Next.js**.
- Node version: **20.x** (current LTS).
- Build command: `pnpm build`.
- Output directory: default (`.next`).
- Install command: `pnpm install --frozen-lockfile`.

## Function constraints

- Vercel free tier: 10s function timeout, 1024 MB memory.
- Pro tier (if needed): 60s, 3008 MB.

Implications for v1:
- Export generation must complete in <10s end-to-end. The realistic-year fixture (~1000 transactions) takes ~3-4s; comfortable margin.
- Large PDF export (Phase 2) may exceed this. Move to background-job pattern then.

## Cron / scheduled jobs

Vercel Cron supports per-route scheduling. Used in Phase 2 for:

- Daily recurring-rule expansion job at 00:05 user-local time.
- Daily balance-snapshot recompute at 03:00.

Both routes live under `app/api/cron/<job>/route.ts` and verify the `Vercel-Cron-Authorization` header.

## Cold start

Vercel functions cold-start ~200-300ms. Acceptable for one-shot generation. For dashboard reads, RSC is cached aggressively; cold starts only hit on revalidation.

## Preview deploys

- Each PR gets a preview URL with **production env vars** by default. Set a "Preview" scope in Vercel env settings to point previews at a separate Turso DB (`burnrate-preview`) to avoid mixing data.

## Monitoring

- Vercel built-in analytics for traffic.
- Logs via Vercel dashboard.
- Custom timing logs from `core/instrumentation/` print to stdout; Vercel captures.
- Errors via Vercel's error tracking (no Sentry until justified).

## Rollback

```bash
# Vercel dashboard → Deployments → previous → "Promote to Production"
```

Database state does **not** roll back with the app. If a migration is part of the broken deploy, roll back code and run the inverse migration manually (see `MIGRATIONS.md`).

## Custom domain (optional)

Add via Vercel project settings → Domains. Update `NEXT_PUBLIC_APP_NAME` if branding changes.

## CI

GitHub Actions for typecheck / lint / test, separate from Vercel's build. The Vercel build runs only when the local CI is green (enforced via branch protection — Phase 2 polish).

## Local development

```bash
pnpm install
cp .env.example .env.local
# fill in Turso URL + token (or use a local libsql file for offline dev)
pnpm db:migrate
pnpm dev
```

For fully-offline dev: use `file:./dev.db` as `TURSO_DATABASE_URL` and the libsql client treats it as a local SQLite file. Drizzle and the server actions work transparently.
