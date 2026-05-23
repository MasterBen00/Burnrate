# Deploy Burnrate to Vercel + Turso (Free)

**You are here:** branch `feat/pre-deploy-complete`, build is green (tsc, lint, 82 Vitest tests, `next build`), and you want this in production today.

**End state:** `https://burnrate-<you>.vercel.app` serving the app, backed by a free Turso libSQL database, auto-deploying from `master`.

**Time budget:** ~45 minutes if nothing goes wrong.

Follow the steps in order. Do not skip. Each step has a clear pass/fail signal.

---

## Step 0 — One-time accounts (5 min)

Create these once if you don't have them. All free.

1. **GitHub** — <https://github.com/signup>
2. **Vercel** — <https://vercel.com/signup> → sign in with GitHub.
3. **Turso** — <https://turso.tech> → sign in with GitHub.

Keep a password manager open. You will paste one secret token later.

---

## Step 1 — Decide on one package manager (2 min)

This repo currently has **both** `package-lock.json` and `pnpm-lock.yaml` committed. Vercel will pick one of them and you don't want a surprise.

You've been running `npm run …` in every session. Stick with npm. Delete the pnpm lockfile:

```powershell
Remove-Item pnpm-lock.yaml
```

Verify only one lockfile remains:

```powershell
Get-ChildItem *lock*
```

**Pass:** only `package-lock.json` is listed. **Fail:** both still listed → re-run the delete.

---

## Step 2 — Final local sanity check (3 min)

```powershell
npm run typecheck
npm run lint
npm run test
npm run build
```

**Pass:**
- TypeScript: no errors.
- ESLint: no errors.
- Vitest: **82 passing** (post-F006).
- `next build`: "Compiled successfully" and prints routes including `/`, `/transactions`, `/transactions/[id]/edit`, `/dashboard`, `/accounts`, `/categories`, `/recurring`, `/exports`, `/settings`, `/api/health`.

**Fail:** stop. Fix locally. Do not deploy a red build.

---

## Step 3 — Commit and push the branch (3 min)

You have one dirty file (`public/sw.js`) and the deleted `pnpm-lock.yaml`. Review and commit:

```powershell
git status
git diff public/sw.js
```

If `public/sw.js` is a build artifact you don't want to commit, restore it:

```powershell
git checkout -- public/sw.js
```

Stage the lockfile deletion and any intentional changes, then commit:

```powershell
git add -A
git commit -m "chore: prep for vercel deploy (drop pnpm lockfile)"
git push -u origin feat/pre-deploy-complete
```

**Pass:** `git push` reports the branch is on the remote.

---

## Step 4 — Merge to `master` (2 min)

Vercel will watch `master` as the production branch.

```powershell
git checkout master
git pull
git merge feat/pre-deploy-complete
git push
```

**Pass:** `master` on GitHub now contains your latest commits.

---

## Steps 5–7 — Two paths: CLI or Web UI

You can set up the Turso database **either** with the CLI (Steps 5A–7A) **or** with the Turso web dashboard (Steps 5B–7B). Both end with the same two values in your clipboard: a database URL and an auth token.

- **CLI path** is faster if you'll script anything later or want to inspect the DB from your terminal with `turso db shell`.
- **Web UI path** skips the CLI install and works entirely in the browser. Recommended if you just want to ship.

Either way, **Step 8 onward is identical** — `npm run db:migrate` only needs the env vars, not the Turso CLI.

---

### Path A — CLI (Steps 5A–7A)

## Step 5A — Install the Turso CLI (3 min)

**Windows PowerShell** (run as your regular user, **not** as admin):

```powershell
irm get.tur.so/install.ps1 | iex
```

Close and reopen PowerShell, then check:

```powershell
turso --version
```

**Pass:** prints a version string.
**Fail:** the installer wrote to `%USERPROFILE%\.turso\` but didn't update PATH. Add `%USERPROFILE%\.turso` to your user PATH, or use the full path `& "$env:USERPROFILE\.turso\turso.exe" --version`.

---

## Step 6A — Log in to Turso (1 min)

```powershell
turso auth login
```

A browser opens — sign in with GitHub.

Verify:

```powershell
turso auth whoami
```

**Pass:** prints your Turso username.

---

## Step 7A — Create the production database (1 min)

```powershell
turso db create burnrate-prod
```

Get its URL:

```powershell
turso db show --url burnrate-prod
```

**Copy this value.** It looks like `libsql://burnrate-prod-<you>.turso.io`. This is your `TURSO_DATABASE_URL`.

Create an auth token (long-lived, no expiry — simpler for a personal app):

```powershell
turso db tokens create burnrate-prod
```

**Copy this long string.** This is your `TURSO_AUTH_TOKEN`. Treat it like a password — never commit it, never paste it in chat, never prefix it with `NEXT_PUBLIC_`.

