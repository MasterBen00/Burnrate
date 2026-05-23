# Free Deployment Guide: Burnrate on Vercel + Turso

**Audience:** You know little about deployment and want a step-by-step guide for this exact app.

**Goal:** Deploy Burnrate for free using:

- **Vercel** for hosting the Next.js app.
- **Turso** for the production libSQL database.
- **Drizzle Kit** for database migrations.
- **GitHub** as the deployment source.

This guide assumes you are deploying your own personal single-user Burnrate instance.

---

## 0. What You Are Deploying

Burnrate has two main production pieces:

```txt
Browser
  -> Vercel-hosted Next.js app
      -> server actions / server components
          -> Turso production database
```

Locally, you may use:

```txt
TURSO_DATABASE_URL=file:./dev.db
```

In production, you will use a real Turso URL:

```txt
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
```

Important:

`dev.db` is local only. Vercel cannot use your local `dev.db` file as a production database.

---

## 1. Accounts You Need

Create these accounts first:

1. GitHub
2. Vercel
3. Turso

Recommended:

- Use the same GitHub account for your code and Vercel import.
- Use a password manager for all tokens.

Official docs:

- Vercel Next.js docs: <https://vercel.com/docs/frameworks/nextjs>
- Vercel environment variables: <https://vercel.com/docs/projects/environment-variables>
- Turso quickstart: <https://docs.turso.tech/quickstart>
- Turso Next.js guide: <https://docs.turso.tech/sdk/ts/guides/nextjs>
- Turso Drizzle guide: <https://docs.turso.tech/sdk/ts/orm/drizzle>

---

## 2. Deployment Overview

You will do this:

```txt
1. Verify local app builds.
2. Commit code to Git.
3. Push to GitHub.
4. Create Turso production database.
5. Create Turso database token.
6. Put Turso env vars in Vercel.
7. Run Drizzle migration against Turso.
8. Import GitHub repo into Vercel.
9. Deploy.
10. Smoke test.
```

Do not skip the smoke test.

---

## 3. Local Preflight Checklist

Run these from the project root:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Expected:

- TypeScript passes.
- Lint passes.
- Tests pass.
- Production build passes.

If any fail, fix before deploying.

For this app, a good current expected test result is:

```txt
55 tests passing
```

Build should show routes like:

```txt
/dashboard
/accounts
/categories
/exports
/settings
/transactions
```

---

## 4. Check Environment Files

Open:

```txt
.env.example
```

It currently expects:

```txt
TURSO_DATABASE_URL=
TURSO_AUTH_TOKEN=
NEXT_PUBLIC_APP_NAME=Burnrate
NEXT_PUBLIC_BUILD_VERSION=dev
```

Meaning:

| Variable | Secret? | Used by | Meaning |
|---|---:|---|---|
| `TURSO_DATABASE_URL` | no-ish, but keep private | server | Turso/libSQL database URL |
| `TURSO_AUTH_TOKEN` | yes | server | token that allows DB access |
| `NEXT_PUBLIC_APP_NAME` | no | browser/server | public app name |
| `NEXT_PUBLIC_BUILD_VERSION` | no | browser/server | public build label |

Important:

Only variables beginning with `NEXT_PUBLIC_` are safe to expose to the browser.

Never create:

```txt
NEXT_PUBLIC_TURSO_AUTH_TOKEN
```

That would leak your database token to users.

---

## 5. GitHub Preparation

### 5.1 Check Git Status

```bash
git status
```

You want to know exactly what will be committed.

This repo may have many uncommitted changes from the build sessions. Review before committing:

```bash
git diff --stat
```

### 5.2 Commit Your Work

Example:

```bash
git add .
git commit -m "feat: prepare burnrate for deploy"
```

If you do not want to commit everything, stage carefully:

```bash
git add src docs package.json pnpm-lock.yaml next.config.ts
git status
git commit -m "feat: prepare burnrate for deploy"
```

### 5.3 Push To GitHub

If the branch already exists:

```bash
git push
```

If new branch:

```bash
git push -u origin feat/pre-deploy-complete
```

### 5.4 Merge To Main Branch

Your existing docs mention `master`; some repos use `main`.

Check current branches:

```bash
git branch
```

If your production branch is `master`, merge there.

Example:

```bash
git checkout master
git pull
git merge feat/pre-deploy-complete
git push
```

If your production branch is `main`, use `main` instead.

---

## 6. Install Turso CLI

You need the Turso CLI to create the database and token.

Official Turso docs list installation options here:

<https://docs.turso.tech/quickstart>

### Windows PowerShell

