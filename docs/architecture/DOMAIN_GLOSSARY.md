# Domain Glossary

Definitions that must remain stable across sessions, code, and AI prompts. If a term means something specific in Burnrate, it's defined here.

---

### Burn rate

The average outflow of money over a period.

- **Daily burn** = sum(expenses in window) / number_of_days_in_window.
- **Monthly burn** = daily burn × 30 (canonical), OR sum(expenses in calendar month) / number_of_calendar_months — context-dependent. The formatter must label which.
- Transfers are **not** included. Only `kind = 'expense'` transactions count.

### Runway

How long current liquid assets last at current burn.

- **Runway (months)** = sum(account.balance where account.type ∈ liquid_types) / monthly_burn.
- Liquid types: `cash`, `bank`, `bkash`, `nagad`, `digital_wallet`. Savings can be included with a flag.
- Returns `Infinity` if monthly burn is zero or negative.

### Discretionary spend

Spend in categories tagged `nature='discretionary'` in `core/config/thresholds.ts`. Default discretionary set: Entertainment, Dining Out, Shopping, Subscriptions.

### Mandatory spend

Spend in categories tagged `nature='mandatory'`. Default mandatory set: Rent, Utilities, Groceries, Medicine, Debt Payment.

### Discretionary ratio

`discretionary_spend / (discretionary_spend + mandatory_spend)`. Reported as a percentage. High discretionary ratio is a behavioral signal.

### Savings rate

`(income - spend) / income`. Negative means deficit (spending more than earning). Reported as a percentage.

### Anomaly

A transaction whose amount is statistically unusual given its category and period. Default heuristic: amount is >2 standard deviations above the category's 90-day rolling mean. Threshold lives in `core/config/thresholds.ts`.

### Recurring rule

A configuration (cadence, amount, account, category, optional end date) that **materializes** into one or more transactions on a schedule. The rule itself is metadata; the transactions are real.

### Recurring instance

A transaction whose `kind` is `recurring_instance` and whose `sourceRuleId` points to a recurring rule. These are real transactions, included in burn / runway / exports.

### Export artifact

The structured output of the export pipeline. Has shape:

```ts
{
  content: string         // the actual export body
  format: 'markdown' | 'json' | 'csv' | 'pdf'
  range: { start: ISO, end: ISO }
  tokenEstimate: number
  sourceHash: string      // sha256 of inputs; for cache invalidation
  schemaVersion: string   // e.g. '1.0.0'
  generatedAt: ISO
}
```

### Analysis bundle

The in-memory result of running all analyzers over a transaction set:

```ts
{
  metrics: { dailyBurn, monthlyBurn, runwayMonths, discretionaryRatio, savingsRate, ... }
  recurring: RecurringMatch[]
  anomalies: AnomalyDetection[]
  waste: WasteHint[]
  topTransactions: Transaction[]
  cashflow: CashflowSeries
  categories: CategoryBreakdown[]
  behavioral: BehavioralSignal[]
  generatedAt: ISO
}
```

The pipeline runs analyzers → builds this bundle → passes it to formatters and prompt builders.

### Survival forecast

Projected runway under current spending trajectory. Specifically: the next 90 days projected by applying the last 30 days' daily burn rate to each future day, with detected recurring instances added on their cadence. Reported as a curve.

### Token budget

Maximum tokens an export's content should consume, given a target model. Defined in `core/config/limits.ts`. Soft limit triggers gradual section collapse; hard limit triggers an error or chunking.

### Token estimate

A rough character-based approximation (chars / 4) used during formatting. Real tokenization happens model-side; the estimate is conservative.

### Outbox

The Dexie table of pending mutations awaiting sync to Turso. See `SYNC_ENGINE.md`.

### Sync status

Per-row enum on transactions:

- `local` — written to Dexie only, not yet attempted to sync.
- `pending` — in the outbox, awaiting a flush.
- `synced` — confirmed in Turso.
- `error` — sync attempt failed permanently, parked.

### Liquid assets

Sum of balances across accounts whose `type` is in the liquid set. Used as the numerator of runway.

### Net worth

Sum of balances across all accounts including non-liquid (e.g. `savings`, `emergency_fund`). Reported separately from runway. Phase 2.

### Behavioral signal

A pattern detected by an analyzer that hints at a behavior (not a strict rule). Examples: "73% of dining transactions occur after 10pm", "Average daily spend rises 38% the day after payday". Phase 2/3.
