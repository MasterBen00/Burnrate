# JSON Export Schema

The JSON format mirrors the Markdown format's data but with stronger typing. Validated against `core/domain/` Zod shapes on the way out.

`schemaVersion: 1.0.0`.

---

## Top-level shape

```ts
type Export = {
  schemaVersion: '1.0.0'
  generatedAt: ISOString
  range: { start: ISOString; end: ISOString; label: string }
  metadata: {
    currency: string                      // ISO 4217
    timezone: string                      // IANA
    transactionCount: number
    tokenEstimate: number
  }
  metrics: Metrics
  accounts: AccountSnapshot[]
  categories: CategoryBreakdown[]
  topTransactions: Transaction[]          // max 10
  cashflow: { unit: 'day'|'week'|'month'; points: CashflowPoint[] }
  recurring: RecurringMatch[]             // [] in MVP
  anomalies: AnomalyDetection[]           // [] in MVP
  behavioral: BehavioralSignal[]          // [] in MVP
  transactions: Transaction[]             // raw, deterministic order
  prompts: PromptSnippet[]
}
```

## Sub-shapes

```ts
type Metrics = {
  dailyBurn: number
  monthlyBurn: number
  runwayMonths: number | null
  savingsRate: number
  discretionaryRatio: number
  mandatoryRatio: number
  recurringRatio: number
  priorPeriod: Metrics | null     // null if no comparable prior period
}

type AccountSnapshot = {
  id: string
  name: string
  type: AccountType
  currency: string
  balance: number                 // minor units
  deltaThisPeriod: number         // minor units; signed
}

type CategoryBreakdown = {
  id: string
  name: string
  nature: 'mandatory' | 'discretionary' | 'income' | 'transfer'
  parentId: string | null
  total: number
  percentOfSpend: number          // 0..1
}

type CashflowPoint = {
  date: ISOString
  in: number
  out: number
  net: number
  cumulative: number
}

type RecurringMatch = {
  ruleId: string | null           // null if detected but no rule exists
  label: string
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly'
  amount: number
  monthlyEquivalent: number
  hits: number                    // transactions matched
  confidence: number              // 0..1
}

type AnomalyDetection = {
  transactionId: string
  categoryId: string
  amount: number
  zScore: number
  baselineMean: number
  baselineN: number               // sample size
}

type BehavioralSignal = {
  kind: 'late-night' | 'weekend-cluster' | 'post-payday-spike' | 'merchant-repeat'
  description: string             // human-readable summary
  evidence: Record<string, number>
}

type PromptSnippet = {
  id: 'general' | 'survival' | 'savings' | 'anomaly' | 'behavioral'
  title: string
  body: string
}

type Transaction = {
  id: string
  kind: 'expense' | 'income' | 'transfer' | 'recurring_instance' | 'installment_payment' | 'debt_payment'
  amount: number                  // minor units; always positive
  currency: string
  accountId: string
  toAccountId: string | null
  categoryId: string | null
  paymentMethod: string | null
  note: string | null
  location: string | null
  occurredAt: ISOString
  timezone: string
  sourceRuleId: string | null
  createdAt: ISOString
  updatedAt: ISOString
}
```

## Determinism

- Object keys serialized in the order declared above (use a key-ordered serializer).
- `transactions[]` sorted by `(occurredAt ASC, id ASC)`.
- `categories[]` sorted by `(total DESC, id ASC)`.
- `accounts[]` sorted by `(type ASC, name ASC)`.
- Numbers in minor units (integers). The consumer (LLM or analyst) divides by 100 if they want decimal display.

## Versioning

- `schemaVersion` is semver-major-only-bumped for breaking changes (renamed field, removed field, changed semantics).
- Additive changes (new optional fields) do not bump major.
- Each `schemaVersion` change is paired with an ADR.

## Validation

The JSON output is Zod-validated on the server before being sent to the client. If validation fails, throw `ExportError`. This guarantees clients never see a broken schema and that the schema doc and code stay aligned.
