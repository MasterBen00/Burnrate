# Current State

_Single source of truth for what exists and what's next. Update at every Session End._

**Last updated:** 2026-06-01
**Updated by:** Doc-reconciliation pass. `CURRENT_STATE.md` had drifted ~5 commits behind `master`; this entry reconciles it against git history and `TASKS.md`. No fresh verification run was performed for the items in the reconciliation block — verification claims there are inherited from each feature's own commit.

---

## Completed

- **What-if runway simulator (2026-12-23).** `/dashboard/what-if`, linked under the runway hero, tries category cuts and an income or expense change without saving anything. With no changes it matches the dashboard. See `docs/features/010-what-if.md`.

- **Public statement preview (2026-12-19).** The homepage previews the fictional statement through the same parser and duplicate classifier used by the signed-in importer.

- **Bank-statement CSV example (2026-12-06).** The import form links to a sample with signed amounts and a quoted description. A parser test checks that it works with the default mapping.

- **Bank-statement import and mobile history (2026-12-05).** Transactions supports CSV mapping, preview, atomic import and batch undo. The mobile API provides paginated note, account, category and date filtering across transaction history.

- [x] **Post-deploy feature wave (reconciled from git, 2026-05-24 → 2026-06-01).** These all merged to `master` but were not recorded here; this entry closes the gap. See `TASKS.md` Done and the `docs/superpowers/specs/2026-05-24-*` design specs for detail.
  - **F008 auth completion to production** — Google OAuth (`#8`), public unauthenticated home page (`#9`), in-browser profile image upload (auto crop+resize), account profile editor + avatar dropdown, dynamic-overflow NavBar (only links that fit render as pills, conditional Admin link), tighter FK ownership + sessions list, login tagline/greeting. Maintainer contact switched cefalo → gmail. Full privacy policy + terms.
  - **F009 Category budgets** — `/budgets` per-category monthly envelopes with dashboard progress bars; `budgetProgress` analyzer.
  - **F010 Anomaly detection** — real detection replaces the `## 8. Anomalies` export placeholder; `AnomaliesTile` on `/dashboard`.
  - **F011 Recurring-rule suggestions** — pure `suggestRecurringRules` analyzer surfaced on `/recurring` with one-click create.
  - **F012 Bill reminders** — `upcomingBills` analyzer + `UpcomingBillsTile`; feeds the digest's "Coming up" section.
  - **F013 Budget alerts in weekly digest** — `formatWeeklyDigest` accepts `DigestExtras` (budget alerts + upcoming bills).
  - **Savings goals** — `/goals` page + dashboard tile; create/edit/complete/reopen with optional per-account tracking.
  - **Tags (v1 + v2)** — manage tags, attach from Quick-add, chips in lists, filter on `/transactions`, edit-form support, exports + activity stats.
  - **Subscriptions tracker** — recurring-services tracker with monthly-cost KPI + `/api/cron/process-subscriptions` auto-renew job (daily `0 6 * * *`).
  - **Weekly digest email** — `/api/cron/weekly-digest` sends the markdown digest via Resend every Monday `0 3 * * 1` UTC. See "Weekly digest email" note below.
  - **Onboarding + data hygiene** — 5-slide onboarding tour; wipe-transactions-by-date-range on `/account`.
  - **Note:** `vercel.json` now declares two crons (`region bom1`). Several routes beyond the original 10 now exist (`/goals`, `/budgets`, `/subscriptions`, `/account`, `/admin`, `/legal/*`, public home). The "MVP Acceptance" and "Bundle" tables below predate this wave and are stale — refresh from the next `npm run build` / Vercel deploy log.

### Weekly digest email — how it works (no per-user opt-in flag exists)

