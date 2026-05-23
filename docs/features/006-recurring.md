# 006 — Recurring Rules

**Status:** Proposed
**Phase:** Phase 2 (pre-deploy)
**Owner:** Session 17 — 2026-05-23
**Spec version:** 1.0

---

## Overview

Let the user declare recurring financial events (rent, salary, subscriptions) as **rules**. Rules are metadata only — they do not auto-generate transactions and they do not produce reminders. Their purpose is to power export section 7 ("Recurring Detected") and the headline metric `recurringRatio`, both of which are currently placeholders. Transactions can be linked to a rule via `sourceRuleId` from Quick-add or the edit page, which is what makes the marquee export's recurring story concrete and LLM-friendly.

## UX Goals

- Rule management is uneventful: a `/recurring` page with the same card-list pattern as `/accounts` and `/categories`.
- Adding a rule is a single inline form. Cadence-conditional fields (`dayOfMonth`, `dayOfWeek`) appear only when relevant.
- Linking a transaction to a rule is one optional dropdown in Quick-add; picking a rule prefills amount, account, category, and stamps `sourceRuleId`.
- Pausing a rule (via `pausedAt`) excludes it from active export computations without destroying history.

## Data Model

Uses the existing `recurring_rules` table from `core/db/schema.ts:120-136`. No migration required.

`RecurringRuleSchema` is defined in **`core/domain/recurringRule.ts`** as the single source of truth:

```ts
{
  id: string;
  label: string;             // 1..80 chars
  amount: number;            // minor units, positive int
  currency: string;          // ISO 4217, length 3
  accountId: string;
  categoryId: string | null;
  kind: 'expense' | 'income';
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly';
  dayOfMonth: number | null; // 1..31, used for monthly/yearly
  dayOfWeek:  number | null; // 0..6 (0 = Sunday), used for weekly
  startDate: ISO string;
  endDate:   ISO string | null;
  pausedAt:  ISO string | null;
  createdAt: ISO string;
  updatedAt: ISO string;
}
```

Drizzle row types, server-action inputs, form types, and AI export JSON entries all derive from this schema via `z.infer` — no parallel hand-typed definitions.

The `transactions.sourceRuleId` foreign key already exists. The new behavior is that Quick-add and the edit page populate it.

## API

### Server actions (`features/recurring/actions.ts`)

- `createRecurringRule(input: CreateRecurringRuleInput) → RecurringRule`
- `updateRecurringRule(input: UpdateRecurringRuleInput) → RecurringRule`
- `pauseRecurringRule(id: string) → RecurringRule`   — sets `pausedAt = now()`
- `resumeRecurringRule(id: string) → RecurringRule`  — sets `pausedAt = null`
- `dumpRecurringRules() → RecurringRule[]`           — used by Dexie sync

Hard delete is intentionally not exposed; see Edge Cases.

### Server queries (`features/recurring/queries.ts`)

- `listRecurringRules(includePaused?: boolean) → RecurringRule[]`
- `recurringRuleById(id: string) → RecurringRule | null`

### DTOs (`features/recurring/dto.ts`)

```ts
RecurringRuleBasicsInputSchema    // shared by create + update
CreateRecurringRuleInputSchema    // = RecurringRuleBasicsInputSchema
UpdateRecurringRuleInputSchema    // = RecurringRuleBasicsInputSchema.partial().extend({ id })
```

A Zod `superRefine` on `RecurringRuleBasicsInputSchema` rejects `endDate < startDate` and requires `dayOfMonth` when `cadence ∈ {monthly, yearly}` / `dayOfWeek` when `cadence === 'weekly'`.

## UX Flow — Add rule

1. User opens `/recurring` (linked from NavBar between Categories and Exports).
2. "Add new rule" form is rendered above the active rules list.
3. Fields: label, amount, account, category (optional), kind, cadence, day-of-month or day-of-week (cadence-conditional), startDate, endDate (optional).
4. Submit → `createRecurringRule` server action → `invalidateSync()` → Dexie re-dumps on next read → card appears in the active rules list.

