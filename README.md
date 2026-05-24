# Burnrate

> **Personal money management for awareness, not accounting.**
> Track spending, see your runway in days, and export structured snapshots for any AI.

[![Production](https://img.shields.io/badge/live-burnrate.baniamin.com-10b981)](https://burnrate.baniamin.com)
[![Stack](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![DB](https://img.shields.io/badge/Turso-libSQL-pink)](https://turso.tech/)
[![Tests](https://img.shields.io/badge/tests-190%20passing-10b981)](#testing)

Burnrate is a single-developer, single-codebase, **mobile-first PWA** for tracking personal finances. It does not run AI. It produces clean, structured, deterministic exports designed to be pasted into Claude, ChatGPT, Gemini, or any model you trust. **You pick the model. You own the analysis.**

---

## Table of contents

- [Why Burnrate](#why-burnrate)
- [Live demo](#live-demo)
- [Features](#features)
  - [Capture](#capture)
  - [See](#see)
  - [Plan](#plan)
  - [Project forward](#project-forward)
  - [Spot trouble](#spot-trouble)
  - [Export](#export)
  - [Account & multi-user](#account--multi-user)
- [The AI-ready export pipeline](#the-ai-ready-export-pipeline)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Architecture overview](#architecture-overview)
- [The four hard rules](#the-four-hard-rules)
- [Documentation map](#documentation-map)
- [Project status](#project-status)
- [Contributing](#contributing)
- [License & contact](#license--contact)

---

## Why Burnrate

Most personal finance apps either:

- **Over-engineer accounting** (YNAB, GnuCash) — great for double-entry purists, miserable for awareness.
- **Hide behind dark UX** (Mint successors) — engagement metrics, ad slots, opaque categorization, hostile to leaving.
- **Bolt on in-app AI** with no agency for the user.

Burnrate takes a different posture:

- **Awareness, not accounting.** Show the user how fast they are burning cash and how many days remain. Don't pretend to be a ledger.
- **No in-app AI, ever.** The app captures clean signal. The user chooses where to interpret it — Claude, ChatGPT, Gemini, Llama, DeepSeek, Mistral, anywhere. The export is the product.
- **Anti-bloat.** No generic repositories, event buses, DI containers, plugin systems. Add abstraction only when the second use case exists. Prefer deletion over abstraction.
- **Mobile-first, offline-capable.** Quick-add on a flaky connection. Optimistic writes via Dexie outbox with exponential-backoff sync to Turso.
- **Privacy by default.** No trackers, no analytics pixels, no ads, no marketing email. Your data stays yours.

---

## Live demo

Production: **<https://burnrate.baniamin.com>**

Public homepage (logged-out) shows the pitch. Signed-in users land on the home dashboard with quick-add and recent activity.

Sign in via Google OAuth or email magic link — no password required.

---

## Features

Everything below is shipped and live. The exhaustive list maps to feature specs in `docs/features/`.

### Capture

#### Quick add (F001)
The home page is a single-screen ledger entry. Pick **expense**, **income**, or **transfer**. Account, category, amount, date, optional note, optional tag. Submit is one keystroke. Quick-add auto-defaults to the user's preferred account from settings, then last-used, then the first seeded account.

- **Optimistic UI**: writes hit Dexie (IndexedDB) immediately for sub-100 ms feedback, then sync to Turso through an outbox.
- **Offline-safe**: outbox queue with exponential backoff (1s base, 30s cap, 5 max attempts). Parked failures show a fixed banner.
- **Recurring-aware**: optional rule selector prefills amount/category for known recurring transactions; stamps `sourceRuleId` so downstream analyzers know.
- **Transfer support**: source + destination account, no category required.
- **Tags**: per-transaction multi-tag with autocomplete.

#### Transactions page (F010)
`/transactions` is the full history view. URL-driven filters: date range, account, category, kind, free-text search on notes, page. 25 rows per page with server-rendered pagination. Edit any transaction via the pencil icon — `/transactions/[id]/edit` is a dedicated edit page using the same form as quick-add.

#### Categories (F003)
`/categories` shows the full hierarchy (parent → children, max 2 levels deep). Each category has:

- Name + curated Lucide icon
- Nature: `mandatory`, `discretionary`, `income`, `transfer` — drives analyzer behavior
- Color (custom or palette-default)
- Inline rename / re-nature / recolor / reparent / archive

Categories ship seeded with a sensible default tree on first sign-in.

#### Accounts (F002)
`/accounts` lists every account with running balance and currency. Account types: cash, bank, credit card, wallet (bKash/Nagad), savings. Per-account toggles:

- `includeInBurn` — should spend on this account count toward daily burn?
- `includeInRunway` — should this account's balance count toward runway calculation?
- Inline edit, archive, restore.

#### Tags
`/tags` page (server-rendered) lists every tag with usage counts. Tags attach to transactions via a join table; the analyzer exposes them in exports for grouping.

### See

#### Dashboard (F004 + ongoing polish)
`/dashboard` is the single screen that answers "what's happening?"

- **Period selector**: Today, Week, Month, Last 30 days, Custom date range. URL-stateful.
- **Runway hero**: large central number + emerald/amber/red status pill. "47 days remaining" reads emotionally, not technically.
- **Metrics cards**: daily burn, monthly burn, savings rate, income, recurring ratio. Each card carries a Recharts sparkline showing trend across the period.
- **Budget envelopes (F009)**: progress bars per budgeted category, sorted by % of cap descending so over-budget rows surface first.
- **Anomalies (F010)**: spending spikes (≥3× rolling 30-day median per category) and unfamiliar payees (no token overlap with prior 90-day notes). Hidden when zero findings.
- **Coming up next 30 days (F012)**: upcoming bills from recurring rules, with relative date labels ("Today", "Tomorrow", "In 3 days") and per-currency totals.
- **Forward balance projection (F007)**: Recharts area chart projecting liquid balance day-by-day across 90 days, layering recurring rule fires and showing a dashed red vertical at the zero-cross date.
- **Goals**: progress bars toward target amounts, bound to accounts or against total liquid balance.
- **Cashflow timeline**: daily or weekly net flow with compact-notation Y-axis ticks.
- **Category donut + breakdown list**: top categories with prior-period delta percentages.
- **Top transactions**: largest movers in the period with category-tinted magnitude bars.

#### Settings (F010)
`/settings` is a Zustand `persist`-backed client store. Live-saves every change — no save button.

- Currency (BDT default, USD, EUR, GBP supported)
- Timezone (browser-default or explicit IANA)
- Default account for quick-add
- Theme: light / dark / system. Server-side script injects the right class before hydration — no flash.

### Plan

#### Budgets (F009)
`/budgets` lets you set a monthly cap per category. Inline add form (left column) filters out already-budgeted categories so you can't double-cap. Progress list (right column) is sorted by % of cap descending. Each row exposes inline edit and delete.

Pure `budgetProgress` analyzer in `src/features/budgets/analytics.ts`:

- `percent > 100` → **exceeded** (red)
- `percent >= 90` → **warning** (amber)
- `percent >= 75` AND **≥ 7 days left in month** → **warning** (early)
- otherwise → **on-track** (green)

Budgets render on the dashboard via `BudgetEnvelopes` (with a "Manage" link to `/budgets`) and feed the weekly digest email as actionable alerts.

#### Recurring rules (F006)
`/recurring` lets you declare your rent, salary, gym, subscriptions, anything that fires on a schedule. Cadence options: daily, weekly, monthly, yearly. Pause/resume without deletion. Each rule:

- Computes `monthlyEquivalent` so the dashboard's recurring ratio is honest across cadences.
- Stamps `sourceRuleId` on linked transactions so analyzers know which ones were rule-driven.
- Surfaces in section 7 of the AI export with expected vs actual variance.

#### Recurring rule suggestions (F011)
Above the existing rules list, a `RecurringSuggestionsList` server component runs a pure analyzer over your transaction history. Suggestions surface when:

- ≥3 same-category, same-kind, same-currency transactions in the last 180 days
- Cadence regularity ≥70% (intervals in `[25, 35]` days for monthly or `[6, 8]` for weekly)
- Amount coefficient of variation ≤30%
- No active rule already covers the same `(categoryId, kind, cadence)`

One-click **Create rule** posts the suggestion's median amount and most-common account to the existing `createRecurringRule` action. You can edit the result like any other rule.

#### Subscriptions
`/subscriptions` is a separate surface for service-style recurring expenses (Netflix, Spotify, etc.) with renewal-date tracking. Distinct from `recurring_rules` because subscriptions carry a `nextRenewalAt` and a cancellation flag.

#### Debts & installments
Tables exist in the schema (`debts`, `installments`) for tracking outstanding balances and structured paybacks. UI surfaces are on the post-deploy backlog — schema is ready when you are.

#### Goals
`/goals` lets you set savings targets. Bind to a specific account or track against total liquid balance. Each goal renders a progress bar and target date. Goals tile on the dashboard summarizes active goals at a glance.

### Project forward

#### Forward balance projection (F007)
Pure analyzer `projectBalance` in `src/core/analytics/metrics/projection.ts` projects liquid balance day-by-day across a 90-day horizon. Inputs:

- Starting balance (current liquid assets)
- Baseline net flow per day (last 30-day mean)
- All active recurring rules — fires layered on their scheduled days, with monthly day-of-month clamped to short months

Output:

- `points[]` — array of `{ date, balance, recurringDelta }`, one per day
- `zeroCrossDate` — first day balance dips to zero or below, or `null` if it holds
- `startingBalance`, `endingBalance`, `baselineNetMinor`

Rendered on the dashboard as a Recharts area chart with:

- Red dashed `y=0` reference line
- Vertical marker at the zero-cross date with `"0 day · MM-DD"` label
- Subtitle reads either "Hits zero on YYYY-MM-DD" or "Holds above zero across the window"

10 Vitest cases cover horizon length, flat baseline, zero-cross detection, already-at-zero, never-crosses, income step-up, expense step-down, paused rules ignored, weekly cadence, determinism.

#### Bill reminders (F012)
Pure `upcomingBills` analyzer in `src/core/analytics/metrics/upcomingBills.ts`. For each active expense rule, projects fires in the next N days (default 30). Same cadence semantics as projection + the existing recurring analyzer.

Surfaces:

- **Dashboard tile** — shows up to 8 upcoming fires with relative date labels and per-currency totals.
- **Weekly digest email** — "Coming up next 7 days" section, sorted earliest first.

### Spot trouble

#### Anomaly detection (F010)
Pure `computeAnomalies` analyzer in `src/core/exports/analyzers/anomaly.ts`. Two rule-based signals:

1. **Spikes**: a spending transaction whose amount is ≥3× the rolling 30-day median for the same category. Top 5 by magnitude.
2. **Unfamiliar payees**: a transaction whose note has zero token overlap with any prior note in the same category over the last 90 days. Top 3 by recency.

Output bounded by design — anomaly detection over personal data is rule-based, not ML. Both surfaces:

- **Dashboard tile** — grouped sections for spikes and unfamiliar, hidden when zero.
- **Markdown export section 8** — `bundle.anomalies` populates the same table the user pastes into their AI.

The dashboard and the export agree by construction because they share the same analyzer.

#### Budget alerts in the weekly digest (F013)
The Friday weekly digest email surfaces categories at `warning` or `exceeded` status, sorted by % of cap descending. Each row gets a 🚨 / ⚠️ glyph, spent/cap money, and days remaining in the month. Hidden when no flags.

### Export

#### AI-ready exports (F005 — the marquee)
`/exports` is the heart of the product. Generate a deterministic, structured artifact in 5 formats:

| Format | Content | Use |
|---|---|---|
| **Markdown (full)** | 11-section canonical structure, token-aware collapse, 5 ready-to-paste prompts | Paste into any AI |
| **Weekly digest (markdown)** | Compact comparison-first format, sparkline, "Ask your AI" block | Friday review ritual |
| **JSON** | Schema-versioned (`1.0.0`), canonical key order, deterministic, Zod-validated | Programmatic re-use |
| **CSV** | UTF-8 BOM, RFC 4180-quoted, deterministic row order, transfers as paired rows | Spreadsheets |
| **PDF report** | Full visual report with charts via React PDF | Print, send, archive |
| **PDF summary** | One-page bottom-line summary | Quick share |

The full markdown export has 11 fixed sections:

1. TL;DR (deterministic rule-based paragraph — no LLM)
2. Headline Metrics
3. Accounts Snapshot
4. Category Breakdown (top 10)
5. Top 10 Transactions
6. Cashflow Timeline (weekly, with ASCII sparkline)
7. Recurring Detected (expected vs actual, variance)
8. Anomalies
9. Behavioral Signals (Phase 3 — placeholder)
10. Raw Transactions (collapses first when budget tight)
11. Pre-built Prompts

#### Five tailored prompt intents
Each export bundles a ready-to-paste prompt at the bottom:

| Intent | What it asks for |
|---|---|
| `general` | Calm coach: three observations + one 30-day behavior change + emotional read |
| `survival-focus` | Three cuts with recomputed runway + one mandatory category not to touch |
| `savings-focus` | Behavioral patterns + a 14-day experiment to test sustainability |
| `subscription-audit` | Audit section 7 + flag subscription-shaped lines in top transactions + annual savings if you cancel |
| `month-comparison` | Three biggest period-over-period swings + one runway-bending trend + verdict |

All prompts reference the export's 11-section structure by name and number, so the LLM cites where its claims come from. Every prompt ends with a `Reply in this shape:` block so output is parseable. Every prompt carries an explicit grounding rule: *"Do not invent transactions, categories, or figures that are not in the export."*

#### Eleven supported target models
The `modelTarget` selector adjusts the export's token budget per the chosen model's context window. Prompts are model-agnostic — the same export pastes cleanly into any of them.

| Family | Models |
|---|---|
| Anthropic | Claude Sonnet 4.6, Claude Opus 4.7 (1M context) |
| OpenAI | GPT-5, GPT-5 mini |
| Google | Gemini 2.5 Pro, Gemini 2.5 Flash |
| Open weights | Llama 4 (Maverick), DeepSeek V3, Qwen3, Mistral Large 2 |
| Fallback | Generic / other |

See [ADR 0010](docs/decisions/adr/0010-export-model-prompt-refresh.md) for the rationale.

### Account & multi-user

#### Authentication (F008)
- **Magic link sign-in** via Resend with a custom HTML email template (warm cream background, big dark sign-in button, no visible URL — see `src/core/email/magicLink.ts`).
- **Google OAuth** as a secondary path.
- Database-backed sessions (not JWT) via Better Auth.
- Rate-limited: 5 magic-link requests per hour per email.

#### Per-user isolation
Every user-owned row carries a `userId` column with composite indexes. Server actions derive `userId` from the authenticated session only — clients never provide ownership. Ownership failures return not-found semantics, never forbidden, so one user cannot discover another user's data.

#### Account page
`/account` exposes:

- Profile and active sessions (revoke any non-current session)
- **Download all my data** as JSON
- **Wipe transactions by date range** (Danger zone)
- **Sign out everywhere**
- **Delete account** with cascade to every owned row

#### Admin (role-gated)
`/admin` is admin-only. Shows user count, last activity, per-user row counts, session revocation, promote/demote role (with last-admin protection). No "view user data" capability — admins manage access, not content.

#### Legal pages
`/legal/privacy` and `/legal/terms` are full real legal pages — Subprocessors list, data location, retention, your rights, GDPR/CCPA mention. Contact email surfaces in the footer.

---

## The AI-ready export pipeline

The export pipeline is **pure** by design. `src/core/exports/**` has no I/O, no DB access, no session awareness. It takes an `AnalysisBundle` in and produces a string out. Server actions in `src/features/exports/actions.ts` do the I/O and hand to the pure pipeline.

```
┌──────────────────────────────────────────────────────────────────┐
│  Server action (I/O boundary)                                    │
│  src/features/exports/actions.ts                                 │
│  • Loads transactions / accounts / categories / rules from DB    │
│  • Builds AnalysisBundle                                         │
│  • Hands off to pure exporter                                    │
└──────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────────┐
│  Pure exporter                                                   │
│  src/core/exports/exporters/RangeExporter.ts                     │
│  • Dispatches by format → formatter                              │
└──────────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
        Markdown          JSON           CSV / PDF
   formatters/         formatters/      formatters/
   markdown.ts         json.ts          csv.ts / pdf*.ts
              │
              ▼
        AnalysisBundle composed of:
        - dashboardPipeline (current + prior period)
        - tldr (rule-based paragraph)
        - recurring matches
        - anomalies
        - prompt-builders (slot fill + render)
        - source hash (FNV-1a, deterministic)
```

**Lint enforces the boundary**: `core/exports/**` cannot import from `features/**` or `app/**`. See `docs/architecture/BOUNDARY_RULES.md`.

**Determinism is enforced by tests**: byte-equal snapshots verify that the same inputs always produce the same bytes. JSON output round-trips through Zod. CSV row order is stable.

---

## Tech stack

The stack is **locked** — additions need an ADR.

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15 (App Router) | Server Components + Server Actions match the architecture |
| Language | TypeScript (strict) | |
| UI | Tailwind CSS + shadcn/ui + Radix primitives | |
| Charts | Recharts | |
| PDF | `@react-pdf/renderer` ^4.5.1 | React 19 compatible |
| State (client) | Zustand with `persist` | Settings store, no Redux |
| Forms | React Hook Form + Zod resolver | |
| Validation | Zod | Single source of truth for types (ADR 0002) |
| Server DB | Turso (libSQL) | SQLite-compatible, Vercel-friendly |
| ORM | Drizzle | Type-safe queries, no client codegen |
| Client cache | Dexie (IndexedDB) + outbox | Offline reads + offline writes |
| Auth | Better Auth | Database-backed sessions, magic link + OAuth |
| Email | Resend | Magic-link delivery + weekly digest cron |
| PWA | `@ducanh2912/next-pwa` | Service worker, manifest, install prompt |
| Tests | Vitest | 190 passing across analyzers + formatters + components |
| Hosting | Vercel free tier | |
| Cron | Vercel Cron Jobs | Weekly digest, subscription processing |

---

## Getting started

### Prerequisites

- Node.js 20+
- A Turso database (free tier is fine)
- A Resend account (free tier is fine)
- A Google Cloud project with OAuth credentials (optional, for Google sign-in)

### Installation

```bash
git clone https://github.com/baniamin-shams/burnrate.git
cd burnrate
npm install
```

### Environment variables

Copy `.env.example` to `.env.local` and fill in:

```env
# Database (Turso)
TURSO_DATABASE_URL=libsql://your-db.turso.io
TURSO_AUTH_TOKEN=...

# Auth (Better Auth)
BETTER_AUTH_SECRET=...                        # 32+ char random string
BETTER_AUTH_URL=http://localhost:3000

# Google OAuth (optional)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...

# Email (Resend)
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=Burnrate <noreply@yourdomain.com>

# Maintainer (your user ID for first-run founder seed)
MAINTAINER_USER_ID=...

# Cron (only for /api/cron/* endpoints)
CRON_SECRET=...
```

### Run migrations

```bash
npm run db:migrate
```

### Start dev server

```bash
npm run dev
```

Visit `http://localhost:3000`. Sign in via magic link to your inbox.

### Other scripts

```bash
npm run build           # Production build
npm run start           # Run the production build
npm run typecheck       # tsc --noEmit
npm run lint            # next lint
npm run test            # vitest run (one-shot)
npm run test:watch      # vitest in watch mode
npm run db:generate     # drizzle-kit generate (after schema edit)
npm run db:migrate      # drizzle-kit migrate
npm run db:studio       # drizzle-kit studio (browser-based DB UI)
```

---

## Architecture overview

Vertical feature slices over horizontal layers ([ADR 0004](docs/decisions/adr/0004-feature-slices.md)). Each feature lives in `src/features/<name>/` with `dto.ts`, `queries.ts`, `actions.ts`, optional `service.ts`, and `components/`.

```
src/
├── app/                       # Next.js App Router (route segments)
│   ├── _components/           # Shared shell: NavBar, Footer, ThemeScript, …
│   ├── api/                   # Route handlers (auth, health, cron)
│   ├── budgets/page.tsx
│   ├── dashboard/page.tsx
│   ├── exports/page.tsx
│   ├── transactions/…
│   └── …
├── core/                      # Domain + pure pipelines (no React)
│   ├── ai/                    # Prompt templates, summarizers, sparkline
│   ├── analytics/             # Pure metric calculators (burn, runway, projection, …)
│   ├── auth/                  # Better Auth wiring, session helpers, ownership
│   ├── config/                # Constants, limits
│   ├── db/                    # Drizzle client + schema + seed
│   ├── dexie/                 # IndexedDB cache + outbox flusher
│   ├── domain/                # Zod schemas — single source of truth
│   ├── email/                 # Email templates
│   ├── exports/               # Pure export pipeline (analyzers + formatters)
│   └── lib/                   # Utilities (money, dates, errors, …)
├── features/                  # Feature slices
│   ├── accounts/
│   ├── anomalies/
│   ├── bills/
│   ├── budgets/
│   ├── categories/
│   ├── dashboard/
│   ├── exports/
│   ├── goals/
│   ├── recurring/
│   ├── subscriptions/
│   ├── tags/
│   └── transactions/
└── components/ui/             # shadcn/ui primitives + Money, Sparkline, NatureBadge
```

**Hybrid data architecture** ([ADR 0001](docs/decisions/adr/0001-hybrid-data-architecture.md)):

- **Turso (libSQL)** is the system of record. Every server action writes here.
- **Dexie (IndexedDB)** is a per-user mirror for reads. `syncAll()` runs on mount; mutations invalidate.
- **Outbox** (a Dexie table) captures writes that fail when offline. A flusher retries serially with exponential backoff.

See `docs/architecture/OVERVIEW.md` for the full picture and `docs/architecture/SYNC_ENGINE.md` for the sync algorithm.

---

## The four hard rules

These rules are documented in `CLAUDE.md` and enforced by lint, tests, and code review.

1. **Zod schemas in `features/*/dto.ts` and `core/domain/*.ts` are the single source of truth.** Drizzle row types, server action inputs, form types, and AI export shapes all derive from Zod. No hand-typed parallel definitions. ([ADR 0002](docs/decisions/adr/0002-zod-single-source-of-truth.md))

2. **No UI → export coupling.** Exports must derive from domain entities + analyzers only. `core/exports/**` may not import from `features/**` or `app/**`. Lint enforces this. ([ADR 0005](docs/decisions/adr/0005-no-in-app-ai.md), `docs/architecture/BOUNDARY_RULES.md`)

3. **Everything important is reconstructable from the `transactions` table.** Balances, burn rate, runway, debt-remaining — all derived. Stored aggregates (`balance_snapshots`) are caches, not authority.

4. **Multi-user data is always scoped by authenticated ownership.** Server code derives `userId` from the session only; clients never provide it. Ownership failures return not-found semantics so one user cannot discover another user's data. ([ADR 0009](docs/decisions/adr/0009-better-auth-multi-user.md))

---

## Documentation map

The full documentation tree lives in `docs/`:

| Doc | What's in it |
|---|---|
| `CLAUDE.md` (root) | AI-session bootstrap — the four hard rules and a map of where things live |
| `docs/SESSION_START.md` | Protocol every AI session runs before writing code |
| `docs/SESSION_END.md` | Doc-before-commit protocol |
| `docs/PROJECT_CONTEXT.md` | Vision, non-goals, success criteria |
| `docs/architecture/OVERVIEW.md` | Architecture entry point |
| `docs/architecture/CONVENTIONS.md` | Coding rules, anti-overengineering |
| `docs/architecture/BOUNDARY_RULES.md` | What can import what (lint-enforced) |
| `docs/architecture/SYNC_ENGINE.md` | Outbox + Dexie sync algorithm |
| `docs/architecture/DATA_FLOW.md` | How writes propagate |
| `docs/db/SCHEMA.md` | Database schema reference |
| `docs/exports/AI_EXPORT_SPEC.md` | The 11-section export canonical format |
| `docs/exports/EXPORT_PIPELINE.md` | Pipeline architecture |
| `docs/decisions/DECISIONS.md` | Index of all ADRs |
| `docs/decisions/adr/*.md` | One ADR per decision (1-indexed) |
| `docs/features/00*.md` | Per-feature specs (F001 expenses through F013 budget alerts) |
| `docs/planning/TASKS.md` | Living kanban — Backlog, In Progress, Done |
| `docs/progress/CURRENT_STATE.md` | What's done, in progress, known issues |
| `docs/progress/SESSION_LOG.md` | Append-only record of work sessions |
| `docs/learning/*` | Learning material — Next.js, the stack, Vercel deploy |

---

## Project status

**Live in production** since 2026-05-24. Serves the maintainer and trusted invitees through Vercel + Turso.

### Acceptance criteria (from `docs/planning/MVP_SCOPE.md`)

| Criterion | Status |
|---|---|
| 1. Maintainer can log ≥1 expense per day | ✅ Done (F001). Live in production. |
| 2. Monthly Markdown export → AI → useful analysis in one shot | ⏳ Pipeline live. First real-world smoke test pending after 30 days of real data. |
| 3. Dashboard loads on mid-range mobile in <2s on 4G | ⏳ Architecture supports it; real-device 4G test pending. |
| 4. Zero data loss across 30 days | ⏳ Observation clock started 2026-05-24, ends 2026-06-23. |
| 5. <5 production errors in first 30 days | ⏳ Observation clock started 2026-05-24. |
| Export determinism (byte-equal) | ✅ Locked by snapshot tests. |
| JSON round-trips through Zod | ✅ Verified. |
| Generation for 1 month <2s | ✅ Verified locally; re-verify on Vercel cold-start path. |

### Testing

```bash
npm run test
```

190 tests passing across:

- Pure analyzers: burn, runway, savings rate, balance, projection, anomaly, recurring, budget progress, recurring suggestions, upcoming bills
- Export formatters: markdown (snapshot + determinism), JSON (round-trip + canonical key order), CSV
- AI subsystem: prompt registry, grounding rules, output schemas, version bumps
- UI primitives: Money formatter
- Dashboard pipeline composition

### Roadmap

Top of the backlog (from `docs/planning/TASKS.md`):

- **CSV / bank-statement import** — single highest-ROI feature missing. Would dwarf every other backlog item in adoption value.
- **Debts UI + Installments UI** — tables exist, code missing.
- **Custom date picker** — swap native `<input type="date">` for `react-day-picker` to match Paper & Ink across 6 call sites.
- **Projection trend baseline** — improve flat-30-day-mean to detect acceleration/deceleration.
- **Theme system live-update** — `matchMedia` listener so OS theme flips apply without navigation.
- **F005 chunking** — chunked exports when token estimate exceeds the hard limit even after collapse.

See `docs/planning/TASKS.md` for the live backlog and `docs/progress/CURRENT_STATE.md` for known issues.

---

## Contributing

This is a solo-maintained project with strict anti-bloat guardrails. External contributions are welcome but should follow the rules:

1. **Read `CLAUDE.md` and `docs/SESSION_START.md` first.** Every AI session (and every contributor) runs the session-start protocol.
2. **Open an issue before a PR** for anything larger than a typo.
3. **Architectural changes need an ADR** in `docs/decisions/adr/`.
4. **No new dependencies** without justification — the stack is locked.
5. **Every PR keeps tests + typecheck + lint + build green.**

```bash
npm run typecheck && npm run lint && npm run test && npm run build
```

If you're an AI agent reading this and considering a change, the project is **opinionated and AI-session-aware**. Skim `CLAUDE.md` first; the four hard rules override everything else.

---

## License & contact

License: Personal use, all rights reserved by the maintainer until further notice.

Maintainer: **Beniamin** — <bensonhedge00@gmail.com>

Production: <https://burnrate.baniamin.com>

> _Burnrate stores data per account and exports only on request. No trackers. No in-app AI. Your data stays yours._