- **Trigger:** Vercel Cron only, `0 3 * * 1` (every Monday 03:00 **UTC**) hitting `GET /api/cron/weekly-digest`. It does not run in local dev.
- **Gating:** the route 500s unless `CRON_SECRET`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` are set. Vercel sends `Authorization: Bearer $CRON_SECRET` automatically.
- **Recipients:** every user who (a) has the **weekly-digest toggle enabled** (`users.weekly_digest_enabled`, default ON) **and** (b) has **≥1 transaction in the last 7 days**. No-activity weeks are skipped. The toggle lives under **Account → Notifications**; the cron filters on it. Env config above still gates the whole job.
- **Rendering:** the markdown digest is rendered to styled HTML via `marked` (`src/core/email/weeklyDigest.ts`) and sent as `html` + `text` fallback — no more raw-markdown emails.

### This session (2026-06-01) — digest opt-in flag, HTML email, goal-form fix, onboarding tour redesign

- **Per-user digest opt-in** — added `users.weekly_digest_enabled` (boolean, default `true`; migration `drizzle/0006_remarkable_sabra.sql`, a safe `ADD COLUMN ... DEFAULT true NOT NULL`). New `setWeeklyDigest()` action, `DigestPreference` toggle on `/account` under a Notifications card, and the cron now filters recipients by the flag. Default-ON preserves existing behavior.
- **HTML digest email** — added `marked` dependency + `renderWeeklyDigestEmail()` (Paper & Ink shell matching `magicLink.ts`); the weekly-digest cron sends rendered HTML with a plaintext fallback. (Safety note: the digest is built from and sent to the *same* user, so unsanitized markdown is self-contained; no DOMPurify added.)
- **Goals form fix** — `AddGoalForm` now uses the canonical `items-end`/`space-y-1.5` layout and stacks the date + "Track via account" fields full-width (the 360px card made the two-column row wrap the label).
- **Onboarding tour redesign** — replaced the 5 text-only slides with a 7-slide, plain-language **visual-on-top** explainer (welcome · accounts · log a spend · needs-vs-wants categories · burn rate/runway with a worked example · "full toolkit" map · BYO-AI + privacy). New `onboarding-visuals.tsx` (7 theme-token mini-mockups), reworked `onboarding-slides.tsx` (model now `{ id, heading, body, example?, Visual }`, dropped `icon`) and `onboarding-dialog.tsx` (visual panel, example callout, clickable progress dots, `max-w-xl`). Trigger/replay/`hasSeenOnboarding` unchanged. Pure presentational UI — no schema, no deps. Spec: `docs/superpowers/specs/2026-06-01-onboarding-tour-redesign-design.md`. 4 new render tests.
- Verification: `npm run typecheck`, `npm run lint` (pre-existing warnings only), `npm run test` (194 passing), and `npm run build` (24 routes) all pass. **Migration 0006 not yet applied to production** — run `drizzle-kit migrate` against the Turso prod DB on deploy.
- [x] **F008 Phase 2-5 multi-user/auth completion (Session 21 continuation).**
  - Added user ownership columns and composite indexes across finance/user-data tables, with migration `drizzle/0002_fancy_felicia_hardy.sql` and founder-data backfill fallback in `ensureFounderUser()`.
  - Updated domain Zod schemas with `userId`, scoped every feature query/action/page by authenticated ownership, and added `assertOwnership()` with not-found semantics.
  - Changed defaults to seed per user, guarded Dexie cache/outbox on user switches, and kept export/analyzer layers user-agnostic with already-scoped input.
  - Added `/account` with profile/session controls, download-all-my-data JSON, sign-out-everywhere, and account deletion cascade.
  - Added `/legal/privacy`, `/legal/terms`, a footer, Settings privacy copy, `/admin` role gate, admin metrics/user list, session revocation, and promote/demote actions with last-admin protection.
  - Configured Better Auth magic-link rate limiting and documented Resend, log audit, backup/restore, and invitee smoke hardening steps.
  - Verification: `npm run typecheck`, `npm run test` (97 passing), `npm run lint` (existing warnings only), `npm run build`, and temp SQLite migration smoke all pass.
- [x] **Production deploy — Vercel + Turso (Session 20).**
  - Branch merged to `master`; Vercel project provisioned with `TURSO_DATABASE_URL` + `TURSO_AUTH_TOKEN` env vars.
  - Turso production database created and migrated via `drizzle-kit migrate`.
  - All 10 routes smoke-tested on the deployed instance: `/`, `/transactions`, `/transactions/[id]/edit`, `/dashboard`, `/dashboard?range=custom`, `/accounts`, `/categories`, `/recurring`, `/exports`, `/settings`. All return 200 and behave as expected.
  - Burnrate is now serving the maintainer in production.
- [x] **Forward balance projection + design polish + weekly digest (Session 19).**
  - **Forward balance projection (new feature, F007)** — pure analyzer `src/core/analytics/metrics/projection.ts` projects liquid balance day-by-day across a configurable horizon (default 90 days). Inputs: starting liquid balance (via `liquidAssets`), observed baseline net per day (last 30-day net flow / 30), active recurring rules. Layers each rule's actual fire amount on its scheduled day while subtracting that rule's per-day baseline share to avoid double-counting. Output includes `points[]`, `zeroCrossDate | null`, `startingBalance`, `endingBalance`, and `baselineNetMinor`. 10 Vitest cases passing (horizon length, flat baseline, zero-cross detection, already-at-zero edge, never-crosses, income step-up, expense step-down, paused-rules ignored, weekly cadence, determinism). Exposed via `loadProjection(todayIso, horizonDays)` in `features/dashboard/queries.ts`. New `ProjectionChart` Recharts island under the runway hero on `/dashboard` with red dashed `y=0` reference line and a vertical zero-cross marker labelled `"0 day · MM-DD"`. Card subtitle reads the verdict ("Hits zero on YYYY-MM-DD" or "Holds above zero across the window"). See `docs/decisions/adr/0008-balance-projection-model.md` and `docs/features/007-projection.md`.
  - **Weekly digest export format (new format on F005).** New `weekly-digest` value in `ExportFormatSchema`. Pure formatter `src/core/exports/formatters/weeklyDigest.ts` builds a compact AI-targeted markdown (TL;DR with deltas, runway delta in days, top-5 spend by category with prior-week Δ%, notable transactions ≥1.5× period avg, recurring fires, daily net sparkline, "Ask your AI" ready-to-paste prompt block). Wired through the existing pure `RangeExporter`. `/exports` UI auto-snaps period to "Week" when this format is picked and hides model/intent toggles. `text/markdown` mime, `.md` filename. No schema bump (still `1.0.0`); see `docs/exports/AI_EXPORT_SPEC.md`.
  - **Dashboard polish.** Sparkline primitive `src/components/ui/sparkline.tsx` (zero-dep SVG) wired into `MetricsCards` — Daily burn / Monthly burn show a red trend from the daily `out` series, Income shows a green trend from `in`. `TopTransactionsList` rows now render a 3px magnitude bar at the bottom, length proportional to amount/period-max, tinted by category color. Cashflow chart shows a "Not enough data to chart yet" empty state when fewer than 3 points or fewer than 2 non-zero points.
  - **Home polish.** First-run welcome card replaces the empty Recent table when transaction count is 0 (icon + 3-step ladder + "form is below"/"on the left" hint). Header mobile-tightened (h1 drops to text-2xl, subtitle hidden on `<md`).
  - **Accounts polish.** New `AccountsHeaderStats.tsx` server component renders an Active-accounts + Net-total stats strip above the list. Extra-currency totals shown as additional pills when present.
  - **Settings polish.** New "Data & privacy" card articulates the no-in-app-AI / AI-ready-exports philosophy. Header mobile-tightened.
  - **Quick Add success microinteraction.** Replaces the previous tiny "Saved." text with an animated green pill `✓ Added expense · BDT 574` that fades + slides in and auto-dismisses after 2.5s.
  - **Savings-rate overflow guard.** Extreme rates (>±999%) now render `—` with hint `"income too low to compare"` instead of producing a 5-digit garbage percentage. `pct()` helper in `MetricsCards.tsx` returns `{ value, hint? }`.
  - **Dashboard period custom-without-dates fix.** `?range=custom` without `from`/`to` no longer throws from `resolvePeriod`. The page keeps the Custom toggle visually selected but computes the data range with `DEFAULT_PERIOD` until both dates are picked.
  - **Native date input dark mode fix.** `color-scheme: dark` set on every native `date`/`datetime-local`/`time`/`month`/`week` input under `.dark`, so the browser-native popup calendar chrome itself renders in dark mode (Chromium + Firefox). Calendar indicator icon kept at 0.9 opacity (no double-invert) with hover background on `--bg-elev-3`. Light mode keeps the default at 0.65 → 1.0 on hover. Applies globally — no per-component change needed.
  - **Mobile pass.** Period selector chip strip now `overflow-x-auto` with hidden scrollbar on `<sm`, wraps on `sm+`. NavBar hamburger gets a visible border + foreground color. Recent transactions render as cards on `<sm`, table on `sm+`. Daily burn card stacks label + amount on `<sm`.
  - **Cashflow Y-axis compact tick formatter.** `Intl.NumberFormat({ notation: 'compact' })` so the dashboard chart shows `-4.5K` instead of `-450000`.
  - **Survival-mode badge tone.** Runway badge color-codes urgency: red/danger under 30d, amber/warning under 90d, green/safe above. Matches the runway tone calculation.
  - **Top transactions hierarchy.** Each row gets a 7×7 category-tinted circle with income/expense arrow icon (`ArrowUpRight` / `ArrowDownRight`). `categoryColors` map plumbed through `dashboard/page.tsx`.
  - **Nature badge component.** New `src/features/categories/components/NatureBadge.tsx` replaces the inline lowercase `<span>{nature}</span>` in category breakdown list and category cards. 4 tones for mandatory/discretionary/income/transfer.
  - **Donut hover.** Active slice grows outward via Recharts `Sector` with stroke matching `--bg-base`. Tooltip restyled (bg-elev-3 + shadow-popover). Palette use forced (user-set category color no longer leaks into the donut, still drives the breakdown list dot).
  - **Empty states** improved for recurring rules, categories, and exports preview (icon-in-circle + headline + helpful subtext).
  - Retuned chart palette to warmer tones (`--chart-2/3/4/5`).
  - 6 "(optional)" form labels normalized — pattern `<Label className="flex items-center gap-1.5"><span>Label</span><span className="text-[9px] normal-case tracking-normal text-fg-subtle">optional</span></Label>` plus `items-end` on parent grids. Files: `AddRuleForm.tsx`, `QuickAddForm.tsx`, `AddCategoryForm.tsx`, `RuleCard.tsx`.
  - **Verification:** `npx tsc --noEmit` clean. `npx vitest run` projection suite (10 cases) passing. Dev-server smoke for `/`, `/dashboard`, `/transactions`, `/accounts`, `/categories`, `/recurring`, `/exports`, `/settings`, `/dashboard?range=custom` all 200.
- [x] **Desktop visual redesign from standalone reference (Session 18).**
  - Reworked the app shell toward the provided "Paper & Ink" direction: warm paper background, charcoal typography, pill navigation, hairline card borders, and restrained emerald accents.
  - `/dashboard` now leads with a large runway hero and fuel-gauge bar while retaining the same dashboard data and period controls.
  - Primary desktop pages (`/`, `/transactions`, `/dashboard`, `/accounts`, `/categories`, `/recurring`, `/exports`, `/settings`, edit transaction) now use wider desktop layouts with side-by-side form/list panes where appropriate.
  - Shared primitives (`Card`, `Button`, `Input`, `Select`, `Label`) and dense list/table surfaces were restyled without changing schemas, actions, analytics, exports, or database behavior.
  - Follow-up polish added richer paper background depth, grouped navigation, runway safety labels/colors, category breakdown bars, transaction row hover states, and framed filter/export workspaces.
  - Browser tab favicon now uses the same charcoal/emerald Burnrate mark as the app navigation.
  - Verification: `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npx vitest run` (87 passing), and production route smoke checks for all primary routes pass. Browser plugin DOM inspection succeeded; screenshot capture timed out in the in-app browser.
- [x] **F006 - Recurring rules (Session 17).**
  - `/recurring` route with rule create/edit/pause/resume UI, active/paused lists, NavBar link, and Dexie sync support.
  - `RecurringRuleSchema` in `core/domain/recurringRule.ts` is the Zod source of truth for rule rows, DTOs, and export shapes.
  - Pure `computeRecurringMatches` analyzer powers export section 7 with expected amount, hits, period total, and variance per rule.
  - `recurringRatio` is computed in the dashboard pipeline and emitted in Markdown/PDF headline metrics and JSON metrics.
  - Quick-add and `/transactions/[id]/edit` expose an optional recurring-rule selector; selecting a rule prefills transaction fields and stamps `sourceRuleId`.
  - `docs/exports/AI_EXPORT_SPEC.md` amended for the new section 7 columns and `RecurringMatch` JSON shape; schema version remains `1.0.0`.
  - Verification: `npx tsc --noEmit`, `npm run lint`, `npx vitest run` (82 passing), and `npm run build` pass.
- [x] Documentation system + `CLAUDE.md`; ADRs 0001-0006.
- [x] Drizzle schema (Turso/libSQL) + Dexie mirror; Next.js 15 / Tailwind / shadcn / libSQL scaffold.
- [x] Domain Zod schemas, `core/config/`, AI export spec.
- [x] **F001 - Expenses (data layer + minimal UI).**
- [x] **F002 - Accounts (full slice).**
- [x] **F003 - Categories (full slice, full default tree).**
- [x] **F004 - Dashboard (pure analytics layer + UI).**
- [x] **F005 - Exports (the marquee).**
  - **Pure pipeline** (`src/core/exports/`):
    - `analyzers/analysisBundle.ts` composes current + prior-period dashboard runs, builds `AccountSnapshot[]`, normalizes raw transactions, computes a deterministic FNV-1a `sourceHash`.
    - `analyzers/tldr.ts` is a rule-based, deterministic TL;DR paragraph (no LLM).
    - `prompt-builders/index.ts` fills `PromptSlots` from a bundle, renders the chosen template + 2 alternates.
    - `formatters/markdown.ts` produces the 11-section canonical format per `AI_EXPORT_SPEC.md`. Token-aware collapse order: section 10, then 5, then 6, then 4. TL;DR / Headline / Anomalies never collapse.
    - `formatters/json.ts` emits schema 1.0.0, deterministic key order, minor units.
    - `exporters/RangeExporter.ts` is the pure orchestrator.
  - **AI subsystem** (`src/core/ai/`):
    - `sparkline.ts` creates an 8-level ASCII bar string.
    - `summarizers/index.ts` creates compact entity summaries for prompts.
    - `prompts/index.ts` exposes the registry + `renderPrompt`.
    - 3 templates: `general-analysis.ts`, `survival-focus.ts`, `savings-focus.ts`.
  - **Tests** (Vitest):
    - `markdown.test.ts` verifies all 11 sections, prior-period delta, empty-state, byte-equal determinism.
    - `json.test.ts` verifies canonical top-level key order, Zod round-trip of emitted transactions, determinism.
    - 7 export tests, 33 passing tests at F005 completion.
  - **Feature slice** (`src/features/exports/`):
    - `dto.ts` defines Zod for `ExportRequest`, format / model / intent enums + label maps.
    - `actions.ts` contains `generateExport()` server action; loads DB, hands to pure exporter, returns `ExportArtifact`. Per `BOUNDARY_RULES.md` the action does I/O, the exporter does not.
    - `components/client/ExportsClient.tsx`, `ExportForm.tsx`, and `ExportPreview.tsx`.
  - **Route** `/exports`: period selector (5 presets + custom), format toggle, target-model selector (5 models), intent selector (3 templates), live preview, Copy, Download (`.md` or `.json`). Metadata shows token estimate, schema version, source hash, and any collapsed sections.
  - Nav links to `/exports` added on every route.
- [x] **Post-MVP F002-edit-ui - Account edit UI.**
  - `/accounts` account cards now support inline rename and account-type changes.
  - The edit form uses `AccountBasicsInputSchema` from `features/accounts/dto.ts`; `UpdateAccountInputSchema` derives name/type fields from that schema.
  - Archive/restore controls moved into `AccountCard`; the old standalone `ArchiveAccountButton` was deleted.
  - Shared account type labels live in `src/features/accounts/labels.ts`.
- [x] **Post-MVP F003-edit-ui - Category edit UI.**
  - `/categories` category cards now support inline rename, nature changes, recolor, and reparenting.
  - The edit form uses `CategoryBasicsInputSchema` from `features/categories/dto.ts`; `UpdateCategoryInputSchema` derives editable fields from that schema.
  - Archive/restore controls moved into `CategoryCard`; the old standalone `ArchiveCategoryButton` was deleted.
  - Shared category nature labels/classes and color palette live in `src/features/categories/labels.ts`.
  - Parent reassign is exposed only when the category has no children, so the UI does not create depth-3 trees.
- [x] **Post-MVP F001 transfer-ui - Quick-add transfer flow.**
  - Quick-add kind selector now includes `transfer`.
  - Transfer mode captures `accountId` as source and `toAccountId` as destination; destination must differ from source.
  - Category is required for `expense`/`income` and omitted for `transfer` (stored as `null`).
  - Home header copy now reflects all supported quick-add kinds.
- [x] **Offline writes — outbox + flusher (Session 11).**
  - `enqueueCreate`, `enqueueUpdate`, `enqueueDelete` in `features/expenses/offline.ts` write optimistically to Dexie and queue an outbox row.
  - `core/dexie/flusher.ts`: serial flush loop with exponential backoff (1s base, 30s cap, 5 max attempts), parks permanently-failing rows.
  - `FlushProvider` (app-level client component): flushes on mount, on `window.online`, and every 60s.
  - `applyOutboxCreate` server action in `features/expenses/actions.ts`: idempotent INSERT OR IGNORE for replay safety.
  - `OutboxBadge`: fixed banner shown when parked rows exist.
  - 8 new tests (offline.test.ts) + 6 flusher tests. Build clean.
- [x] **F005 Phase 2 export formats - CSV + PDF (Session 12).**
  - `csv` export emits UTF-8 BOM CSV with deterministic transaction ordering, account/category resolution, transfer destination column, and RFC 4180 quoting.
  - `pdf-report` and `pdf-summary` export base64-encoded PDF bytes through the existing server-action boundary with `mimeType: application/pdf`.
  - `RangeExporter` is now async and dispatches Markdown, JSON, CSV, PDF report, and PDF summary formats from the same pure `AnalysisBundle`.
  - `/exports` shows all format options, hides model/intent controls for non-AI formats, previews text formats, and renders a PDF download card for PDF formats.
  - `@react-pdf/renderer` uses the React 19-compatible `^4.5.1` line and is server-externalized in Next config.
  - Verification: `npx tsc --noEmit`, `npx vitest run` (55 passing), and `npm run build` pass.
- [x] **Pre-deploy polish (Session 13).**
  - `QuickAddForm` now reads `useSettingsStore().defaultAccountId` on the client; explicit Settings default takes precedence over last-used account, then falls back to the server seed.
  - `/categories` add/edit forms now include a curated Lucide icon picker; category cards render stored icons.
  - Dashboard charts are dynamically split behind `DashboardCharts` islands, reducing `/dashboard` First Load from 229 kB to 119 kB.
  - Verification: `npx tsc --noEmit`, `npm run lint`, `npx vitest run` (55 passing), and `npm run build` pass.
- [x] **Refresh runtime fix (Session 14).**
  - `SyncProvider` and `FlushProvider` no longer import server actions directly from client modules.
  - `layout.tsx` imports the server actions and passes them into the client providers as server-action props, keeping the client/server boundary explicit.
  - Verification: `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npx vitest run` (55 passing), and production root route HTTP 200 on `next start -p 3100`.
- [x] **Dev service-worker cleanup (Session 15).**
  - Added `DevServiceWorkerCleanup` in the document head for `NODE_ENV=development`.
  - It unregisters stale localhost service workers, deletes Workbox caches, and reloads once only when a worker was removed.
  - This fixes refresh-time `webpack.js` `undefined.call` failures caused by old PWA precache manifests requesting deleted `/_next/static/chunks/*.js` files in dev.
  - Verification: `npx tsc --noEmit`, `npm run lint`, `npx vitest run` (55 passing), and `npm run build` pass.
- [x] **Learning docs (Session 16).**
  - `docs/learning/NEXTJS_FROM_SCRATCH_PRO_GUIDE.md` is now a comprehensive 60-section guide for learning modern Next.js from a Vue 2 SPA background.
  - It covers the React bridge, App Router fundamentals, server/client boundaries, Server Actions, Route Handlers, caching, rendering, metadata, deployment, debugging, professional rules, a hands-on feature walkthrough, and decision trees.
  - `docs/learning/NEXTJS_AND_STACK_GUIDE.md` explains the Burnrate-specific stack, and `docs/learning/FREE_VERCEL_TURSO_DEPLOYMENT_GUIDE.md` covers free Vercel + Turso deployment.
- [x] **Pre-deploy feature set (Session 10) — all 4 features, branch `feat/pre-deploy-complete`.**
  - **Transaction Edit Page** — `/transactions/[id]/edit` (server component). `QuickAddForm` extended with `mode='edit'` + `editInitialValues`; `EditTransactionClient` wrapper; full `updateTransaction` server action with all fields; edit links (pencil icon) in `RecentTransactions` and history table.
  - **Transaction History Page** — `/transactions` (server component). URL-param filters: from/to date, accountId, categoryId, kind, search note (`q`), page. 25 rows/page, server-rendered Prev/Next pagination. `TransactionFilters` client component pushes filter changes to URL. `TransactionTable` shared server component used by both history and home page Recent list. `transactionsFiltered` query added to `features/expenses/queries.ts`.
  - **Settings Page** — `/settings` (server + client split). Zustand `persist` store at `core/config/settings-store.ts` (key `burnrate-settings`). Schema: currency (BDT/USD/EUR/GBP), timezone (string, '' = browser default), defaultAccountId, theme (light/dark/system). `ThemeScript` server component injects inline script for SSR-safe theme init (no next-themes). `ThemeSync` client component applies `.dark` class at runtime. `SettingsForm` client component — live-persists all changes immediately on change, no save button.
  - **Dexie Read-Cache** — true offline reads. `core/dexie/sync.ts`: `syncAll(dumps)` (TTL 5 min), `invalidateSync()`, `getSyncAge()`. `SyncProvider` client component in `layout.tsx` runs `syncAll` on mount. Three dump server actions (`dumpTransactions`, `dumpAccounts`, `dumpCategories`) query full tables via Drizzle + Zod-parse. Three `useLiveQuery` hooks: `useTransactions(filters?)`, `useAccounts()`, `useCategories()`. `invalidateSync()` called from `QuickAddForm` and `DeleteTransactionButton` after successful mutations. Boundary: `core/dexie/sync.ts` accepts dump fns as parameters (not direct feature imports). 
  - **Shared NavBar** — `NavBar` server component in `app/_components/` with 7 links (Home, Transactions, Dashboard, Accounts, Categories, Exports, Settings). Replaces inline nav on all 7 pages.
  - Build: tsc clean, 47/47 Vitest tests passing, `next build` succeeds across 10 routes. **NOT YET COMMITTED** — user will commit manually.

## In Progress

_(empty)_

## Blocked

_(none)_

## MVP Acceptance - status

| Criterion (from `MVP_SCOPE.md` / `005-exports.md`) | Status |
|---|---|
| 1. Maintainer can log >=1 expense per day | Done (F001). **Live in production as of Session 20**; daily-use tracking starts now. |
| 2. Monthly Markdown export -> Claude/ChatGPT -> useful analysis in one shot | Pipeline live. First real-world smoke test still pending — generate after 7-30 days of real usage. |
| 3. Dashboard loads on mid-range mobile in <2s on 4G | Architecture supports it; real-device 4G test still pending. |
| 4. Zero data loss across 30 days | **Clock started Session 20.** Observe through 2026-06-23. |
| 5. <5 production errors in first 30 days | **Clock started Session 20.** Observe Vercel logs through 2026-06-23. |
| Export determinism (byte-equal) | Locked by snapshot tests. |
| JSON round-trips through Zod | Verified. |
| Generation for 1 month <2s | Verified locally; pipeline is pure functions over a few dozen rows. Re-verify on Vercel cold-start path once 30 days of data exist. |

## Next Recommended Step

When deploying bank-statement import, apply migration 0007 before serving the new web routes. The Flutter online history flow requires the updated mobile API.

**F008 deploy is done** — Google OAuth, magic link, public home, and the account/admin/legal surfaces are live on `master`. The remaining open auth item is the **strict DB ownership constraint** pass (`user_id` physically `NOT NULL` in libSQL via table rebuild) — see Known Issues and `TASKS.md`. Not urgent.

The bigger debt this pass surfaced is **documentation**: a whole feature wave (goals, tags, subscriptions, digest email, anomaly, budgets) shipped without `CURRENT_STATE.md` being updated, and the MVP Acceptance / Bundle tables below are now stale. Recommended next steps:

1. **Apply migration 0006 to production** — the digest opt-in column (`drizzle-kit migrate` against the Turso prod DB) on the next deploy.
2. **Refresh the stale tables** — regenerate Bundle figures from a `npm run build` and reconcile the MVP Acceptance table against the now-live feature set + Vercel error logs (criteria 4 & 5 clocks end 2026-06-23).
3. **Then pick the next feature** from real-use friction, per the triage note below.
### Superseded post-deploy triage note

**Use the app daily and let the backlog reshuffle from real signal.** Now that Burnrate is live, the next feature should be picked by what actually friction-blocks the maintainer in week one of real use, not by a-priori bets. Specifically:

1. **Log transactions every day for at least a week** — exercise the offline writes path, the recurring rule trigger flow, the period selector, and the exports preview against real data, not seeds.
2. **Watch the Vercel logs** for runtime errors (criterion 5 clock started 2026-05-24). File any new bug under Known Issues here as it surfaces.
3. **Generate a weekly digest at the end of week one** — paste it into your AI of choice and see whether the analysis is genuinely useful. This is the marquee criterion 2 acceptance test.
4. **Then pick a feature** from the post-deploy backlog. Current ranking by user value if no friction surfaces first:
   - **Category budgets** — biggest user-visible hole; needs new `budgets` table + migration + dashboard surface (~2× the size of projection).
   - **Recurring rule suggestions** — pure analyzer; reduces data-entry friction; no schema (~half the size of projection).
   - **Anomaly detection (Phase 2)** — fills the `## 8. Anomalies` placeholder in exports + a dashboard surface.

See `docs/planning/TASKS.md` for the full backlog. `docs/deployment/VERCEL.md` already covers the deploy sequence that just ran.

## Known Issues

- **Balance projection can count logged recurring expenses twice.** The 30-day baseline already contains a logged rule, but `projectBalance` removes only one day's share when the rule fires, so most of the amount is subtracted again and the zero date can be too early. Left unchanged; the what-if simulator inherits it so that it matches the dashboard.
- **`includeInBurn` and currency are ignored by the dashboard burn and runway.** Every account's spending counts, and different currencies are added as if they were one.
- **F008 ownership migration uses nullable `user_id` at the physical SQLite layer.** libSQL cannot safely `ALTER TABLE ADD COLUMN user_id TEXT NOT NULL` on populated tables without a table rebuild. The app schema/types treat `userId` as required, migrations backfill existing rows, and `ensureFounderUser()` backfills any remaining null founder rows. A future strictness pass can rebuild tables to enforce DB-level NOT NULL.
- **No drag-to-reorder.**
- **Anomaly / behavioral sections in exports are placeholders** ("No findings"). Real detection is Phase 2/3 per spec.
- **Export pipeline fetches ALL transactions** to compute runway against full history. Move to a SQL aggregate if `BUDGETS.md` thresholds tighten.
- **Dexie `useTransactions` hook filters in JS** after full table fetch — fine for personal-scale data but not indexed. Phase 2: add Dexie compound indexes for date range.
- **Theme system preference live-update missing** — if the user changes their OS theme preference while the app is open with `theme=system`, the UI won't update until next navigation. Phase 2: add `matchMedia` listener in `ThemeSync`.
- **Projection chart fetches ALL transactions** alongside the dashboard pipeline (separate `loadProjection` call rather than one shared fetch). Acceptable at MVP scale; consolidate when the SQL-aggregate balance migration lands.
- **Native date picker popup is still browser chrome** — `color-scheme: dark` makes it readable but the typography and rounding don't match Paper & Ink. A custom popup needs `react-day-picker` (~7kb dep) + Popover + Calendar primitives. Not blocking; flagged as polish.
- **Projection baseline ignores trend direction** — uses a flat 30-day average for the baseline net. If burn is accelerating or income is dropping, the curve underestimates the slope. Worth revisiting if it bites in practice.
- **Bundle figures below are pre-Session 19.** Refresh from the next local `npm run build` or copy from a Vercel deploy log when convenient.

## Bundle (current)

From `npm run build` on 2026-05-23 (post desktop redesign polish):

```
/                          3.13 kB - 191 kB First Load JS
/accounts                  5.76 kB - 145 kB First Load JS
/categories                8.17 kB - 148 kB First Load JS
/dashboard                 3.57 kB - 120 kB First Load JS
/exports                   5.38 kB - 135 kB First Load JS
/recurring                 6.53 kB - 177 kB First Load JS
/settings                  3.95 kB - 134 kB First Load JS
/transactions              4.98 kB - 177 kB First Load JS
/transactions/[id]/edit    3.02 kB - 179 kB First Load JS
/api/health                122 B   - 105 kB
```