Turso currently documents a PowerShell install path for Turso Database tooling, and the Cloud CLI docs commonly use platform-specific installs.

Use the official Turso docs for the latest Windows command. If available for your CLI version, it may look like:

```powershell
irm https://github.com/tursodatabase/turso/releases/latest/download/turso_cli-installer.ps1 | iex
```

After install, close and reopen your terminal, then check:

```bash
turso --version
```

If `turso` is not recognized:

- restart terminal
- check PATH
- use WSL if needed
- download the executable manually from Turso releases if the installer fails

---

## 7. Login To Turso

Run:

```bash
turso auth signup
```

or if you already have an account:

```bash
turso auth login
```

This opens a browser login/signup flow.

Verify:

```bash
turso org list
```

If you see your account/org, authentication works.

---

## 8. Create Production Turso Database

Choose a database name.

Recommended:

```txt
burnrate-prod
```

Create it:

```bash
turso db create burnrate-prod
```

Show details:

```bash
turso db show burnrate-prod
```

Get the database URL:

```bash
turso db show --url burnrate-prod
```

It should look like:

```txt
libsql://burnrate-prod-yourname.turso.io
```

Save this as:

```txt
TURSO_DATABASE_URL
```

---

## 9. Create Turso Auth Token

Create a token:

```bash
turso db tokens create burnrate-prod
```

It prints a long token.

Save this as:

```txt
TURSO_AUTH_TOKEN
```

Important:

- Treat it like a password.
- Do not commit it.
- Do not paste it into public chat.
- Do not prefix it with `NEXT_PUBLIC_`.

Optional token expiration:

Turso supports token expiration flags. For a personal app, a long-lived token is simpler, but if you use an expiring token, remember you must rotate it in Vercel before it expires.

---

## 10. Test Turso Credentials Locally

Temporarily update `.env.local`:

```txt
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
NEXT_PUBLIC_APP_NAME=Burnrate
NEXT_PUBLIC_BUILD_VERSION=local-prod-test
```

Then run:

```bash
npm run db:migrate
```

This applies Drizzle migrations to the Turso production database.

If migration succeeds, your app schema exists in Turso.

If migration fails:

1. Check `TURSO_DATABASE_URL`.
2. Check `TURSO_AUTH_TOKEN`.
3. Make sure token belongs to the same DB.
4. Make sure `.env.local` was saved.
5. Check `drizzle.config.ts`.

Burnrate's `drizzle.config.ts` loads:

```txt
.env.local
.env
```

So `.env.local` should work.

---

## 11. Optional: Inspect Production Database

Open Turso shell:

```bash
turso db shell burnrate-prod
```

List tables:

```sql
.tables
```

You should see Burnrate tables such as:

```txt
accounts
categories
transactions
...
```

Exit:

```sql
.quit
```

You can also use Drizzle Studio:

```bash
npm run db:studio
```

Use this carefully against production.

---

## 12. Vercel: Import The GitHub Repo

Go to:

<https://vercel.com/new>

Steps:

1. Sign in with GitHub.
2. Click **Add New Project**.
3. Import your Burnrate GitHub repository.
4. Vercel should detect **Next.js** automatically.

Expected build settings:

| Setting | Value |
|---|---|
| Framework Preset | Next.js |
| Build Command | `npm run build` or auto-detected |
| Output Directory | default |
| Install Command | auto-detected |
| Root Directory | project root |

This repo has both `package-lock.json` and `pnpm-lock.yaml` history in the working tree. Vercel chooses package manager based on lockfiles.

Recommendation:

- Use one package manager consistently.
- Since this repo has a tracked `pnpm-lock.yaml`, prefer pnpm if you keep it.
- If Vercel asks, set install/build commands explicitly:

```txt
Install Command: pnpm install --frozen-lockfile
Build Command: pnpm build
```

But `package.json` scripts also work with npm:

```txt
Build Command: npm run build
```

Choose the package manager matching the lockfile you commit.

---

## 13. Add Environment Variables In Vercel

In the Vercel project import screen or later in:

```txt
Project -> Settings -> Environment Variables
```

Add:

```txt
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
NEXT_PUBLIC_APP_NAME=Burnrate
NEXT_PUBLIC_BUILD_VERSION=production
```

Set environment scopes:

- Production: yes
- Preview: optional
- Development: optional

For first deploy, set at least Production.

Recommended:

For personal app, you may use the same DB for Production only. For Preview deployments, either:

- do not set preview env vars, or
- create `burnrate-preview` Turso DB to avoid mixing test data with production.

Important:

Changing Vercel env vars requires a redeploy before the app sees them.