**Skip Path B and jump to Step 8.**

---

### Path B — Web UI (Steps 5B–7B)

## Step 5B — Open the Turso dashboard (1 min)

Go to <https://app.turso.tech> and sign in with GitHub. If this is your first visit, accept the default organization name (Turso uses your GitHub handle).

**Pass:** you see the dashboard with a left-side nav (Databases, Groups, Settings).

## Step 6B — Create the database (1 min)

1. Click **Create Database** (or **+ New** → **Database**).
2. **Name:** `burnrate-prod`.
3. **Group:** leave the default (`default`).
4. **Location:** pick the region closest to you (e.g. `fra` for Europe, `iad` for US East). Latency only matters for reads; the choice is not load-bearing for a single-user app.
5. Click **Create**.

After ~10 seconds the database appears in the list. Click into it.

On the database detail page, find the **Connection** or **Database URL** section. Copy the URL — it looks like:

```txt
libsql://burnrate-prod-<you>.turso.io
```

This is your `TURSO_DATABASE_URL`.

**Pass:** the URL is on your clipboard.

## Step 7B — Create an auth token (1 min)

Still on the database detail page, find the **Tokens** tab (sometimes labeled **Database Tokens** or under a **…** menu).

1. Click **Create Token** (or **Generate Token**).
2. **Expiration:** choose **Never** (simplest for a personal app). If your UI only offers a duration, pick the longest available and put a calendar reminder to rotate before expiry.
3. **Permissions / Scope:** **Full Access** (read + write). This is the token your server actions will use.
4. Click **Create**.

The token is shown **exactly once**. Copy the entire string immediately.

This is your `TURSO_AUTH_TOKEN`. Treat it like a password — never commit it, never paste it in chat, never prefix it with `NEXT_PUBLIC_`.

**Pass:** both values (URL from 6B, token from 7B) are saved somewhere safe.

> Verification later (Step 13) uses the CLI's `turso db shell`. If you stay fully on the Web UI, use the dashboard's **SQL Console** (or **Edge / Outerbase Console**) on the database detail page instead — paste the same `SELECT COUNT(*)` queries there.

---

## Step 8 — Run the schema migration against production (3 min)

You will point your local `.env.local` at the production DB **only long enough to apply migrations**, then revert.

Back up your current local env file first:

```powershell
Copy-Item .env.local .env.local.backup
```

Open `.env.local` and replace its contents with:

```txt
TURSO_DATABASE_URL=libsql://burnrate-prod-<you>.turso.io
TURSO_AUTH_TOKEN=<paste the long token from Step 7>
NEXT_PUBLIC_APP_NAME=Burnrate
NEXT_PUBLIC_BUILD_VERSION=production
```

Apply the schema:

```powershell
npm run db:migrate
```

**Pass:** drizzle-kit prints applied migrations with no errors.

Verify the tables exist:

```powershell
turso db shell burnrate-prod
```

In the Turso shell, run:

```sql
.tables
.quit
```

**Pass:** you see `accounts`, `categories`, `transactions`, `recurring_rules`, `outbox`, etc.

**Now restore your local env file** — you do not want local `npm run dev` writing to production:

```powershell
Move-Item -Force .env.local.backup .env.local
```

---

## Step 9 — Import the repo into Vercel (3 min)

1. Go to <https://vercel.com/new>.
2. Click **Import** next to your `Burnrate` GitHub repo.
   - If the repo isn't listed, click **Adjust GitHub App Permissions** and grant access.
3. On the configuration screen:
   - **Framework Preset:** Next.js (auto-detected).
   - **Root Directory:** leave as `./`.
   - **Build Command:** leave default (`next build`).
   - **Install Command:** leave default (`npm install`).
   - **Output Directory:** leave default.

**Do not click Deploy yet.** Add env vars first (next step).

---

## Step 10 — Add environment variables in Vercel (3 min)

Still on the import screen, expand **Environment Variables**. Add these four, all scoped to **Production**:

| Key | Value |
|---|---|
| `TURSO_DATABASE_URL` | `libsql://burnrate-prod-<you>.turso.io` (from Step 7) |
| `TURSO_AUTH_TOKEN` | the long token (from Step 7) |
| `NEXT_PUBLIC_APP_NAME` | `Burnrate` |
| `NEXT_PUBLIC_BUILD_VERSION` | `production` |

**Do not** check the Preview or Development boxes for `TURSO_*`. Previews using prod data is how you accidentally corrupt your own records.

---

## Step 11 — Deploy (3 min)

Click **Deploy**.

Watch the build log. You want to see:

```
Installing dependencies
Compiling...
Compiled successfully
Generating static pages
Deployment ready
```