## UX Flow — Edit / pause rule

1. Each `RuleCard` has Edit and Pause buttons (Resume when paused).
2. "Edit" toggles the card into inline edit state with the same fields as Add (all editable, including `startDate`).
3. Submit calls `updateRecurringRule`, the card flips back to view state.
4. Paused rules render in a collapsed "Paused" section below active rules.

## UX Flow — Link a transaction to a rule

1. `QuickAddForm` shows an optional `Recurring rule` select at the top, visible only when ≥1 unpaused rule exists. Default option is `— none —`.
2. Selecting a rule:
   - Autofills `amount`, `accountId`, `categoryId`, and `kind` from the rule (each remains editable).
   - On submit, stamps `sourceRuleId = <rule.id>` AND sets the transaction `kind` based on the rule's kind:
     - `rule.kind === 'expense'` → transaction `kind = 'recurring_instance'`
     - `rule.kind === 'income'`  → transaction `kind = 'income'`
   - The kind dropdown becomes informational; the actual stored kind is derived from the rule. This prevents misclassifying salary (income rule) as a spending kind.
3. A `× clear` button next to the select removes the link and reverts `kind` to whatever the dropdown shows.
4. Same dropdown exists on `/transactions/[id]/edit`; it pre-selects the linked rule when the transaction already has `sourceRuleId`.
5. Switching `kind` to anything inconsistent with the rule's kind on the edit page (e.g., changing a `recurring_instance` to `transfer`) clears `sourceRuleId` — explicit.

## UX Flow — Export integration

When `generateExport` runs:

1. The server action loads `recurringRules` from the DB in addition to transactions / accounts / categories.
2. It calls `buildAnalysisBundle({ ..., rules })`.
3. `buildAnalysisBundle` calls the pure `computeRecurringMatches({ rules, transactions, range })` analyzer and attaches `RecurringMatch[]` to the bundle.
4. The dashboard pipeline (unchanged otherwise) computes `recurringRatio` purely from `transactions.sourceRuleId`.
5. Markdown formatter `section7Recurring(bundle)` renders the table; JSON formatter populates `recurring: RecurringMatch[]`.

## Pure analyzer — `computeRecurringMatches`

Location: `core/exports/analyzers/recurring.ts`. Pure function. No I/O. Determinism is enforced by tests.

```ts
type RecurringMatch = {
  ruleId: string;
  label: string;
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly';
  dayOfMonth: number | null;
  dayOfWeek:  number | null;
  amount: number;            // rule's declared amount, minor units
  currency: string;
  monthlyEquivalent: number;
  expectedInRange: number;   // amount × expectedOccurrences in window
  hits: number;              // count of txs with sourceRuleId === rule.id in range
  periodTotal: number;       // sum of those tx amounts
  variance: number;          // periodTotal − expectedInRange (signed)
  pausedAt: string | null;
};
```

**Sort order:** `monthlyEquivalent DESC, label ASC, ruleId ASC`.

**`monthlyEquivalent` math:**
- `daily   × 30.4375`
- `weekly  × 4.3333…`
- `monthly × 1`
- `yearly  / 12`

Constants are module-level in `recurring.ts`.

**`expectedOccurrencesInRange`:** counts the number of times the rule "should have fired" inside the **effective window** for the rule, where the effective window is:

```
effectiveStart = max(range.start, rule.startDate)
effectiveEnd   = min(range.end, rule.endDate ?? +∞, rule.pausedAt ?? +∞)
```

If `effectiveStart > effectiveEnd`, expected occurrences = 0. Otherwise count fires on `dayOfMonth` / `dayOfWeek` inside the effective window. `dayOfMonth = 31` on a 30-day month is treated as "last day of month".

**Paused / ended rules:** they are still returned in the output (so the LLM can see them). `expectedInRange` reflects the effective window above — a mid-range pause produces a fractional expected count rather than zero. `hits` always reflects actual matched transactions in `[range.start, range.end]` regardless of pause state — transactions are authoritative, the analyzer does not filter them.

