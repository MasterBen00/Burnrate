# Tasks (living kanban)

Move items between sections as state changes. Newest at the top within each section.

---

## Backlog (F008 multi-user/auth is next)

- [ ] **NEXT: F008 deploy/invite verification** - configure real production auth env vars, verify Resend sender/domain, run Turso backup/restore on staging, deploy, and complete maintainer + trusted invitee smoke for signup, isolation, account export, and weekly digest.
- [ ] **F008 strict DB ownership constraints** - after production backfill is verified, rebuild user-data tables so `user_id` is physically `NOT NULL` in SQLite/libSQL instead of enforced by app schema/backfill discipline.
- [x] **F008 Phase 1 - auth foundation** - read `docs/features/008-multi-user.md` and `docs/decisions/adr/0009-better-auth-multi-user.md`; install/configure Better Auth + Resend; create auth tables; seed maintainer admin user; add `/login`, `/signup` redirect, `/api/auth/*`, `requireUser()`, and middleware route gating. Preserve current single-user behavior after login.
  - [x] **F008-01 - Dependency and env scaffold**
  - [x] **F008-02 - Auth database schema**
  - [x] **F008-03 - Founder/admin seed path**
  - [x] **F008-04 - Better Auth server/client wiring**
  - [x] **F008-05 - Session helpers**
  - [x] **F008-06 - Login and signup surfaces**
  - [x] **F008-07 - Route gating middleware**
  - [x] **F008-08 - App shell session awareness**
  - [x] **F008-09 - Phase 1 verification**
- [x] **F008 Phase 2 - data isolation** - add `userId` columns + backfill maintainer data + composite indexes; update domain Zod schemas; scope every query/action by session-derived userId; add ownership checks; namespace Dexie per user; test cross-user isolation.
- [x] **F008 Phase 3 - public account/legal surfaces** - `/account`, download all my data, sign out everywhere, delete account cascade, footer links, `/legal/privacy`, `/legal/terms`, Settings privacy copy update.
- [x] **F008 Phase 4 - admin** - `/admin` role-gated dashboard with user counts, last activity, row counts, revoke sessions, promote/demote role; no "view user data" capability.
- [x] **F008 Phase 5 - hardening** - verified Resend sender, magic-link rate limits, log audit for user-data leakage, backup/restore drill, maintainer + trusted invitee smoke test.

- [ ] **Parallel: one week of real-use, then triage** - log transactions daily through ~2026-05-31; watch Vercel logs for errors; file anything noisy under `CURRENT_STATE.md > Known Issues`. This is background observation while F008 is active, not the next build step.
- [ ] **Weekly digest smoke test** — at end of week one, generate `weekly-digest` (or full Markdown export) for the period, paste into Claude/ChatGPT, verify the analysis is genuinely useful in one shot. This is the marquee criterion 2 acceptance test.
- [ ] **Refresh bundle figures** — copy `/route firstLoadJs` numbers from a Vercel deploy log into `CURRENT_STATE.md > Bundle (current)`. Numbers there are pre-Session 19.
- [ ] **F005-chunking** - When token estimate exceeds the hard limit even after collapse, return `ExportArtifact[]` with a shared Global Summary per chunk.
- [ ] **More tests** - `runway`, `savingsRate`, `categoryBreakdown`, `topTransactions`, `priorPeriodOf`, `tldr` (round out analytics + export coverage).
- [ ] **Balance SQL aggregate** - replace in-JS `computeBalances` fetch with a SQL aggregate query. Also consolidates the projection's separate `loadProjection` fetch.
- [ ] **Custom date popup** - swap native `<input type="date">` for a `react-day-picker` + Popover + Calendar primitive so the picker chrome matches Paper & Ink. Affects 6 call sites: PeriodSelector, ExportForm, QuickAddForm, AddRuleForm, RuleCard, TransactionFilters.
- [ ] **Projection recurring double count** - `projectBalance` should offset a rule's whole share of the baseline, not one day's. Also decide whether burn should honour `includeInBurn` and separate currencies.
- [ ] **Projection trend baseline** - improve `loadProjection`'s baseline to detect acceleration / deceleration instead of flat 30-day mean. Worth doing if the flat-line model misleads in practice.
- [ ] **Theme system live-update** - `matchMedia` listener in `ThemeSync` so OS theme changes apply without navigation.
- [ ] **Projection on mobile** - verify the chart renders cleanly at 375px; tick density and zero-cross label position may need adjustment.

## In Progress

_(empty)_

## Blocked

_(empty)_

## Done

- [x] 2026-12-23 - **What-if runway simulator** — `/dashboard/what-if` compares current and new runway for temporary spending cuts and income or expense changes.

- [x] 2026-12-19 - **Public statement preview** — Signed-out visitors can preview a fictional CSV with one row that matches a simulated existing transaction.

- [x] 2026-12-05 — Bank-statement CSV previews, atomic import, batch undo, and filtered mobile transaction history.

