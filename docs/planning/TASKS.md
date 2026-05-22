# Tasks (living kanban)

Move items between sections as state changes. Newest at the top within each section.

---

## Backlog (post-MVP — pick from real-world usage)

- [ ] **Smoke test** — generate a Markdown export for last 30 days, paste into Claude, verify the analysis is useful in one shot. Update `KNOWN_ISSUES` if anything is missing.
- [ ] **Provision Turso + Vercel deploy** — see `docs/deployment/VERCEL.md`.
- [ ] **F001-4** — Dexie cache + outbox (deferred from MVP; sync engine groundwork).
- [ ] **F002-edit-ui** — Rename / change-type form for accounts.
- [ ] **F003-edit-ui** — Rename / change-nature / recolor / reparent form for categories.
- [ ] **F003-icon-picker** — Curated icon picker + color palette for categories.
- [ ] **F004-bundle-tighten** — `/dashboard` First-Load is 229 kB. Evaluate `next/dynamic({ ssr: false })` for charts or a lighter chart lib.
- [ ] **F005-csv** — CSV formatter (per spec, deferred to Phase 2).
- [ ] **F005-pdf** — React PDF formatter behind dynamic import.
- [ ] **F005-chunking** — When token estimate exceeds the hard limit even after collapse, return `ExportArtifact[]` with a shared Global Summary per chunk.
- [ ] **More tests** — `runway`, `savingsRate`, `categoryBreakdown`, `topTransactions`, `priorPeriodOf`, `tldr` (round out analytics + export coverage).
- [ ] **Transfer UI** — expose `transfer` kind in Quick-add.
- [ ] **Balance SQL aggregate** — replace in-JS `computeBalances` fetch with a SQL aggregate query.
- [ ] **Recurring detection** (Phase 2) — `RecurringDetector` analyzer; replace section 7 placeholder.
- [ ] **Anomaly detection** (Phase 2) — `AnomalyDetector` analyzer; replace section 8 placeholder.

## In Progress

_(empty)_

## Blocked

_(empty)_

## Done

- [x] 2026-05-22 — **F005-5** — `/exports` Center UI with form, preview, copy + download, model + intent selectors.
- [x] 2026-05-22 — **F005-4** — Three prompt templates (general, survival-focus, savings-focus) + registry + slot-fill builder.
- [x] 2026-05-22 — **F005-3** — JSON formatter with canonical key order, schema 1.0.0, Zod-validated.
- [x] 2026-05-22 — **F005-2** — Markdown formatter producing 11 canonical sections with token-aware collapse.
- [x] 2026-05-22 — **F005-1** — Export pipeline scaffolding: `RangeExporter`, `analysisBundle`, `tldr`, `prompt-builders`.
- [x] 2026-05-22 — **F005-6** — Prior-period comparison: composer runs the dashboard pipeline twice and the markdown formatter emits Δ columns.
- [x] 2026-05-22 — **AI subsystem** — `core/ai/sparkline.ts`, `core/ai/summarizers/`, `core/ai/prompts/` registry.
- [x] 2026-05-22 — **F004-4** — Recharts cashflow line + category donut.
- [x] 2026-05-22 — **F004-3** — `dashboardPipeline.ts`.
- [x] 2026-05-22 — **F004-2** — Pure metric calculators + 26 Vitest tests.
- [x] 2026-05-22 — **F004-1** — `/dashboard` route with period selector + KPI cards.
- [x] 2026-05-22 — **Vitest setup** + `core/lib/periods.ts` + `DateRange` promotion + `computeBalance` promotion.
- [x] 2026-05-22 — **F003-1/-2/-3** — Categories slice + default tree + Quick-add selector.
- [x] 2026-05-22 — **`core/lib/errors.ts`** — error taxonomy.
- [x] 2026-05-22 — **F002-1/-2/-3** — Accounts CRUD + default seed + Quick-add selector.
- [x] 2026-05-22 — **F001-1/-2/-3** — Transactions CRUD, Quick-add form, recent list.
- [x] 2026-05-22 — **F000** — Scaffold + documentation system.