## Headline metric: `recurringRatio`

New pure metric in `core/analytics/metrics/recurringRatio.ts`:

```
recurringRatio = sum(t.amount where t.sourceRuleId !== null and t in spending kinds)
               / totalSpend
```

`totalSpend` and the spending-kinds set are already defined in the metrics layer. The new metric joins the existing `DashboardMetrics` shape and is forwarded into the JSON `metrics.recurringRatio` field and the Markdown headline table.

When `totalSpend === 0`, `recurringRatio = 0` (no NaN).

## Section 7 markdown output

Replaces the placeholder in `formatters/markdown.ts:238-239`.

```markdown
## 7. Recurring Detected

| Label    | Cadence | Day | Amount   | Monthly equiv | Hits | Period total | Variance |
|----------|---------|-----|----------|---------------|------|--------------|----------|
| Rent     | monthly |   5 | ৳28,000  | ৳28,000       |    1 | ৳28,000      |       ৳0 |
| Netflix  | monthly |  18 | ৳560     | ৳560          |    1 | ৳560         |       ৳0 |
| Cleaner  | weekly  | Sat | ৳800     | ৳3,467        |    3 | ৳2,400       |   -৳1,067|

> 3 active rules · ৳32,027 / month expected · ৳30,960 actual this period (-৳1,067).
```

- `Day` column: day-of-month for monthly/yearly, three-letter weekday for weekly, `—` for daily.
- Variance is signed.
- Footer summarizes totals.
- Empty state: `_No active recurring rules in this period._`
- Section 7 does **not** participate in token-budget collapse (small, high-signal). Existing collapse order (10 → 5 → 6 → 4) is unchanged.

## Section 7 JSON output

Replaces `recurring: []` in `formatters/json.ts:79`. Field order is fixed for determinism:

```json
{
  "ruleId": "rec_01HXYZ...",
  "label": "Rent",
  "cadence": "monthly",
  "dayOfMonth": 5,
  "dayOfWeek": null,
  "amount": 2800000,
  "currency": "BDT",
  "monthlyEquivalent": 2800000,
  "expectedInRange": 2800000,
  "hits": 1,
  "periodTotal": 2800000,
  "variance": 0,
  "pausedAt": null
}
```

Amounts in minor units, consistent with the rest of the JSON schema.

## Spec amendments

This feature requires updating `docs/exports/AI_EXPORT_SPEC.md`:

1. Section 7 example table gains `Day`, `Hits`, `Period total`, `Variance` columns + footer summary line.
2. JSON schema's `recurring: RecurringMatch[]` shape is defined per the type above.
3. `schemaVersion` stays at `1.0.0` — additive within the placeholder fields the spec already declared.

The spec doc update is the first task in the implementation plan, before any code lands.

## Edge Cases

- **`dayOfMonth = 31` in a 30-day month** → treated as "last day of month". Occurrence falls on the 30th. Documented inline in `recurring.ts`.
- **Rule paused mid-range** → governed by the effective-window formula above. Expected occurrences count only fires before `pausedAt`. `hits` reflect actual transactions across the whole range regardless of pause state.
- **Rule with `endDate` inside range** → governed by the same effective-window formula. Fires past `endDate` are not expected. Transactions past `endDate` still count as `hits` (transactions are authoritative).
- **Hard delete of a rule** → not implemented in v1. Only `pauseRecurringRule` is exposed. This sidesteps orphan-`sourceRuleId` cleanup. Hard delete deferred to a follow-up if real usage demands it.
- **User picks a rule, then changes amount / category** → allowed. Transaction stays linked; variance reflects the difference. This is the correct behavior (the LLM gets to see the discrepancy).
- **User picks a rule, then changes kind to `transfer`** → Quick-add forces `kind = 'recurring_instance'` whenever `sourceRuleId` is set. The kind dropdown becomes informational.
- **Outbox replay of a `recurring_instance` whose rule was paused server-side** → `applyOutboxCreate` does not verify rule existence. The transaction is still valid; the analyzer simply does not match it. Acceptable; matches the project's "transactions are authoritative" principle.
- **Currency mismatch between rule and account** → not validated. Rules in currencies other than `bundle.meta.currency` are silently excluded from the export. Same model the dashboard already uses.
- **`endDate < startDate`** → rejected by Zod `superRefine`. Form shows inline error.
- **`dayOfMonth` set for cadence ≠ monthly/yearly / `dayOfWeek` set for cadence ≠ weekly** → form hides the irrelevant field and Zod nullifies it on submission.

