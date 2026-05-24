# AI Export Spec — Canonical Format

**This is the most important spec in the project.** It defines the LLM-facing contract: what the model sees, in what order, with what density. The architecture exists to serve this output.

`schemaVersion: 1.0.0` — bump on breaking changes to section order, field names, or row formats.

---

## Design principles

1. **TL;DR before everything.** The LLM keys off the opening paragraph; if it's there and accurate, the rest is supporting evidence. If it's missing or wrong, the model gets confused.
2. **Headline metrics second.** Concrete numbers in a table give the model anchors.
3. **Structure over prose.** Tables, lists, and labeled sections. LLMs parse these reliably; freeform paragraphs cost tokens for less value.
4. **Tokens are precious.** Compact formats. Pipe-delimited rows over JSON inside markdown. No decorative text.
5. **Determinism.** Same inputs → byte-equal output.
6. **Self-describing.** A model with no prior knowledge of Burnrate should understand the export from its own contents.

---

## Canonical Markdown structure

```markdown
# Burnrate Export · {range_label} · {generated_at}

> **Schema:** 1.0.0  ·  **Currency:** BDT  ·  **Timezone:** Asia/Dhaka  ·  **Transactions:** 142  ·  **Token estimate:** ~3,400

## 1. TL;DR

{1-3 sentences plain English. Includes: net cashflow direction (positive/negative), monthly burn vs prior period, runway status (healthy / concerning / critical), one notable behavioral observation if available.}

## 2. Headline Metrics

| Metric | This Period | Prior Period | Δ |
|---|---|---|---|
| Daily burn (avg) | ৳1,420 | ৳1,180 | +20% |
| Monthly burn | ৳42,600 | ৳35,400 | +20% |
| Runway (months) | 4.2 | 5.1 | -18% |
| Savings rate | -8% | 4% | -12pp |
| Discretionary % | 38% | 31% | +7pp |
| Mandatory % | 62% | 69% | -7pp |
| Recurring % of spend | 41% | 39% | +2pp |

## 3. Accounts Snapshot

| Account | Type | Balance | Δ this period |
|---|---|---|---|
| Cash | cash | ৳3,200 | -৳1,800 |
| bKash | bkash | ৳12,400 | -৳2,100 |
| City Bank | bank | ৳165,000 | +৳22,000 |

## 4. Category Breakdown (top 10)

| Category | Spend | % | Nature |
|---|---|---|---|
| Rent | ৳28,000 | 31% | mandatory |
| Groceries | ৳11,200 | 12% | mandatory |
| Dining Out | ৳8,400 | 9% | discretionary |
| ... | | | |

## 5. Top 10 Transactions

| Date | Amount | Category | Account | Note |
|---|---|---|---|---|
| 2026-05-18 | ৳28,000 | Rent | City Bank | May rent |
| 2026-05-22 | ৳4,200 | Dining Out | bKash | Iftar with family |
| ... | | | | |

## 6. Cashflow Timeline (weekly)

```
Week        In      Out     Net     Cumulative
2026-W17    8000   12200   -4200    -4200
2026-W18    0      18400  -18400   -22600
2026-W19   45000   11200  +33800   +11200
2026-W20    0       9800   -9800    +1400
```

ASCII sparkline (daily net):

```
day:  21 22 23 24 25 26 27 28 29 30  1  2  3  ...
flow:  ▁  ▂  ▁  ▁  █  ▂  ▁  ▁  ▁  ▆  ▁  ▁  ▂  ...
```

## 7. Recurring Detected

| Label | Cadence | Day | Amount | Monthly equiv | Hits | Period total | Variance |
|---|---|---|---|---|---|---|---|
| Rent     | monthly | 5   | ৳28,000 | ৳28,000 | 1 | ৳28,000 | ৳0       |
| Netflix  | monthly | 18  | ৳560    | ৳560    | 1 | ৳560    | ৳0       |
| Cleaner  | weekly  | Sat | ৳800    | ৳3,467  | 3 | ৳2,400  | -৳1,067  |

> 3 active rules · ৳32,027 / month expected · ৳30,960 actual this period (-৳1,067).

## 8. Anomalies (Phase 2)

Transactions ≥2σ above their category's 90-day rolling mean.

| Date | Amount | Category | z-score | Context |
|---|---|---|---|---|
| 2026-05-22 | ৳4,200 | Dining Out | 3.1 | mean ৳850, 90-day |

## 9. Behavioral Signals (Phase 3)

Bulleted observations:

- 73% of Dining Out transactions occur after 21:00.
- Average daily spend rises 38% on the 2 days following a salary credit.

## 10. Raw Transactions (paged or omitted per token budget)

Pipe-delimited, header row included:

```
date|time|amount|currency|kind|category|account|note
2026-05-22|14:32|4200|BDT|expense|Dining Out|bKash|Iftar with family
2026-05-22|09:10|180|BDT|expense|Coffee|Cash|
...
```

## 11. Pre-built Prompts

Five ready-to-paste questions tailored to this export's findings. The canonical
source of each prompt body lives in `src/core/ai/prompts/*` — version numbers
in that source are authoritative when prompts change shape. The illustrative
one-liners below are intent summaries, not the full template bodies.

> **Prompt A — General analysis** (intent: `general`, v2)
> Confirm headline numbers, surface the three most useful observations, recommend one 30-day change.

> **Prompt B — Survival focus** (intent: `survival-focus`, v2)
> Pick three categories with reducible discretionary spend and recompute runway after the cuts.

> **Prompt C — Savings focus** (intent: `savings-focus`, v2)
> Find behavioral patterns (not one-offs) and propose a 14-day experiment to test sustainability.

> **Prompt D — Subscription audit** (intent: `subscription-audit`, v1)
> Audit recurring section + flag subscription-shaped lines in top transactions; total annual savings from "cancel" rows.

> **Prompt E — Month-over-month** (intent: `month-comparison`, v1)
> Use the export's built-in prior-period deltas to identify the three biggest swings and one runway-bending trend.
```

---

## JSON export schema

```ts
{
  schemaVersion: '1.0.0',
  generatedAt: ISOString,
  range: { start: ISOString, end: ISOString, label: string },
  metadata: {
    currency: 'BDT',
    timezone: 'Asia/Dhaka',
    transactionCount: number,
    tokenEstimate: number,
  },
  metrics: {
    dailyBurn: number,
    monthlyBurn: number,
    runwayMonths: number | null,
    savingsRate: number,
    discretionaryRatio: number,
    mandatoryRatio: number,
    recurringRatio: number,
    priorPeriod: {
      dailyBurn: number,
      monthlyBurn: number,
      runwayMonths: number | null,
      savingsRate: number,
      discretionaryRatio: number,
      mandatoryRatio: number,
      recurringRatio: number,
    } | null
  },
  accounts: [
    { id, name, type, balance, deltaThisPeriod }
  ],
  categories: [
    { id, name, nature, parentId, total, percentOfSpend }
  ],
  topTransactions: Transaction[],   // 10 max
  cashflow: { unit: 'day'|'week'|'month', points: { date, in, out, net, cumulative }[] },
  recurring: RecurringMatch[],       // Phase 2 onwards
  anomalies: AnomalyDetection[],     // Phase 2 onwards
  behavioral: BehavioralSignal[],    // Phase 3 onwards
  transactions: Transaction[],       // raw; deterministic order: occurredAt ASC, id ASC
  prompts: PromptSnippet[],
}
```

Field order in serialization is **deterministic** — keys appear in the order declared above. This matters because byte-equal output across runs is part of the determinism rule.

### RecurringMatch shape

```ts
type RecurringMatch = {
  ruleId: string;
  label: string;
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly';
  dayOfMonth: number | null;       // null for weekly/daily
  dayOfWeek:  number | null;       // 0 = Sunday; null for monthly/yearly/daily
  amount: number;                  // minor units, rule's declared amount
  currency: string;
  monthlyEquivalent: number;       // normalized to a month: daily×30.4375, weekly×4.3333, monthly×1, yearly/12
  expectedInRange: number;         // amount × expected occurrences inside the effective window
  hits: number;                    // count of txs with sourceRuleId === rule.id within range
  periodTotal: number;             // sum of those txs' amounts
  variance: number;                // periodTotal − expectedInRange (signed)
  pausedAt: string | null;
};
```

Field order is preserved when serializing for determinism.

---

## Non-AI export formats

These formats are generated from the same `AnalysisBundle` as Markdown and JSON, but are not prompt payloads and therefore use `tokenEstimate: 0`.

### CSV spreadsheet

Format id: `csv`

MIME type: `text/csv`

Encoding: UTF-8 with BOM for spreadsheet compatibility.

Columns, in order:

```csv
Date,Kind,Amount,Currency,Category,Account,To Account,Note
```

Rows are transactions in the requested range, sorted by `occurredAt` descending and then `id` ascending. Amounts are major units with two decimals. Transfer rows leave `Category` blank and populate `To Account`.

### PDF report

Format id: `pdf-report`

MIME type: `application/pdf`

Transport: base64-encoded PDF bytes in `ExportArtifact.content`.

The full report mirrors the Markdown export's narrative order: cover metadata, TL;DR, headline metrics, accounts, category breakdown, top transactions, cashflow, Phase 2/3 placeholders, and raw transactions.

### PDF summary

Format id: `pdf-summary`

MIME type: `application/pdf`

Transport: base64-encoded PDF bytes in `ExportArtifact.content`.

The summary is a compact shareable card: header, TL;DR, four key metrics, top five categories, top five transactions, and source metadata.

---

## Weekly digest (markdown)

Format id: `weekly-digest`

MIME type: `text/markdown`

Sibling of the canonical Markdown format, not a chunk or collapse of it. Designed for the **paste-into-any-AI weekly review** loop: users open `/exports`, pick "Weekly digest (markdown)", get a compact week-over-week summary plus a ready-to-paste coaching prompt.

When picked in the UI, the period selector auto-snaps to "This week" and the model-target / intent toggles hide (the digest is preset for any general-purpose chat model). The pure formatter, however, accepts any range — the same digest shape works for arbitrary windows, the UI just defaults to a week.

### Section order (fixed)

```markdown
# Burnrate weekly digest · {range_label}
> Currency: BDT · Transactions: {N}

## TL;DR
- Total spend: BDT 17,219 (+22% vs prior week).
- Daily burn average: BDT 574 (+8% vs prior week).
- Income recorded: BDT 50.

## Runway
- Current: 12 days
- Prior week: 18 days
- Change: -6 days

## Spend by category (top 5)
| Category | This week | Share | Δ vs prior |
|---|---:|---:|---:|
| Groceries | BDT 6,200 | 36% | +12% |
| ...

## Notable transactions
| Date | Amount | Category | Note |
|---|---:|---|---|
| 2026-05-23 | BDT 4,200 | Dining Out | Iftar |

## Recurring activity this week
- **Rent** · monthly · 1 fire(s) · BDT 28,000
- ...

## Daily net flow
```
▁▂▂▃▄▅▆▇  (sparkline, min/max footer)
```

## Ask your AI
> Paste this digest plus the prompt below into Claude, GPT, or your model of choice.
```
Here is my weekly Burnrate digest (currency: BDT).
My total spend was BDT 17,219 and daily burn averaged BDT 574.
Tell me:
1) Where did I overspend vs prior week and is it sustainable for my runway?
2) Three concrete cuts I could make next week without lifestyle pain.
3) One question I should ask myself before next Friday.
```
```

### Rules

- **No model-target collapse logic.** The digest is short by construction (no raw-transactions section, no full category list). It always fits comfortably in any model's soft budget. `collapsedSections: []`.
- **No prompt intent.** Unlike the canonical Markdown format, the digest does not vary by intent. It ships one prompt block always — explicit, scoped to the data the user just pasted.
- **Same `sourceHash` + `schemaVersion`** as the canonical Markdown for the same range — they read the same `AnalysisBundle`. A user generating both for the same week gets matching hashes (cache-friendly).
- **"Notable transactions"** flags any transaction in the period's top-5 list whose amount is ≥1.5× the period average of those 5, or the single max. Cheap and explainable; not real anomaly detection.
- **"Daily net flow"** reuses the same `core/ai/sparkline.ts` helper used by the canonical Markdown export's section 6.
- **Δ vs prior week** uses `bundle.prior` from the analysis bundle (already same-length prior period). Returns `'new'` for categories that didn't exist last week, `'—'` when no prior is available.

### What it does not contain

- No accounts snapshot table — runway delta is enough.
- No raw transactions — the user has the app for that.
- No collapsed-section markers.
- No "Behavioral Signals" or "Anomalies" Phase 2/3 placeholders — those belong in the canonical Markdown format.

---

## Token budgets (per target model)

Defined in `core/config/limits.ts`:

```ts
tokenBudgets = {
  'claude-sonnet':   { soft: 60_000,  hard: 180_000 },
  'claude-opus-1m':  { soft: 200_000, hard: 900_000 },
  'gpt-4o':          { soft: 40_000,  hard: 110_000 },
  'gemini-1.5':      { soft: 200_000, hard: 900_000 },
  'generic':         { soft: 30_000,  hard: 90_000  },
}
```

**Soft limit:** start collapsing sections per the order in `EXPORT_PIPELINE.md`.
**Hard limit:** if still over, switch to chunked output.

Token estimate algorithm (cheap, deterministic):

```
estimate = ceil(content.length / 4)
```

Real tokenization is the model's job. The estimate is conservative.

---

## Chunking strategy

When chunked:

- Default chunk unit: calendar month.
- Every chunk includes the "Global Summary" (sections 1 + 2 + 3 of the full export) at the top, with a clear `> This is chunk N of M for the range Y` marker.
- The raw transactions in each chunk are only for that chunk's window.
- Each chunk individually meets the soft budget.

---

## Anomaly summary format (Phase 2)

```
- 2026-05-22 ৳4,200 Dining Out (z=3.1, vs ৳850 mean over 90 days, n=24)
- 2026-05-19 ৳12,500 Shopping (z=2.7, vs ৳3,200 mean over 90 days, n=18)
```

Compact, parseable, includes the statistical justification so the LLM can sanity-check our flagging.

---

## Financial storytelling structure

The export must produce, for the LLM to grasp easily:

1. **Where the money goes** — categories.
2. **How fast** — burn.
3. **How long it lasts** — runway.
4. **What changed** — vs prior period.
5. **What's unusual** — anomalies.
6. **What's habitual** — recurring + behavior.
7. **What to focus on** — pre-built prompts.

This narrative arc is why the section order is fixed.

---

## Supported target models

The `modelTarget` field on `ExportRequest` selects (a) the token budget used to
decide when to collapse heavy sections, and (b) the label shown in the UI.
It does **not** alter prompt content — prompts are model-agnostic by design,
so the same export pastes cleanly into any of the supported models.

The current list (source of truth: `src/features/exports/dto.ts`):

| Family       | Id                  | Label                 |
|--------------|---------------------|-----------------------|
| Anthropic    | `claude-sonnet-4`   | Claude Sonnet 4.6     |
| Anthropic    | `claude-opus-4`     | Claude Opus 4.7 (1M)  |
| OpenAI       | `gpt-5`             | GPT-5                 |
| OpenAI       | `gpt-5-mini`        | GPT-5 mini            |
| Google       | `gemini-2.5-pro`    | Gemini 2.5 Pro        |
| Google       | `gemini-2.5-flash`  | Gemini 2.5 Flash      |
| Open weights | `llama-4`           | Llama 4 (Maverick)    |
| Open weights | `deepseek-v3`       | DeepSeek V3           |
| Open weights | `qwen3`             | Qwen3                 |
| Open weights | `mistral-large-2`   | Mistral Large 2       |
| Fallback     | `generic`           | Generic / other       |

Token budgets per model are defined in `src/core/config/limits.ts` and reflect
each model's real context window with conservative headroom for the user's
prompt and the model's own response.

Adding or removing a model is a Zod-enum change in `dto.ts` plus a matching
`tokenBudgets` entry in `limits.ts`. The UI picks them up via the grouped
`MODEL_GROUPS` table and a native `<optgroup>` render.