**Pass:** Vercel shows a green checkmark and a URL like `https://burnrate-<you>.vercel.app`.

**Fail:** scroll to the **first** red line in the log — not the last summary line. The first error is the real one. Common causes:
- Missing env var → check Step 10 spelling.
- TypeScript error → you skipped Step 2; fix locally and push again.
- Lockfile mismatch → you skipped Step 1; delete one lockfile and push again.

---

## Step 12 — Smoke test the live app (5 min)

Open the production URL and click through every route. Each should load without a console error.

| Route | What you're checking |
|---|---|
| `/` | Home loads. Default accounts/categories seeded. |
| `/api/health` | Returns `{ ok: true }` JSON. |
| `/accounts` | Default accounts visible. |
| `/categories` | Default category tree visible. |
| `/transactions` | Empty table, filters render. |
| `/recurring` | Empty rule list, "add rule" form works. |
| `/dashboard` | Loads (will be sparse with no data). |
| `/settings` | Form renders, theme toggle works. |
| `/exports` | Format selector renders. |

Now create one transaction from `/`:
- Amount: `10`, Kind: `expense`, any account, any category, today's date.
- **Pass:** it appears in Recent and in `/transactions`.
- **Pass:** refresh the page — it's still there.
- **Pass:** `/accounts` shows the balance changed.
- **Pass:** `/dashboard` now shows one data point.

Generate a tiny export from `/exports`:
- Markdown → preview appears.
- CSV → file downloads.
- PDF Summary → file downloads.

If all of that works, **you are deployed.**

---

## Step 13 — Confirm data landed in Turso (1 min)

From your terminal:

```powershell
turso db shell burnrate-prod
```

```sql
SELECT COUNT(*) FROM transactions;
SELECT COUNT(*) FROM accounts;
.quit
```

**Pass:** `transactions` shows at least `1`. `accounts` shows your seeded defaults.

---

## Done

From now on, your deploy loop is:

```powershell
git checkout master
git merge <your-feature-branch>
git push
```

Vercel auto-deploys on push to `master`. Smoke-test the new URL each time.

---

## Reference — Troubleshooting

### Build fails on Vercel but works locally

99% of the time: env vars or lockfile.
- Check Project → Settings → Environment Variables in Vercel. All four present, no typos, **Production** scope ticked.
- Confirm only `package-lock.json` is in git (`git ls-files | findstr lock`). If `pnpm-lock.yaml` is still tracked, delete it, commit, push.

### Runtime error: `TURSO_DATABASE_URL is undefined`

Env var missing or not redeployed. Vercel only picks up env-var changes on the **next** deploy. Trigger one: Project → Deployments → ⋯ → Redeploy.

### Runtime error: `Unauthorized` from libSQL

The auth token is wrong or expired. Generate a new one:

```powershell
turso db tokens create burnrate-prod
```

Replace `TURSO_AUTH_TOKEN` in Vercel and redeploy.

### Runtime error: `no such table: transactions`

You skipped Step 8 or pointed migrations at the wrong DB. Point `.env.local` at prod again (Step 8) and re-run `npm run db:migrate`, then **restore the local env file**.

### The app loads but shows stale UI after deploy

Service worker caching. In the browser:
- DevTools → Application → Service Workers → Unregister.
- DevTools → Application → Storage → Clear site data.
- Hard refresh (`Ctrl+Shift+R`).

### Preview deployments are using my production data

By default Vercel reuses production env vars on previews. You did not set Preview-scoped vars, so previews will hit prod DB. Two options:
- Don't merge anything to PRs (only to `master`) and ignore preview URLs.
- Create `burnrate-preview` Turso DB and add Preview-scoped env vars in Vercel.

For a single-user personal app, option 1 is fine.

---

## Reference — What you actually deployed

| Piece | Where |
|---|---|
| Next.js app | Vercel (free tier: 100 GB bandwidth / month, 100k function invocations) |
| Database | Turso `burnrate-prod` (free tier: 9 GB storage, 1 billion row reads / month) |
| Source of truth | GitHub `master` branch |
| Deploy trigger | Push to `master` |
| Local-dev DB | `.env.local` → `file:./dev.db` (untouched by deploy) |

Free-tier limits change. Verify current numbers at <https://vercel.com/pricing> and <https://turso.tech/pricing> before relying on them.

---

## Reference — What never to do

- Commit `.env.local`. (`.gitignore` already excludes it — keep it that way.)
- Prefix `TURSO_AUTH_TOKEN` with `NEXT_PUBLIC_`. That leaks your DB token to every browser.
- Run `npm run db:migrate` with `.env.local` still pointed at prod after deploy.
- Run destructive migrations without a backup (Turso → `turso db shell` → dump rows first).
- Edit Vercel env vars and expect the running app to pick them up without a redeploy.
