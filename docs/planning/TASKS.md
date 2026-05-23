# Tasks (living kanban)

Move items between sections as state changes. Newest at the top within each section.

---

## Backlog (post-deploy - pick from real-world usage)

- [ ] **🚀 NEXT: Provision Turso + Vercel deploy** — commit `feat/pre-deploy-complete`, merge, provision Turso prod DB, run migration, create Vercel project with env vars. See `docs/deployment/VERCEL.md`.
- [ ] **Smoke test** — generate a Markdown export for last 30 days, paste into Claude/ChatGPT, verify the analysis is useful in one shot. Update `KNOWN_ISSUES` if anything is missing.
- [ ] **F005-chunking** - When token estimate exceeds the hard limit even after collapse, return `ExportArtifact[]` with a shared Global Summary per chunk.
- [ ] **More tests** - `runway`, `savingsRate`, `categoryBreakdown`, `topTransactions`, `priorPeriodOf`, `tldr` (round out analytics + export coverage).
- [ ] **Balance SQL aggregate** - replace in-JS `computeBalances` fetch with a SQL aggregate query.
- [ ] **Anomaly detection** (Phase 2) - `AnomalyDetector` analyzer; replace section 8 placeholder.

## In Progress

_(empty)_

## Blocked

_(empty)_

## Done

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