## Empty States

- `/recurring` with no rules → onboarding panel: "Recurring rules describe events like rent or Netflix that hit on a schedule. They power section 7 of your AI export. Add your first rule below."
- Quick-add when no unpaused rules exist → the `Recurring rule` select is hidden entirely.
- Export section 7 with no rules in period → `_No active recurring rules in this period._`

## Performance

- Rule count is small (typical user: 5–20). All rule operations are O(n) over the full list.
- `computeRecurringMatches` is O(rules + transactions). No nested scans — transactions are indexed once into a `Map<ruleId, Tx[]>`.
- `/recurring` route is server-rendered + small client island for the form (same shape as `/accounts`). First-Load JS budget: < 5 kB delta.
- Dexie: `recurringRules` table added to the schema; full table dump on sync (TTL 5 min). For 20 rules, dump is well under 4 kB.

## Mobile Behavior

- `/recurring` cards stack vertically on narrow viewports; same responsive pattern as `/accounts`.
- The Quick-add `Recurring rule` select sits at the top of the form so it's reachable one-handed.
- No FAB; the inline "Add new rule" form is always visible at the top of the page.

## Analytics Implications

- `recurringRatio` is a new field in `DashboardMetrics`. The dashboard UI can choose to surface it later; for v1, it is computed and emitted into exports only.
- Prior-period `recurringRatio` is computed identically over the prior range. No new code path.

## Export Implications

- Section 7 of every Markdown export becomes populated when rules exist.
- JSON export's `recurring` field shifts from `[]` to `RecurringMatch[]`.
- Headline metric `recurringRatio` is now emitted (currently absent in `json.ts`).
- CSV and PDF formats: PDF report mirrors the Markdown narrative, so section 7 renders there too. PDF summary stays compact (no recurring section). CSV unchanged (raw transactions only).

## Acceptance Criteria

1. User can create, edit, pause, and resume recurring rules on `/recurring`.
2. Cadence-conditional fields appear/hide correctly; Zod validation rejects invalid `endDate`/`dayOfMonth`/`dayOfWeek` combinations.
3. Quick-add and `/transactions/[id]/edit` show a `Recurring rule` select when ≥1 unpaused rule exists; selecting one prefills fields and stamps `sourceRuleId` + `kind = 'recurring_instance'`.
4. `/exports` Markdown output shows section 7 populated with hits, period total, and variance per rule; JSON output's `recurring[]` matches the documented shape; headline `recurringRatio` is correct.
5. Snapshot tests for section 7 (Markdown) and `recurring[]` (JSON) pass with byte-equal determinism.
6. `npx tsc --noEmit`, `npm run lint`, `npx vitest run`, and `npm run build` all succeed. Vitest count rises from 55 to ~70.
7. `docs/exports/AI_EXPORT_SPEC.md` section 7 updated to reflect the new columns and JSON shape.

## Out of Scope (this feature)

- Hard delete of rules.
- Auto-generating `recurring_instance` transactions from a scheduler.
- Due-date reminders / notifications.
- Pattern-detection ("we noticed you pay X to Y every month — create rule?"). Deferred to a future Phase-2 task.
- Offline rule creation (the outbox is sized for transactions). `/recurring` is online-only.
- Cross-currency rule handling beyond silent exclusion.
- Multi-rule combos / templates.
- UI integration tests for `RuleCard` / `AddRuleForm` (card-list pattern is already exercised by `/accounts`).

## Open Questions

_(none — all resolved during brainstorming.)_