---

## 14. Deploy

After import and env vars, click **Deploy**.

Vercel will:

```txt
clone repo
install dependencies
run build
deploy app
give you a URL
```

Watch the build logs.

Expected:

```txt
next build
Compiled successfully
```

If build fails, read the first real error, not just the final summary.

---

## 15. Production URL

Vercel gives URLs like:

```txt
https://burnrate-yourname.vercel.app
```

Open it.

If you see the app, deployment worked.

---

## 16. First Production Smoke Test

Test routes:

```txt
/
/transactions
/dashboard
/accounts
/categories
/exports
/settings
/api/health
```

Expected:

- Pages load without runtime errors.
- `/api/health` returns JSON.
- No missing env var errors.
- No DB connection errors.

---

## 17. Data Smoke Test

### 17.1 Check Defaults Seed

Open:

```txt
/accounts
/categories
```

The app should seed default accounts/categories when first loaded.

### 17.2 Create Transaction

Go to:

```txt
/
```

Add a small expense:

```txt
Amount: 10
Kind: expense
Account: any
Category: any
Date: today
```

Expected:

- It saves.
- It appears in recent transactions.
- It appears in `/transactions`.

### 17.3 Refresh Browser

Refresh the page.

Expected:

- Transaction still exists.
- No runtime error.

### 17.4 Check Accounts

Go to:

```txt
/accounts
```

Expected:

- Account balance reflects the transaction.

### 17.5 Check Dashboard

Go to:

```txt
/dashboard
```

Expected:

- Metrics load.
- Charts load.
- No client console errors.

### 17.6 Check Export

Go to:

```txt
/exports
```

Generate:

- Markdown
- JSON
- CSV
- PDF Summary

Expected:

- Markdown preview appears.
- JSON preview appears.
- CSV downloads.
- PDF downloads.

---

## 18. Verify Data In Turso

From local terminal:

```bash
turso db shell burnrate-prod
```

Run:

```sql
SELECT COUNT(*) FROM transactions;
SELECT COUNT(*) FROM accounts;
SELECT COUNT(*) FROM categories;
```

You should see non-zero accounts/categories and your transaction count.

Exit:

```sql
.quit
```

---

## 19. Common Deployment Problems

### Problem: Build Fails On Vercel

Check:

- Did you commit all files?
- Does `npm run build` pass locally?
- Is the package manager lockfile consistent?
- Is Node version supported?
- Are env vars needed at build time set?

Fix locally first:

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

### Problem: Missing `TURSO_DATABASE_URL`

Symptom:

```txt
TURSO_DATABASE_URL undefined
database connection failed
```

Fix:

- Add env var in Vercel Project Settings.
- Redeploy.

### Problem: Invalid Turso Token

Symptom:

```txt
Unauthorized
authentication failed
```

Fix:

```bash
turso db tokens create burnrate-prod
```

Replace `TURSO_AUTH_TOKEN` in Vercel and redeploy.

### Problem: Tables Do Not Exist

Symptom:

```txt
no such table: transactions
```

Fix:

Run migration against production:

```bash
npm run db:migrate
```

Make sure `.env.local` points to production Turso before running.

### Problem: App Works Locally But Not Vercel

Likely causes:

- env vars only exist locally
- production DB not migrated
- wrong package manager
- build differs from dev
- server-only code accidentally imported into client

### Problem: Preview Deploy Uses Production DB

Vercel preview deployments can use production env vars unless configured otherwise.

For safety:

1. Create preview DB:

```bash
turso db create burnrate-preview
turso db tokens create burnrate-preview
```

2. Add Preview-scoped env vars in Vercel.
3. Migrate preview DB too.

### Problem: PWA Cache Shows Old App

If browser shows stale chunks:

- hard refresh
- clear site data
- unregister service worker in DevTools

For localhost, Burnrate has `DevServiceWorkerCleanup`, but production users may still need a refresh after a new service worker activates.

---

## 20. Free Tier Notes

This guide targets free deployment, but free-tier limits can change.

Always confirm current plan limits on official pricing/docs pages:

- Vercel pricing/docs: <https://vercel.com/pricing>
- Turso pricing/docs: <https://turso.tech/pricing>

For Burnrate v1 personal use, the app should be small enough for free-tier style usage because:

- single user
- small database
- low traffic
- deterministic local export generation
- no paid AI API calls

Avoid before deploy:

- background jobs
- high-volume cron
- huge PDFs
- public multi-user traffic

---

## 21. Recommended Production Settings

### Vercel

Project settings:

