# Export Pipeline

The end-to-end architecture for generating exports. Pure functions, deterministic, model-aware.

---

## Stages

```
ExportRequest
    │
    ▼
[1] Loader       — pull Transaction[] + Account[] + Category[] (server-side)
    │
    ▼
[2] Analyzers    — run pure functions in parallel; produce AnalysisBundle
    │
    ▼
[3] Summarizers  — compact entity summaries (account, category, period)
    │
    ▼
[4] Prompt-builder — pick template, slot summaries in
    │
    ▼
[5] Formatter    — write Markdown / JSON / CSV / PDF; token-aware truncation for AI formats
    │
    ▼
ExportArtifact
```

## Layer specs

### Loader (`core/exports/exporters/RangeExporter.ts`)

- Runs server-side (server action).
- Calls `features/expenses/queries.ts::transactionsInRange`.
- Validates each row to the canonical Zod shape via `core/domain/transaction.ts`.
- Returns a frozen array (`Object.freeze`) so downstream pure functions can't mutate.

### Analyzers (`core/exports/analyzers/`)

Each analyzer is a pure function:

```ts
type Analyzer<R> = (
  input: { transactions: readonly Transaction[]; accounts: readonly Account[]; categories: readonly Category[]; range: DateRange; now: ISOString },
  config: AnalyzerConfig
) => R
```

Analyzers shipped in MVP:

| Name | Role |
|---|---|
| `MetricsAnalyzer` | dailyBurn, monthlyBurn, runwayMonths, discretionaryRatio, savingsRate, mandatoryRatio, recurringRatio |
| `CategoryAnalyzer` | category totals, percentages, top-N |
| `TopTransactionsAnalyzer` | top 10 by absolute amount |
| `CashflowAnalyzer` | day/week/month-binned in/out/net series |

Analyzers shipped Phase 2:

| Name | Role |
|---|---|
| `RecurringDetector` | flags transactions matching a known rule or detected pattern (≥3 hits at consistent cadence) |
| `AnomalyDetector` | z-score over category × period, threshold from config |
| `WasteHeuristic` | tiny repeated charges, subscription detection, duplicate-merchant on same day |
| `VolatilityAnalyzer` | rolling stddev of daily burn |
| `ConcentrationAnalyzer` | Herfindahl-Hirschman index over categories |

Analyzers shipped Phase 3:

| Name | Role |
|---|---|
| `BehavioralAnalyzer` | late-night, weekend, post-payday clustering |
| `RunwayForecast` | projects next 90 days |

All analyzers are tested as pure functions with fixture data.

### Summarizers (`core/ai/summarizers/`)

Compact text summaries from entities. Examples:

- `summarizeAccount(account, balance) → "Bank · ৳45,200 · primary"`
- `summarizeCategory(category, total, percent) → "Rent · ৳28,000 · 31%"`
- `summarizePeriod(range, transactions) → "Apr 22 → May 22 · 67 transactions"`

These exist because raw entity rows are noisy in prompts. Summarizers strip to the minimum useful representation per token budget.

### Prompt-builder (`core/exports/prompt-builders/`)

Selects a template from `core/ai/prompts/` based on `request.intent`. Available templates:

- `general-analysis.md`
- `anomaly-focus.md`
- `savings-focus.md`
- `survival-focus.md`

Builder fills `{{slots}}` in the template with summarizer output. Result is appended to the export under the "Pre-built Prompts" section.

### Formatter (`core/exports/formatters/`)

- `markdown.ts` — canonical AI-ready format per `AI_EXPORT_SPEC.md`.
- `json.ts` — deterministic field order, schema versioned.
- `csv.ts` — UTF-8 BOM spreadsheet export, one row per transaction, deterministic order.
- `pdf.tsx` — React PDF dispatcher for full report and summary card variants.

Token-aware truncation lives in the AI-bound formatters. CSV and PDF exports set `tokenEstimate: 0` because they are not prompt payloads. Collapse order (most-to-least aggressive):

1. Raw transactions section → drop to "summary only".
2. Top transactions → drop from 10 to 5 to 3.
3. Cashflow sparkline → drop the day-level series; keep weekly.
4. Category breakdown → drop the bottom half.

Never collapse: TL;DR, headline metrics, anomalies.

### Chunking (`core/ai/chunking.ts`)

When even hard limit is exceeded:

- Default chunk unit: calendar month.
- Each chunk gets the shared "Global Summary" prepended (TL;DR + metrics across the full range), so each chunk is independently useful.
- Returns `ExportBundle = ExportArtifact[]`.

## Determinism

Every pipeline stage is deterministic by contract:

- No `Date.now()` (time is passed as `request.range.end` or `now`).
- No `Math.random()`.
- Iteration order over `Set`/`Map` is sorted before serialization.
- Floating-point formatting goes through `core/lib/money.ts` formatters that produce stable strings.

Tests assert byte-equal output for fixture inputs.

## Extension points

- **New analyzer:** add a file in `core/exports/analyzers/`, register in `core/exports/exporters/RangeExporter.ts`, add fixture-based tests.
- **New formatter:** add to `core/exports/formatters/`, route in the orchestrator based on `request.format`.
- **New prompt template:** add markdown file in `core/ai/prompts/`, register in `core/exports/prompt-builders/`, document in `PROMPT_TEMPLATES.md`.

## Forbidden in the pipeline

- ❌ Importing from `features/` or `app/`. Lint enforces.
- ❌ Any I/O (DB, network, file system) inside an analyzer or formatter. The loader is the only I/O stage.
- ❌ Hidden randomness or time-dependence.