- [x] 2026-06-01 - **Onboarding tour redesign** — replaced the 5 text-only slides with a 7-slide plain-language visual-on-top explainer (welcome · accounts · log a spend · needs-vs-wants · burn rate/runway with worked example · toolkit map · BYO-AI + privacy). New `onboarding-visuals.tsx`, reworked slides model + dialog (progress dots, example callouts, `max-w-xl`). Pure UI, no schema/deps. Spec `docs/superpowers/specs/2026-06-01-onboarding-tour-redesign-design.md`. 4 render tests. typecheck/lint/test(194)/build pass.
- [x] 2026-06-01 - **Weekly digest opt-in + HTML email** — `users.weekly_digest_enabled` (migration 0006, default ON) with an Account → Notifications toggle; cron filters recipients by it. Digest now rendered to styled HTML via `marked` (`renderWeeklyDigestEmail`) instead of raw markdown. Also fixed `AddGoalForm` "Track via account" label wrapping.
- [x] 2026-05-25 - **F012 Bill reminders** — Pure `upcomingBills(rules, nowIso, horizonDays)` analyzer in `src/core/analytics/metrics/upcomingBills.ts` projects each expense rule's next fire(s) across a configurable horizon (default 30 days). Honors pause/end dates, start dates inside the horizon, and short-month day-of-month clamping (a "31st" rule fires Feb 28). New `UpcomingBillsTile` server component on `/dashboard` shows up to 8 fires with relative ("Today", "Tomorrow", "In 3 days") and short date labels. Same analyzer feeds the weekly digest's new "Coming up next 7 days" section. 14 Vitest cases.
- [x] 2026-05-25 - **F013 Budget alerts in weekly digest** — `formatWeeklyDigest` now accepts an optional `DigestExtras` containing `budgetAlerts` and `upcomingBills`. The cron route computes per-user budget progress via `listBudgetsWithSpend` + `budgetProgress` and passes flagged (`warning`/`exceeded`) categories. Digest body gains a "Budget alerts" table sorted by % of cap descending, with 🚨/⚠️ status glyphs, spent/cap, and days remaining in the month. Empty when no flags. Bills section similarly empty when nothing in the next 7 days.
- [x] 2026-05-25 - **F010 Anomaly dashboard surface** — `AnomaliesTile` server component on `/dashboard` renders the existing `computeAnomalies` findings (spikes ≥3× rolling 30-day median, unfamiliar payees with no token overlap in 90 days). Section 8 of the markdown export was already populated by `bundle.anomalies`; this pass completes the loop by surfacing the same findings interactively. Hides when zero findings.
- [x] 2026-05-25 - **F011 Recurring rule suggestions** — Pure `suggestRecurringRules` analyzer in `src/core/analytics/metrics/recurringSuggestions.ts`. Groups categorized expense/income transactions, requires ≥3 occurrences in a 180-day lookback with monthly-or-weekly cadence regularity ≥70% and amount CoV ≤30%. Suppresses categories already covered by an active rule. Surfaced as `RecurringSuggestionsList` above existing rules on `/recurring`; each suggestion exposes a one-click "Create rule" that posts to the existing `createRecurringRule` action with median amount + most-common account. 14 Vitest cases covering threshold, monthly + weekly detection, variance cutoff, irregular cadence rejection, rule suppression, paused-rule edge, sourceRuleId filter, uncategorized filter, ranking, determinism, lookback window, typical-day computation, mode account.
- [x] 2026-05-25 - **F009 Category budgets** — `/budgets` route with add/edit/remove and progress bars sorted by % of cap; NavBar link; dashboard `BudgetEnvelopes` empty-state CTA + Manage link; pure `budgetProgress` analyzer with status thresholds (≥75% with a week left → warn, ≥90% → warn, >100% → exceeded); 12 new Vitest cases; feature spec `docs/features/009-budgets.md`. Schema unchanged — `budgets` table already existed from migration 0004.
- [x] 2026-05-24 - **Production deploy** — Vercel + Turso. Branch merged to `master`, env vars set (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`), `drizzle-kit migrate` ran clean against the prod DB, all 10 routes smoke-tested live. Burnrate is now serving the maintainer in production. MVP criteria 4 (zero data loss) and 5 (<5 prod errors) observation clocks started today, end 2026-06-23.
- [x] 2026-05-24 - **Forward balance projection (F007)** - Pure `projectBalance` analyzer with baseline net + recurring fire offset model; `loadProjection` query; `ProjectionChart` Recharts island under the runway hero; zero-cross marker + verdict subtitle; 10 Vitest cases passing. ADR 0008 + feature spec `007-projection.md`.
- [x] 2026-05-24 - **Weekly digest export** - New `weekly-digest` format on F005. Pure markdown formatter with TL;DR, runway delta, top-5 categories with prior-week Δ, notable transactions, recurring fires, daily net sparkline, "Ask your AI" prompt block. `/exports` auto-snaps to Week period and hides model/intent toggles. `AI_EXPORT_SPEC.md` updated.
- [x] 2026-05-24 - **Session 19 design polish** - Sparklines on KPI cards, top-tx magnitude bars, first-run welcome on Home, Accounts header stats, Settings Data & Privacy card, Quick Add success microinteraction, savings-rate overflow guard, dashboard custom-range crash fix, native date input dark mode, cashflow Y-axis compact ticks, survival-mode badge tone, top-transactions hierarchy, NatureBadge primitive, donut hover improvements, mobile recent-transactions card layout, mobile period selector scroll, NavBar hamburger visibility.
- [x] 2026-05-23 - **Desktop visual redesign** - Reworked the app toward the provided Paper & Ink desktop reference with warm tokens, grouped pill navigation, matching favicon, wider page layouts, a runway dashboard hero with safety states, and restyled cards/forms/tables. Verification: typecheck, lint, build, 87 Vitest tests, and primary route smoke checks pass.
- [x] 2026-05-23 - **F006 recurring rules** - Added `/recurring` CRUD + pause/resume, Quick-add/edit `sourceRuleId` stamping, pure recurring analyzer, `recurringRatio`, and populated Markdown/JSON/PDF recurring exports. Verification: typecheck, lint, 82 Vitest tests, production build pass.
- [x] 2026-05-23 - **Pre-deploy polish** - Wired Settings `defaultAccountId` into `QuickAddForm`, added curated category icon picker/display, and dynamically split dashboard charts. `/dashboard` First Load dropped from 229 kB to 119 kB. Verification: typecheck, lint, 55 Vitest tests, production build pass.
- [x] 2026-05-23 - **F005-csv/pdf** - Added CSV spreadsheet, PDF full report, and PDF summary export formats; wired `mimeType`, async `RangeExporter`, UI format selector/download handling, React PDF documents, and CSV tests. Verification: typecheck, 55 Vitest tests, production build pass.
- [x] 2026-05-23 - **Offline writes** — `enqueueCreate/Update/Delete` optimistic mutations to Dexie + outbox. `flusher.ts` serial retry loop (exponential backoff, 5 max attempts, parks failures). `FlushProvider` + `OutboxBadge` in layout. `applyOutboxCreate` idempotent server action. `QuickAddForm` + `DeleteTransactionButton` use enqueue functions. 14 new tests (8 offline + 6 flusher). 47 total passing.
- [x] 2026-05-22 - **Pre-deploy feature set** — Transaction Edit (`/transactions/[id]/edit`), Transaction History (`/transactions` with filters + pagination), Settings page + Zustand persist store + theme (light/dark/system via `.dark` CSS class), Dexie read-cache full sync on init + write-through invalidation, shared `NavBar` on all pages. Branch: `feat/pre-deploy-complete`. Build: tsc clean, 33 tests pass.
- [x] 2026-05-22 - **Transfer UI** - Quick-add now supports `transfer` with source/destination account selectors and same-account validation.
- [x] 2026-05-22 - **F003-edit-ui** - Inline rename / change-nature / recolor / reparent form for categories on `/categories`.
- [x] 2026-05-22 - **F002-edit-ui** - Inline rename / change-type form for accounts on `/accounts`.
- [x] 2026-05-22 - **F005-5** - `/exports` Center UI with form, preview, copy + download, model + intent selectors.
- [x] 2026-05-22 - **F005-4** - Three prompt templates (general, survival-focus, savings-focus) + registry + slot-fill builder.
- [x] 2026-05-22 - **F005-3** - JSON formatter with canonical key order, schema 1.0.0, Zod-validated.
- [x] 2026-05-22 - **F005-2** - Markdown formatter producing 11 canonical sections with token-aware collapse.
- [x] 2026-05-22 - **F005-1** - Export pipeline scaffolding: `RangeExporter`, `analysisBundle`, `tldr`, `prompt-builders`.
- [x] 2026-05-22 - **F005-6** - Prior-period comparison: composer runs the dashboard pipeline twice and the markdown formatter emits delta columns.
- [x] 2026-05-22 - **AI subsystem** - `core/ai/sparkline.ts`, `core/ai/summarizers/`, `core/ai/prompts/` registry.
- [x] 2026-05-22 - **F004-4** - Recharts cashflow line + category donut.
- [x] 2026-05-22 - **F004-3** - `dashboardPipeline.ts`.
- [x] 2026-05-22 - **F004-2** - Pure metric calculators + 26 Vitest tests.
- [x] 2026-05-22 - **F004-1** - `/dashboard` route with period selector + KPI cards.
- [x] 2026-05-22 - **Vitest setup** + `core/lib/periods.ts` + `DateRange` promotion + `computeBalance` promotion.
- [x] 2026-05-22 - **F003-1/-2/-3** - Categories slice + default tree + Quick-add selector.
- [x] 2026-05-22 - **`core/lib/errors.ts`** - error taxonomy.
- [x] 2026-05-22 - **F002-1/-2/-3** - Accounts CRUD + default seed + Quick-add selector.
- [x] 2026-05-22 - **F001-1/-2/-3** - Transactions CRUD, Quick-add form, recent list.
- [x] 2026-05-22 - **F000** - Scaffold + documentation system.