| Setting | Recommendation |
|---|---|
| Framework | Next.js |
| Node.js | 20.x or current Vercel-supported LTS |
| Build command | `pnpm build` or `npm run build` |
| Install command | match committed lockfile |
| Output directory | default |

### Environment Variables

Production:

```txt
TURSO_DATABASE_URL
TURSO_AUTH_TOKEN
NEXT_PUBLIC_APP_NAME
NEXT_PUBLIC_BUILD_VERSION
```

Preview:

Use separate Turso DB if you plan to test preview deploys.

### Git

Use one production branch:

```txt
main
```

or:

```txt
master
```

Do not switch randomly.

---

## 22. Optional: Vercel CLI Flow

Dashboard import is easiest, but CLI also works.

Install Vercel CLI:

```bash
npm i -g vercel
```

Login:

```bash
vercel login
```

Link project:

```bash
vercel link
```

Add env vars:

```bash
vercel env add TURSO_DATABASE_URL production
vercel env add TURSO_AUTH_TOKEN production
vercel env add NEXT_PUBLIC_APP_NAME production
vercel env add NEXT_PUBLIC_BUILD_VERSION production
```

Deploy preview:

```bash
vercel
```

Deploy production:

```bash
vercel --prod
```

For beginners, the dashboard is less confusing.

---

## 23. Optional: Pull Vercel Env Vars Locally

After linking with Vercel CLI:

```bash
vercel env pull .env.local
```

This writes Vercel env vars to `.env.local`.

Be careful:

- `.env.local` should stay gitignored.
- Do not commit secrets.
- Pulling production env locally means local commands can affect production DB.

---

## 24. Database Backup Strategy

Before you rely on the app daily, decide how to back up data.

Simple manual backup:

```bash
turso db shell burnrate-prod
```

Then export using Turso/SQLite tooling depending on current Turso CLI support.

At minimum:

- periodically export transactions from the app
- keep CSV/JSON exports
- avoid destructive schema changes without backup

Before migrations in future:

1. Backup DB.
2. Run migration.
3. Smoke test.

---

## 25. Deployment Checklist

Use this exact checklist.

### Local

- [ ] `npm run typecheck`
- [ ] `npm run lint`
- [ ] `npm run test`
- [ ] `npm run build`
- [ ] `git status` reviewed
- [ ] changes committed
- [ ] branch pushed to GitHub

### Turso

- [ ] Turso CLI installed
- [ ] `turso auth login` done
- [ ] `burnrate-prod` DB created
- [ ] database URL copied
- [ ] database auth token created
- [ ] `.env.local` temporarily points to production DB
- [ ] `npm run db:migrate` succeeded
- [ ] tables verified in Turso shell

### Vercel

- [ ] GitHub repo imported
- [ ] Framework detected as Next.js
- [ ] package manager/build command confirmed
- [ ] env vars added
- [ ] production deployment succeeded

### Smoke Test

- [ ] `/` loads
- [ ] `/accounts` loads
- [ ] `/categories` loads
- [ ] `/transactions` loads
- [ ] `/dashboard` loads
- [ ] `/exports` loads
- [ ] `/settings` loads
- [ ] `/api/health` works
- [ ] create transaction works
- [ ] refresh keeps transaction
- [ ] account balance updates
- [ ] dashboard metrics update
- [ ] Markdown export generates
- [ ] CSV export downloads
- [ ] PDF summary downloads

---

## 26. What Not To Do

Do not:

- commit `.env.local`
- expose `TURSO_AUTH_TOKEN` as `NEXT_PUBLIC_*`
- deploy before running migrations
- use local `dev.db` in production
- test preview deploys against production DB unless you accept dirty data
- ignore Vercel build logs
- assume env var changes apply without redeploy
- run destructive migrations without backup

---

## 27. If You Get Lost

Return to this order:

```txt
1. Does local build pass?
2. Does Turso DB exist?
3. Are env vars correct in Vercel?
4. Did migrations run on Turso?
5. Does Vercel build pass?
6. Does /api/health work?
7. Can app create/read one transaction?
```

Most deployment bugs are in steps 2-4.

---

## 28. Burnrate-Specific Final Recommendation

For first deploy:

1. Use Vercel dashboard import, not CLI.
2. Use one Turso DB: `burnrate-prod`.
3. Disable/avoid preview DB until you actually need preview testing.
4. Run migrations locally against Turso before first Vercel deploy.
5. Smoke test with one fake transaction.
6. Delete the fake transaction if desired.
7. Start real daily usage.

Once the first production deploy is stable, future deploys become simple:

```txt
commit -> push -> Vercel auto-deploys -> smoke test
```

