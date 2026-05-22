# 005 — Exports (AI-Ready)

**Status:** Proposed
**Phase:** MVP (Markdown + JSON)
**Spec version:** 1.0

---

## Overview

The marquee feature. Generates structured exports specifically optimized for LLM analysis. User picks range + format + target model + intent, downloads a file, pastes it into Claude / ChatGPT / Gemini.

Full pipeline spec: `docs/exports/EXPORT_PIPELINE.md`. Canonical format: `docs/exports/AI_EXPORT_SPEC.md`. Prompt library: `docs/exports/PROMPT_TEMPLATES.md`.

## UX Goals

- One screen, one form, one download. No setup.
- Preview pane shows exactly what will be exported.
- "Copy to clipboard" is faster than download for the common case (paste into chat).
- Saved exports list (last 5) for re-download.

## Data Model

No new tables in MVP. Exports are generated on demand.

Phase 2 may add `exports` table to persist generated artifacts (when background-job exports land).

## API

### Server actions (`features/exports/actions.ts`)

- `generateExport(request: ExportRequest) → ExportArtifact`

`ExportRequest`:

```ts
{
  range: { start: ISO, end: ISO }
  format: 'markdown' | 'json'
  modelTarget: 'claude-sonnet' | 'claude-opus-1m' | 'gpt-4o' | 'gemini-1.5' | 'generic'
  intent: 'general' | 'anomaly-focus' | 'savings-focus' | 'survival-focus'
  filters?: { accountIds?, categoryIds?, kinds? }
}
```

`ExportArtifact`:

```ts
{
  content: string         // the actual export body
  format: 'markdown' | 'json'
  range: DateRange
  tokenEstimate: number
  sourceHash: string      // sha256 of (filters + range + transaction IDs)
  schemaVersion: string   // '1.0.0' for now
  generatedAt: ISO
}
```

Pipeline orchestration in `core/exports/exporters/RangeExporter.ts`.

## UX Flow

1. `/exports` shows the form: range picker (default This Month), format toggle, target model selector, intent selector.
2. As the user changes inputs, a token estimate updates live (cheap calculation).
3. Preview pane shows the first ~50 lines.
4. Two CTAs: "Copy" (clipboard), "Download" (file).
5. After generation, a "Pre-built prompts" section shows 3-5 ready-to-paste questions tailored to the export's findings.

## Edge Cases

- **Zero transactions in range** → still generates a valid export. TL;DR explicitly says "no activity". Sections empty; structure preserved so the user can still paste it as context.
- **Token budget exceeded** → trigger collapse rules from `AI_EXPORT_SPEC.md`. Show user a warning: "Some sections were collapsed to fit your model's context window. Consider switching to a higher-context model."
- **Even after collapse, still over hard budget** → switch to chunked output. Returns an `ExportBundle = ExportArtifact[]` instead; UI shows a tabbed view with per-chunk download.
- **Network failure during generation** → server action throws `ExportError`; UI offers retry.
- **Analyzer throws** → that analyzer's section gets a `"Could not compute: <reason>"` placeholder; the export still ships.

## Empty States

- No transactions at all in the system: form shown disabled with "Add some transactions to enable exports."
- No transactions in selected range: form enabled, preview shows an empty but structurally valid export.

## Performance

- Generation budget: <2s for 1 month of data, <5s for 1 year, both on Turso free.
- Analyzers run in parallel via `Promise.all`.
- Token estimate runs on a sample of transactions (counts × ~50 chars per row baseline).
- Markdown formatter is streaming where possible (chunks written as analyzers complete).

## Mobile Behavior

- Form is single-column on mobile.
- Preview pane collapses to a "Tap to expand" panel.
- Copy button hides on iOS Safari if clipboard API unavailable; falls back to Download.

## Analytics Implications

- The export pipeline is itself the most exhaustive analytics consumer. Every analyzer feeds into it.
- If the dashboard pipeline disagrees with the export's metrics, the export is wrong by definition (per ADR-0005 reasoning: exports are the most-trusted intelligence artifact).

## Export Implications

This is the feature.

## Acceptance Criteria

1. User can generate a Markdown export for any range and download / copy it.
2. User can generate a JSON export with the canonical schema.
3. Token estimate updates within 100ms of input changes.
4. Markdown export pastes cleanly into Claude, ChatGPT, and Gemini and produces useful analysis in one shot.
5. Pre-built prompts are tailored to the export's findings (e.g., if anomalies detected, prompts ask about them specifically).
6. JSON export validates against `core/domain/` Zod shapes when re-parsed.
7. Generation for 1 month completes in <2s.
8. Determinism: same inputs produce byte-equal Markdown.

## Out of Scope (MVP)

- CSV export.
- PDF export (Phase 2 with React PDF).
- "Open in ChatGPT/Claude" deep links (Phase 2).
- Saved export history persisted server-side (MVP keeps in localStorage).
- Encrypted exports (Phase 3).
- Custom prompt template editing in-app (the templates live as markdown files and are versioned via git).

## Open Questions

_(none)_
