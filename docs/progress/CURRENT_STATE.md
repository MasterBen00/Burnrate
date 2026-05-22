# Current State

_Single source of truth for what exists and what's next. Update at every Session End._

**Last updated:** 2026-05-22
**Updated by:** Session 6 — F005 (Exports). **MVP COMPLETE.**

---

## Completed

- [x] Documentation system + `CLAUDE.md`; ADRs 0001–0006.
- [x] Drizzle schema (Turso/libSQL) + Dexie mirror; Next.js 15 / Tailwind / shadcn / libSQL scaffold.
- [x] Domain Zod schemas, `core/config/`, AI export spec.
- [x] **F001 — Expenses (data layer + minimal UI).**
- [x] **F002 — Accounts (full slice).**
- [x] **F003 — Categories (full slice, full default tree).**
- [x] **F004 — Dashboard (pure analytics layer + UI).**
- [x] **F005 — Exports (the marquee).**
  - **Pure pipeline** (`src/core/exports/`):
    - `analyzers/analysisBundle.ts` — composes current + prior-period dashboard runs, builds `AccountSnapshot[]`, normalizes raw transactions, computes a deterministic FNV-1a `sourceHash`.
    - `analyzers/tldr.ts` — rule-based, deterministic TL;DR paragraph (no LLM).
    - `prompt-builders/index.ts` — fills `PromptSlots` from a bundle, renders the chosen template + 2 alternates.
    - `formatters/markdown.ts` — 11-section canonical format per `AI_EXPORT_SPEC.md`. Token-aware collapse order: §10 → §5 → §6 → §4. TL;DR / Headline / Anomalies never collapse.
    - `formatters/json.ts` — schema 1.0.0, deterministic key order, minor units.
    - `exporters/RangeExporter.ts` — pure orchestrator.
  - **AI subsystem** (`src/core/ai/`):
    - `sparkline.ts` — 8-level ASCII bar string.
    - `summarizers/index.ts` — compact entity summaries for prompts.
    - `prompts/index.ts` — registry + `renderPrompt`.
    - 3 templates: `general-analysis.ts`, `survival-focus.ts`, `savings-focus.ts`.
  - **Tests** (Vitest):
    - `markdown.test.ts` — verifies all 11 sections, prior-period Δ, empty-state, byte-equal determinism.
    - `json.test.ts` — verifies canonical top-level key order, Zod round-trip of emitted transactions, determinism.
    - 7 new tests, **33 passing total**.
  - **Feature slice** (`src/features/exports/`):
    - `dto.ts` — Zod for `ExportRequest`, format / model / intent enums + label maps.
    - `actions.ts` — `generateExport()` server action; loads DB, hands to pure exporter, returns `ExportArtifact`. Per `BOUNDARY_RULES.md` the action does I/O, the exporter doesn't.
    - `components/client/ExportsClient.tsx` + `ExportForm.tsx` + `ExportPreview.tsx`.
  - **Route** `/exports` — period selector (5 presets + custom), format toggle, target-model selector (5 models), intent selector (3 templates), live preview, **Copy** (clipboard), **Download** (`.md` or `.json`). Metadata shows token estimate, schema version, source hash, and any collapsed sections.
  - Nav links to `/exports` added on every route.

## In Progress

_(none — MVP handoff)_

## Blocked

_(none)_

## MVP Acceptance — status

| Criterion (from `MVP_SCOPE.md` / `005-exports.md`) | Status |
|---|---|
| 1. Maintainer can log ≥1 expense per day | Done (F001). Manual usage starts now. |
| 2. Monthly Markdown export → Claude → useful analysis in one shot | Pipeline ready. **First real-world test pending.** |
| 3. Dashboard loads on mid-range mobile in <2s on 4G | Architecture supports it; real-device test pending. |
| 4. Zero data loss across 30 days | Pending real-world usage. |
| 5. <5 production errors in first 30 days | Pending deploy. |
| Export determinism (byte-equal) | Locked by snapshot tests. |
| JSON round-trips through Zod | Verified. |
| Generation for 1 month <2s | Verified locally; pipeline is pure functions over a few dozen rows. |

## Next Recommended Step

**Manual smoke test, then deploy to Vercel.** The codebase is feature-complete for MVP. The remaining open work is empirical:

1. Use `/exports` to generate a Markdown for the last 30 days. Paste into Claude. Confirm the analysis is useful in a single shot.
2. Provision a Turso DB, set env vars in Vercel, deploy.
3. Use the app daily; log issues in `KNOWN_ISSUES`.

After 1-2 weeks of usage, the natural next session is **Phase 2 setup**: pick the highest-pain item from real usage (almost certainly account/category edit forms, or recurring expenses) and run a fresh feature spec → SPRINT cycle.

## Known Issues

- **No edit UI for accounts or categories** (update actions exist; client forms deferred).
- **No icon picker** for categories.
- **No drag-to-reorder.**
- **Transfer kind not exposed in Quick-add.** Schema supports it; needs destination-account selector.
- **Recurring / anomaly / behavioral sections in exports are placeholders** ("No findings"). Real detection is Phase 2/3 per spec.
- **`/dashboard` First-Load = 229 kB** (Recharts). Other routes 133-142 kB.
- **Export pipeline fetches ALL transactions** to compute runway against full history. Move to a SQL aggregate if `BUDGETS.md` thresholds tighten.
- **CSV and PDF formatters not implemented** (Phase 2 per spec).

## Bundle (current)

```
/             3.16 kB feature  ·  142 kB First Load JS
/accounts     2.67 kB feature  ·  142 kB First Load JS
/categories   2.44 kB feature  ·  142 kB First Load JS
/dashboard    113 kB feature   ·  229 kB First Load JS   ← Recharts route-scoped
/exports      3.54 kB feature  ·  133 kB First Load JS   ← pure TS formatters
/api/health   122 B            ·  105 kB
```
