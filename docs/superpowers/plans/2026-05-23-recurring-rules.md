# Recurring Rules — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Phase-2 placeholder in export section 7 with real recurring-rule data, backed by a `/recurring` CRUD UI and Quick-add/edit integration that links transactions via `sourceRuleId`.

**Architecture:** A full feature slice in `features/recurring/` plus a pure analyzer in `core/exports/analyzers/recurring.ts`. The `recurring_rules` DB table already exists; no migration is needed. `RecurringRuleSchema` (Zod, in `core/domain/recurringRule.ts`) is the single source of truth. Pure pipeline integrity is preserved — the analyzer is a pure function of `{ rules, transactions, range }`, called from `analysisBundle`, which is itself called from the existing `runRangeExporter` orchestrator. Server actions extend `features/exports/actions.ts` to load `recurringRules` alongside the existing tables.

**Tech Stack:** Next.js App Router · TypeScript · Drizzle ORM · Zod · React Hook Form · Dexie 4 + dexie-react-hooks · shadcn/ui · Vitest

**Reference spec:** `docs/features/006-recurring.md`.

---

## File Map

### Created

- `src/core/domain/recurringRule.ts` — `RecurringRuleSchema` (Zod source of truth) + `CadenceSchema`.
- `src/core/exports/analyzers/recurring.ts` — pure `computeRecurringMatches({ rules, transactions, range })` and helpers `monthlyEquivalent`, `expectedOccurrencesInRange`. Exports `RecurringMatch` + `RecurringMatchSchema`.
- `src/core/exports/analyzers/__tests__/recurring.test.ts` — unit tests for the analyzer math.
- `src/core/analytics/metrics/recurringRatio.ts` — pure `recurringRatio({ transactions, range })`.
- `src/core/analytics/metrics/__tests__/recurringRatio.test.ts` — unit tests.
- `src/features/recurring/dto.ts` — `CreateRecurringRuleInputSchema`, `RecurringRuleBasicsInputSchema`, `UpdateRecurringRuleInputSchema`.
- `src/features/recurring/labels.ts` — `CADENCE_LABELS`, `DAY_OF_WEEK_LABELS`.
- `src/features/recurring/service.ts` — `buildRecurringRuleRow(input)` helper.
- `src/features/recurring/actions.ts` — `createRecurringRule`, `updateRecurringRule`, `pauseRecurringRule`, `resumeRecurringRule`.
- `src/features/recurring/queries.ts` — `listRecurringRules`, `recurringRuleById`, `listRecurringRulesForSelector`.
- `src/features/recurring/sync-actions.ts` — `dumpRecurringRules` server action.
- `src/features/recurring/components/client/AddRuleForm.tsx`
- `src/features/recurring/components/client/RuleCard.tsx`
- `src/features/recurring/components/server/RecurringRulesList.tsx`
- `src/core/dexie/hooks/useRecurringRules.ts`
- `src/app/recurring/page.tsx`

### Modified

- `src/core/db/schema.ts` — no field changes; the table is unchanged. (Confirming no-op here for clarity.)
- `src/core/domain/transaction.ts` — re-export `RecurringRuleSchema`/`RecurringRule` alongside the existing Account/Category re-exports so Dexie can import them via one module.
- `src/core/dexie/db.ts` — bump schema to version 2 and add `recurringRules` table.
- `src/core/exports/analyzers/analysisBundle.ts` — accept `rules` in `BuildBundleInput`, attach `recurring: RecurringMatch[]` to `AnalysisBundle`.
- `src/core/exports/exporters/RangeExporter.ts` — forward `rules` through `ExporterInput` into `buildAnalysisBundle`.
- `src/features/exports/actions.ts` — load `recurringRules` from DB and pass to `runRangeExporter`.
- `src/core/analytics/pipelines/dashboardPipeline.ts` — add `recurringRatio` to `DashboardMetrics`.
- `src/core/exports/formatters/markdown.ts` — replace `section7Recurring()` placeholder with real implementation; add `Recurring % of spend` row to headline metrics.
- `src/core/exports/formatters/__tests__/markdown.test.ts` — assertions for new section 7 content.
- `src/core/exports/formatters/json.ts` — populate `recurring: RecurringMatch[]`; emit `metrics.recurringRatio` + prior-period equivalent.
- `src/core/exports/formatters/__tests__/json.test.ts` — assertions for new fields.
- `src/app/_components/SyncProvider.tsx` — accept `dumpRecurringRules`; sync into Dexie.
- `src/core/dexie/sync.ts` — extend `SyncDumps` and `syncAll` with `recurringRules`.
- `src/app/layout.tsx` — wire `dumpRecurringRules` into `SyncProvider`.
- `src/app/_components/NavBar.tsx` — add `Recurring` link between Categories and Exports.
- `src/features/expenses/components/client/QuickAddForm.tsx` — accept `recurringRules` prop; add optional rule selector; stamp `sourceRuleId` and `kind` on submit; extend `EditInitialValues` with `sourceRuleId`.
- `src/features/expenses/dto.ts` — add `sourceRuleId` to the *inner* object inside `CreateTransactionInputSchema` (before its `superRefine`); `UpdateTransactionFullInputSchema` picks it up automatically because it extends `CreateTransactionInputSchema._def.schema`.
- `src/features/expenses/service.ts` — update `buildTransactionRow` to forward `input.sourceRuleId ?? null` (currently hardcoded to `null`).
- `src/features/expenses/actions.ts` — add `sourceRuleId` to the literal field map inside `updateTransaction`'s `.set()` block. `createTransaction` and `applyOutboxCreate` already use `buildTransactionRow` / accept a full `Transaction` row, so no change once Task 16.2 is done.
- `src/features/expenses/offline.ts` — add `sourceRuleId` to the literal field map in `enqueueUpdate`'s `db.transactions.update(...)` call AND to the outbox payload object. `enqueueCreate` writes via `buildTransactionRow` so it's covered by Task 16.2.
- `src/features/expenses/components/client/EditTransactionClient.tsx` — accept `recurringRules` prop and forward to `QuickAddForm`.
- `src/app/page.tsx` — load `recurringRules` for `QuickAddForm`.
- `src/app/transactions/[id]/edit/page.tsx` — load `recurringRules` for the edit `QuickAddForm`.
- `docs/exports/AI_EXPORT_SPEC.md` — section 7 columns + JSON `RecurringMatch` shape (amendment).

---

## Task 1: Update AI_EXPORT_SPEC.md

**Files:**
- Modify: `docs/exports/AI_EXPORT_SPEC.md`

- [ ] **Step 1.1: Replace section 7 table in spec**

Open `docs/exports/AI_EXPORT_SPEC.md`. Find the existing block:

```markdown
## 7. Recurring Detected (Phase 2)

Once recurring detection ships:

| Label | Cadence | Amount | Monthly equivalent |
|---|---|---|---|
| Netflix | monthly | ৳560 | ৳560 |
| Rent | monthly | ৳28,000 | ৳28,000 |
```

Replace with:

```markdown
## 7. Recurring Detected

| Label | Cadence | Day | Amount | Monthly equiv | Hits | Period total | Variance |
|---|---|---|---|---|---|---|---|
| Rent     | monthly | 5   | ৳28,000 | ৳28,000 | 1 | ৳28,000 | ৳0       |
| Netflix  | monthly | 18  | ৳560    | ৳560    | 1 | ৳560    | ৳0       |
| Cleaner  | weekly  | Sat | ৳800    | ৳3,467  | 3 | ৳2,400  | -৳1,067  |

> 3 active rules · ৳32,027 / month expected · ৳30,960 actual this period (-৳1,067).
```

- [ ] **Step 1.2: Add JSON `RecurringMatch` shape to spec**

Find the TS block under `## JSON export schema`. Locate this line:

```ts
  recurring: RecurringMatch[],       // Phase 2 onwards
```

Right after that block, append a new section before `## Non-AI export formats`:

```markdown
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
```

Also add `recurringRatio: number` to the `metrics` block inside the JSON export schema, both at the top level and inside `priorPeriod`.

- [ ] **Step 1.3: Bump determinism note (no version bump)**

In the same file, the line that defines `schemaVersion` stays at `1.0.0` — this is additive within fields the spec already declared. No edit needed; just verify.

- [ ] **Step 1.4: Commit**

```
git add docs/exports/AI_EXPORT_SPEC.md
git commit -m "docs(exports): amend section 7 spec for recurring detection"
```

---

## Task 2: Domain `RecurringRuleSchema`

**Files:**
- Create: `src/core/domain/recurringRule.ts`
- Modify: `src/core/domain/transaction.ts` (re-export)

- [ ] **Step 2.1: Write the schema**

Create `src/core/domain/recurringRule.ts`:

```ts
import { z } from 'zod';

export const CadenceSchema = z.enum(['daily', 'weekly', 'monthly', 'yearly']);
export type Cadence = z.infer<typeof CadenceSchema>;

/**
 * Canonical RecurringRule. Source of truth for:
 *   - Drizzle row validation
 *   - Server action inputs/outputs
 *   - Client form types
 *   - AI export JSON entries
 *
 * Field shape mirrors the `recurring_rules` Drizzle table in core/db/schema.ts.
 */
export const RecurringRuleSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1).max(80),
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  accountId: z.string().min(1),
  categoryId: z.string().min(1).nullable(),
  kind: z.enum(['expense', 'income']),
  cadence: CadenceSchema,
  dayOfMonth: z.number().int().min(1).max(31).nullable(),
  dayOfWeek: z.number().int().min(0).max(6).nullable(),
  startDate: z.string().datetime({ offset: true }),
  endDate: z.string().datetime({ offset: true }).nullable(),
  pausedAt: z.string().datetime({ offset: true }).nullable(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export type RecurringRule = z.infer<typeof RecurringRuleSchema>;
```

- [ ] **Step 2.2: Re-export from `transaction.ts`**

Open `src/core/domain/transaction.ts`. At the bottom, add after the existing re-exports:

```ts
export { RecurringRuleSchema, CadenceSchema, type RecurringRule, type Cadence } from './recurringRule';
```

- [ ] **Step 2.3: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS (no errors).

- [ ] **Step 2.4: Commit**

```
git add src/core/domain/recurringRule.ts src/core/domain/transaction.ts
git commit -m "feat(domain): add RecurringRuleSchema"
```

---

## Task 3: Analyzer math — `monthlyEquivalent` + `expectedOccurrencesInRange`

**Files:**
- Create: `src/core/exports/analyzers/recurring.ts`
- Create: `src/core/exports/analyzers/__tests__/recurring.test.ts`

- [ ] **Step 3.1: Write the failing test file**

Create `src/core/exports/analyzers/__tests__/recurring.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  monthlyEquivalent,
  expectedOccurrencesInRange,
} from '../recurring';
import type { RecurringRule } from '@/core/domain/recurringRule';

const baseRule: RecurringRule = {
  id: 'r1',
  label: 'Test',
  amount: 1000,
  currency: 'BDT',
  accountId: 'a1',
  categoryId: 'c1',
  kind: 'expense',
  cadence: 'monthly',
  dayOfMonth: 5,
  dayOfWeek: null,
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: null,
  pausedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('monthlyEquivalent', () => {
  it('daily × 30.4375', () => {
    expect(monthlyEquivalent(100, 'daily')).toBe(Math.round(100 * 30.4375));
  });
  it('weekly × 4.3333...', () => {
    expect(monthlyEquivalent(100, 'weekly')).toBe(Math.round(100 * (52 / 12)));
  });
  it('monthly × 1', () => {
    expect(monthlyEquivalent(100, 'monthly')).toBe(100);
  });
  it('yearly / 12', () => {
    expect(monthlyEquivalent(1200, 'yearly')).toBe(100);
  });
});

describe('expectedOccurrencesInRange', () => {
  const may = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

  it('monthly rule on day 5 in May → 1 expected', () => {
    expect(expectedOccurrencesInRange(baseRule, may)).toBe(1);
  });

  it('monthly rule on day 5 but startDate after range.end → 0', () => {
    const rule = { ...baseRule, startDate: '2026-06-01T00:00:00.000Z' };
    expect(expectedOccurrencesInRange(rule, may)).toBe(0);
  });

  it('monthly rule with endDate before range.start → 0', () => {
    const rule = { ...baseRule, endDate: '2026-04-30T00:00:00.000Z' };
    expect(expectedOccurrencesInRange(rule, may)).toBe(0);
  });

  it('monthly rule paused before range → 0', () => {
    const rule = { ...baseRule, pausedAt: '2026-04-01T00:00:00.000Z' };
    expect(expectedOccurrencesInRange(rule, may)).toBe(0);
  });

  it('monthly rule paused after the expected fire date → 1', () => {
    const rule = { ...baseRule, pausedAt: '2026-05-10T00:00:00.000Z' };
    expect(expectedOccurrencesInRange(rule, may)).toBe(1);
  });

  it('monthly rule paused before the expected fire date but inside range → 0', () => {
    const rule = { ...baseRule, pausedAt: '2026-05-03T00:00:00.000Z' };
    expect(expectedOccurrencesInRange(rule, may)).toBe(0);
  });

  it('dayOfMonth = 31 in a 30-day month → last day of month', () => {
    const rule = { ...baseRule, dayOfMonth: 31 };
    const april = { start: '2026-04-01T00:00:00.000Z', end: '2026-04-30T23:59:59.999Z' };
    expect(expectedOccurrencesInRange(rule, april)).toBe(1);
  });

  it('weekly rule on Saturday across May 2026 → 5 Saturdays', () => {
    const rule = { ...baseRule, cadence: 'weekly' as const, dayOfMonth: null, dayOfWeek: 6 };
    // May 2026 Saturdays: 2, 9, 16, 23, 30
    expect(expectedOccurrencesInRange(rule, may)).toBe(5);
  });

  it('daily rule across May 2026 → 31 days', () => {
    const rule = { ...baseRule, cadence: 'daily' as const, dayOfMonth: null };
    expect(expectedOccurrencesInRange(rule, may)).toBe(31);
  });

  it('yearly rule on Jan 1, May range → 0', () => {
    const rule = { ...baseRule, cadence: 'yearly' as const, dayOfMonth: 1, startDate: '2026-01-01T00:00:00.000Z' };
    expect(expectedOccurrencesInRange(rule, may)).toBe(0);
  });

  it('yearly rule on May 15, May range → 1', () => {
    const rule = { ...baseRule, cadence: 'yearly' as const, dayOfMonth: 15, startDate: '2025-05-15T00:00:00.000Z' };
    expect(expectedOccurrencesInRange(rule, may)).toBe(1);
  });
});
```

- [ ] **Step 3.2: Run test — expect failure**

Run: `npx vitest run src/core/exports/analyzers/__tests__/recurring.test.ts`
Expected: FAIL with "Cannot find module '../recurring'".

- [ ] **Step 3.3: Create the analyzer file with the math helpers**

Create `src/core/exports/analyzers/recurring.ts`:

```ts
import { z } from 'zod';
import type { Cadence, RecurringRule } from '@/core/domain/recurringRule';
import type { DateRange } from '@/core/lib/dates';

export const RecurringMatchSchema = z.object({
  ruleId: z.string(),
  label: z.string(),
  cadence: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  dayOfMonth: z.number().int().min(1).max(31).nullable(),
  dayOfWeek: z.number().int().min(0).max(6).nullable(),
  amount: z.number().int().nonnegative(),
  currency: z.string().length(3),
  monthlyEquivalent: z.number().int().nonnegative(),
  expectedInRange: z.number().int().nonnegative(),
  hits: z.number().int().nonnegative(),
  periodTotal: z.number().int().nonnegative(),
  variance: z.number().int(),
  pausedAt: z.string().nullable(),
});
export type RecurringMatch = z.infer<typeof RecurringMatchSchema>;

// Conversion constants. 30.4375 = 365.25 / 12, 4.3333... = 52 / 12.
const DAILY_TO_MONTHLY = 365.25 / 12;
const WEEKLY_TO_MONTHLY = 52 / 12;

export function monthlyEquivalent(amount: number, cadence: Cadence): number {
  switch (cadence) {
    case 'daily':
      return Math.round(amount * DAILY_TO_MONTHLY);
    case 'weekly':
      return Math.round(amount * WEEKLY_TO_MONTHLY);
    case 'monthly':
      return amount;
    case 'yearly':
      return Math.round(amount / 12);
  }
}

/**
 * Effective window: how much of `range` the rule is actively scheduled inside.
 * Used to count expected occurrences.
 */
function effectiveWindow(rule: RecurringRule, range: DateRange): { start: number; end: number } | null {
  const ruleStart = Date.parse(rule.startDate);
  const ruleEnd = rule.endDate ? Date.parse(rule.endDate) : Number.POSITIVE_INFINITY;
  const rulePause = rule.pausedAt ? Date.parse(rule.pausedAt) : Number.POSITIVE_INFINITY;
  const start = Math.max(Date.parse(range.start), ruleStart);
  const end = Math.min(Date.parse(range.end), ruleEnd, rulePause);
  if (start > end) return null;
  return { start, end };
}

function lastDayOfMonth(year: number, month: number): number {
  // month is 0-based.
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

export function expectedOccurrencesInRange(rule: RecurringRule, range: DateRange): number {
  const window = effectiveWindow(rule, range);
  if (!window) return 0;

  let count = 0;
  const cursor = new Date(window.start);
  cursor.setUTCHours(0, 0, 0, 0);
  const endMs = window.end;

  if (rule.cadence === 'daily') {
    while (cursor.getTime() <= endMs) {
      count += 1;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return count;
  }

  if (rule.cadence === 'weekly') {
    if (rule.dayOfWeek === null) return 0;
    while (cursor.getTime() <= endMs) {
      if (cursor.getUTCDay() === rule.dayOfWeek) count += 1;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return count;
  }

  if (rule.cadence === 'monthly') {
    if (rule.dayOfMonth === null) return 0;
    // Iterate month-by-month from window.start's month to window.end's month.
    const startMonth = new Date(window.start);
    startMonth.setUTCDate(1);
    startMonth.setUTCHours(0, 0, 0, 0);
    while (startMonth.getTime() <= endMs) {
      const last = lastDayOfMonth(startMonth.getUTCFullYear(), startMonth.getUTCMonth());
      const day = Math.min(rule.dayOfMonth, last);
      const fire = Date.UTC(startMonth.getUTCFullYear(), startMonth.getUTCMonth(), day);
      if (fire >= window.start && fire <= window.end) count += 1;
      startMonth.setUTCMonth(startMonth.getUTCMonth() + 1);
    }
    return count;
  }

  // yearly
  if (rule.dayOfMonth === null) return 0;
  const ruleStartDate = new Date(rule.startDate);
  const month = ruleStartDate.getUTCMonth();
  const cursorYear = new Date(window.start);
  cursorYear.setUTCMonth(0, 1);
  cursorYear.setUTCHours(0, 0, 0, 0);
  while (cursorYear.getTime() <= endMs) {
    const last = lastDayOfMonth(cursorYear.getUTCFullYear(), month);
    const day = Math.min(rule.dayOfMonth, last);
    const fire = Date.UTC(cursorYear.getUTCFullYear(), month, day);
    if (fire >= window.start && fire <= window.end) count += 1;
    cursorYear.setUTCFullYear(cursorYear.getUTCFullYear() + 1);
  }
  return count;
}
```

- [ ] **Step 3.4: Run tests — expect PASS**

Run: `npx vitest run src/core/exports/analyzers/__tests__/recurring.test.ts`
Expected: PASS (all monthlyEquivalent + expectedOccurrencesInRange cases).

- [ ] **Step 3.5: Commit**

```
git add src/core/exports/analyzers/recurring.ts src/core/exports/analyzers/__tests__/recurring.test.ts
git commit -m "feat(exports): add monthlyEquivalent + expectedOccurrencesInRange"
```

---

## Task 4: `computeRecurringMatches`

**Files:**
- Modify: `src/core/exports/analyzers/recurring.ts`
- Modify: `src/core/exports/analyzers/__tests__/recurring.test.ts`

- [ ] **Step 4.1: Add the failing test block**

Open `src/core/exports/analyzers/__tests__/recurring.test.ts`. Append at the bottom:

```ts
import { computeRecurringMatches } from '../recurring';
import type { Transaction } from '@/core/domain/transaction';

const tx = (overrides: Partial<Transaction> & Pick<Transaction, 'id'>): Transaction => ({
  kind: 'recurring_instance',
  amount: 1000,
  currency: 'BDT',
  accountId: 'a1',
  toAccountId: null,
  categoryId: 'c1',
  paymentMethod: null,
  note: null,
  location: null,
  receiptRef: null,
  occurredAt: '2026-05-05T12:00:00.000Z',
  timezone: 'Asia/Dhaka',
  sourceRuleId: null,
  createdAt: '2026-05-05T12:00:00.000Z',
  updatedAt: '2026-05-05T12:00:00.000Z',
  syncStatus: 'synced',
  ...overrides,
});

describe('computeRecurringMatches', () => {
  const may = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

  const rent: RecurringRule = { ...baseRule, id: 'rent', label: 'Rent', amount: 28000, dayOfMonth: 5 };
  const netflix: RecurringRule = { ...baseRule, id: 'netflix', label: 'Netflix', amount: 560, dayOfMonth: 18 };
  const cleaner: RecurringRule = {
    ...baseRule,
    id: 'cleaner',
    label: 'Cleaner',
    amount: 800,
    cadence: 'weekly',
    dayOfMonth: null,
    dayOfWeek: 6,
  };

  it('returns one match per rule with hits and variance', () => {
    const txs: Transaction[] = [
      tx({ id: 't1', amount: 28000, sourceRuleId: 'rent', occurredAt: '2026-05-05T10:00:00.000Z' }),
      tx({ id: 't2', amount: 560, sourceRuleId: 'netflix', occurredAt: '2026-05-18T10:00:00.000Z' }),
      tx({ id: 't3', amount: 800, sourceRuleId: 'cleaner', occurredAt: '2026-05-02T10:00:00.000Z' }),
      tx({ id: 't4', amount: 800, sourceRuleId: 'cleaner', occurredAt: '2026-05-09T10:00:00.000Z' }),
      tx({ id: 't5', amount: 800, sourceRuleId: 'cleaner', occurredAt: '2026-05-16T10:00:00.000Z' }),
    ];

    const matches = computeRecurringMatches({ rules: [rent, netflix, cleaner], transactions: txs, range: may });

    expect(matches).toHaveLength(3);
    const m = (id: string) => matches.find((x) => x.ruleId === id)!;
    expect(m('rent').hits).toBe(1);
    expect(m('rent').periodTotal).toBe(28000);
    expect(m('rent').expectedInRange).toBe(28000);
    expect(m('rent').variance).toBe(0);
    expect(m('cleaner').hits).toBe(3);
    expect(m('cleaner').expectedInRange).toBe(800 * 5);
    expect(m('cleaner').variance).toBe(800 * 3 - 800 * 5);
  });

  it('sorts by monthlyEquivalent desc, label asc, ruleId asc', () => {
    const a: RecurringRule = { ...baseRule, id: 'a', label: 'A', amount: 100 };
    const b: RecurringRule = { ...baseRule, id: 'b', label: 'B', amount: 100 };
    const c: RecurringRule = { ...baseRule, id: 'c', label: 'C', amount: 200 };
    const matches = computeRecurringMatches({ rules: [a, c, b], transactions: [], range: may });
    expect(matches.map((m) => m.ruleId)).toEqual(['c', 'a', 'b']);
  });

  it('is deterministic — same inputs → identical output across runs', () => {
    const m1 = computeRecurringMatches({ rules: [rent, netflix], transactions: [], range: may });
    const m2 = computeRecurringMatches({ rules: [rent, netflix], transactions: [], range: may });
    expect(m1).toEqual(m2);
  });

  it('ignores transactions outside range when counting hits', () => {
    const txs: Transaction[] = [
      tx({ id: 'before', sourceRuleId: 'rent', occurredAt: '2026-04-05T10:00:00.000Z', amount: 28000 }),
      tx({ id: 'after', sourceRuleId: 'rent', occurredAt: '2026-06-05T10:00:00.000Z', amount: 28000 }),
    ];
    const matches = computeRecurringMatches({ rules: [rent], transactions: txs, range: may });
    expect(matches[0].hits).toBe(0);
    expect(matches[0].periodTotal).toBe(0);
  });

  it('ignores transactions whose sourceRuleId does not match any rule', () => {
    const txs: Transaction[] = [tx({ id: 'orphan', sourceRuleId: 'missing-rule', amount: 999 })];
    const matches = computeRecurringMatches({ rules: [rent], transactions: txs, range: may });
    expect(matches[0].hits).toBe(0);
  });
});
```

- [ ] **Step 4.2: Run tests — expect FAIL**

Run: `npx vitest run src/core/exports/analyzers/__tests__/recurring.test.ts`
Expected: FAIL on `computeRecurringMatches` not exported.

- [ ] **Step 4.3: Implement `computeRecurringMatches`**

Open `src/core/exports/analyzers/recurring.ts`. Append at the end:

```ts
import type { Transaction } from '@/core/domain/transaction';

export type ComputeRecurringInput = {
  rules: readonly RecurringRule[];
  transactions: readonly Transaction[];
  range: DateRange;
};

export function computeRecurringMatches(input: ComputeRecurringInput): RecurringMatch[] {
  const { rules, transactions, range } = input;

  // Index transactions by sourceRuleId for O(rules + transactions) total cost.
  const byRule = new Map<string, Transaction[]>();
  for (const t of transactions) {
    if (!t.sourceRuleId) continue;
    if (t.occurredAt < range.start || t.occurredAt > range.end) continue;
    const arr = byRule.get(t.sourceRuleId);
    if (arr) arr.push(t);
    else byRule.set(t.sourceRuleId, [t]);
  }

  const matches: RecurringMatch[] = rules.map((r) => {
    const txs = byRule.get(r.id) ?? [];
    const expectedOccurrences = expectedOccurrencesInRange(r, range);
    const expectedInRange = expectedOccurrences * r.amount;
    const periodTotal = txs.reduce((s, t) => s + t.amount, 0);
    return {
      ruleId: r.id,
      label: r.label,
      cadence: r.cadence,
      dayOfMonth: r.dayOfMonth,
      dayOfWeek: r.dayOfWeek,
      amount: r.amount,
      currency: r.currency,
      monthlyEquivalent: monthlyEquivalent(r.amount, r.cadence),
      expectedInRange,
      hits: txs.length,
      periodTotal,
      variance: periodTotal - expectedInRange,
      pausedAt: r.pausedAt,
    };
  });

  matches.sort((a, b) => {
    if (b.monthlyEquivalent !== a.monthlyEquivalent) return b.monthlyEquivalent - a.monthlyEquivalent;
    if (a.label !== b.label) return a.label.localeCompare(b.label);
    return a.ruleId.localeCompare(b.ruleId);
  });

  return matches;
}
```

- [ ] **Step 4.4: Run tests — expect PASS**

Run: `npx vitest run src/core/exports/analyzers/__tests__/recurring.test.ts`
Expected: PASS (all sub-tests).

- [ ] **Step 4.5: Commit**

```
git add src/core/exports/analyzers/recurring.ts src/core/exports/analyzers/__tests__/recurring.test.ts
git commit -m "feat(exports): add computeRecurringMatches analyzer"
```

---

## Task 5: `recurringRatio` metric

**Files:**
- Create: `src/core/analytics/metrics/recurringRatio.ts`
- Create: `src/core/analytics/metrics/__tests__/recurringRatio.test.ts`

- [ ] **Step 5.1: Write the failing test**

Create `src/core/analytics/metrics/__tests__/recurringRatio.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { recurringRatio } from '../recurringRatio';
import type { Transaction } from '@/core/domain/transaction';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

const tx = (overrides: Partial<Transaction> & Pick<Transaction, 'id'>): Transaction => ({
  kind: 'expense',
  amount: 1000,
  currency: 'BDT',
  accountId: 'a1',
  toAccountId: null,
  categoryId: 'c1',
  paymentMethod: null,
  note: null,
  location: null,
  receiptRef: null,
  occurredAt: '2026-05-15T12:00:00.000Z',
  timezone: 'Asia/Dhaka',
  sourceRuleId: null,
  createdAt: '2026-05-15T12:00:00.000Z',
  updatedAt: '2026-05-15T12:00:00.000Z',
  syncStatus: 'synced',
  ...overrides,
});

describe('recurringRatio', () => {
  it('zero-spend period → 0', () => {
    expect(recurringRatio({ transactions: [], range })).toBe(0);
  });

  it('all spend recurring → 1', () => {
    const txs = [tx({ id: '1', kind: 'recurring_instance', sourceRuleId: 'r1' })];
    expect(recurringRatio({ transactions: txs, range })).toBe(1);
  });

  it('half and half → 0.5', () => {
    const txs = [
      tx({ id: '1', amount: 1000, kind: 'recurring_instance', sourceRuleId: 'r1' }),
      tx({ id: '2', amount: 1000, kind: 'expense' }),
    ];
    expect(recurringRatio({ transactions: txs, range })).toBe(0.5);
  });

  it('ignores income and transfer kinds', () => {
    const txs = [
      tx({ id: 'inc', kind: 'income', sourceRuleId: 'r1', amount: 50000 }),
      tx({ id: 'xfr', kind: 'transfer', sourceRuleId: 'r1', amount: 50000 }),
      tx({ id: 'exp', kind: 'expense', amount: 1000 }),
    ];
    expect(recurringRatio({ transactions: txs, range })).toBe(0);
  });

  it('ignores transactions outside range', () => {
    const txs = [
      tx({ id: '1', kind: 'recurring_instance', sourceRuleId: 'r1', occurredAt: '2026-04-15T00:00:00.000Z' }),
      tx({ id: '2', kind: 'expense', occurredAt: '2026-05-15T00:00:00.000Z' }),
    ];
    expect(recurringRatio({ transactions: txs, range })).toBe(0);
  });
});
```

- [ ] **Step 5.2: Run test — expect FAIL**

Run: `npx vitest run src/core/analytics/metrics/__tests__/recurringRatio.test.ts`
Expected: FAIL (module not found).

- [ ] **Step 5.3: Implement metric**

Create `src/core/analytics/metrics/recurringRatio.ts`:

```ts
import type { Transaction } from '@/core/domain/transaction';
import type { DateRange } from '@/core/lib/dates';

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

type Input = {
  transactions: readonly Pick<Transaction, 'kind' | 'amount' | 'occurredAt' | 'sourceRuleId'>[];
  range: DateRange;
};

/**
 * Share of spending in the range that came from rule-linked transactions.
 * Returns 0 when total spend is zero (no NaN).
 */
export function recurringRatio(input: Input): number {
  let total = 0;
  let linked = 0;
  for (const t of input.transactions) {
    if (!SPENDING_KINDS.has(t.kind as 'expense')) continue;
    if (t.occurredAt < input.range.start || t.occurredAt > input.range.end) continue;
    total += t.amount;
    if (t.sourceRuleId !== null) linked += t.amount;
  }
  if (total === 0) return 0;
  return linked / total;
}
```

- [ ] **Step 5.4: Run test — expect PASS**

Run: `npx vitest run src/core/analytics/metrics/__tests__/recurringRatio.test.ts`
Expected: PASS.

- [ ] **Step 5.5: Wire into `DashboardMetrics`**

Open `src/core/analytics/pipelines/dashboardPipeline.ts`. Add the import after the other metric imports:

```ts
import { recurringRatio } from '@/core/analytics/metrics/recurringRatio';
```

Extend `DashboardMetrics`:

```ts
export type DashboardMetrics = {
  dailyBurn: number;
  monthlyBurn: number;
  totalSpend: number;
  income: number;
  runwayMonths: number | null;
  savingsRate: number | null;
  discretionaryRatio: number | null;
  mandatoryRatio: number | null;
  recurringRatio: number;
};
```

Inside `runDashboardPipeline`, extend the `metrics` object literal:

```ts
const metrics: DashboardMetrics = {
  dailyBurn: daily,
  monthlyBurn: monthly,
  totalSpend: spent,
  income,
  runwayMonths: runwayMonths({ accounts, transactions, monthlyBurn: monthly }),
  savingsRate: savingsRate({ transactions, range }),
  discretionaryRatio: discretionaryRatio({ transactions, categories, range }),
  mandatoryRatio: mandatoryRatio({ transactions, categories, range }),
  recurringRatio: recurringRatio({ transactions, range }),
};
```

- [ ] **Step 5.6: Run full vitest suite — expect PASS**

Run: `npx vitest run`
Expected: PASS. Existing snapshot tests for markdown/json may need to be re-recorded if they depend on full content — see Task 14/15. For now, only the new file's tests must pass and no existing test should regress on type errors.

If a snapshot does fail because the headline metrics block changed shape, defer to Tasks 14/15 — they cover those snapshots.

- [ ] **Step 5.7: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5.8: Commit**

```
git add src/core/analytics/metrics/recurringRatio.ts src/core/analytics/metrics/__tests__/recurringRatio.test.ts src/core/analytics/pipelines/dashboardPipeline.ts
git commit -m "feat(analytics): add recurringRatio metric"
```

---

## Task 6: Feature slice scaffolding — DTOs, labels, service

**Files:**
- Create: `src/features/recurring/dto.ts`
- Create: `src/features/recurring/labels.ts`
- Create: `src/features/recurring/service.ts`

- [ ] **Step 6.1: Write the DTOs**

Create `src/features/recurring/dto.ts`:

```ts
import { z } from 'zod';
import { CadenceSchema, RecurringRuleSchema } from '@/core/domain/recurringRule';

const Basics = z.object({
  label: RecurringRuleSchema.shape.label,
  amount: RecurringRuleSchema.shape.amount,
  currency: RecurringRuleSchema.shape.currency,
  accountId: RecurringRuleSchema.shape.accountId,
  categoryId: RecurringRuleSchema.shape.categoryId,
  kind: RecurringRuleSchema.shape.kind,
  cadence: CadenceSchema,
  dayOfMonth: RecurringRuleSchema.shape.dayOfMonth,
  dayOfWeek: RecurringRuleSchema.shape.dayOfWeek,
  startDate: RecurringRuleSchema.shape.startDate,
  endDate: RecurringRuleSchema.shape.endDate,
});

export const RecurringRuleBasicsInputSchema = Basics.superRefine((val, ctx) => {
  if (val.cadence === 'monthly' || val.cadence === 'yearly') {
    if (val.dayOfMonth === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dayOfMonth'], message: 'Day of month is required.' });
    }
  }
  if (val.cadence === 'weekly') {
    if (val.dayOfWeek === null) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['dayOfWeek'], message: 'Day of week is required.' });
    }
  }
  if (val.endDate !== null && Date.parse(val.endDate) < Date.parse(val.startDate)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'End date cannot be before start date.' });
  }
});
export type RecurringRuleBasicsInput = z.infer<typeof RecurringRuleBasicsInputSchema>;

export const CreateRecurringRuleInputSchema = RecurringRuleBasicsInputSchema;
export type CreateRecurringRuleInput = z.infer<typeof CreateRecurringRuleInputSchema>;

export const UpdateRecurringRuleInputSchema = Basics.partial()
  .extend({ id: RecurringRuleSchema.shape.id })
  .superRefine((val, ctx) => {
    if (val.endDate && val.startDate && Date.parse(val.endDate) < Date.parse(val.startDate)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['endDate'], message: 'End date cannot be before start date.' });
    }
  });
export type UpdateRecurringRuleInput = z.infer<typeof UpdateRecurringRuleInputSchema>;
```

- [ ] **Step 6.2: Write the labels**

Create `src/features/recurring/labels.ts`:

```ts
import type { Cadence } from '@/core/domain/recurringRule';

export const CADENCE_LABELS: Record<Cadence, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export const DAY_OF_WEEK_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function dayOfWeekLabel(d: number | null): string {
  if (d === null) return '—';
  if (d < 0 || d > 6) return '—';
  return DAY_OF_WEEK_LABELS[d];
}
```

- [ ] **Step 6.3: Write the service helper**

Create `src/features/recurring/service.ts`:

```ts
import { v7 as uuidv7 } from 'uuid';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { CreateRecurringRuleInput } from './dto';
import { nowIso } from '@/core/lib/dates';

export function buildRecurringRuleRow(input: CreateRecurringRuleInput): RecurringRule {
  const now = nowIso();
  return {
    id: uuidv7(),
    label: input.label,
    amount: input.amount,
    currency: input.currency,
    accountId: input.accountId,
    categoryId: input.categoryId,
    kind: input.kind,
    cadence: input.cadence,
    dayOfMonth: input.dayOfMonth,
    dayOfWeek: input.dayOfWeek,
    startDate: input.startDate,
    endDate: input.endDate,
    pausedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}
```

- [ ] **Step 6.4: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 6.5: Commit**

```
git add src/features/recurring/dto.ts src/features/recurring/labels.ts src/features/recurring/service.ts
git commit -m "feat(recurring): scaffold DTOs, labels, and service"
```

---

## Task 7: Server actions

**Files:**
- Create: `src/features/recurring/actions.ts`

- [ ] **Step 7.1: Write the actions**

Create `src/features/recurring/actions.ts`:

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
import {
  CreateRecurringRuleInputSchema,
  UpdateRecurringRuleInputSchema,
  type CreateRecurringRuleInput,
  type UpdateRecurringRuleInput,
} from './dto';
import { buildRecurringRuleRow } from './service';
import { nowIso } from '@/core/lib/dates';

function revalidate(): void {
  revalidatePath('/recurring');
  revalidatePath('/');
  revalidatePath('/exports');
  revalidatePath('/transactions');
}

export async function createRecurringRule(input: CreateRecurringRuleInput): Promise<RecurringRule> {
  const parsed = CreateRecurringRuleInputSchema.parse(input);
  const row = buildRecurringRuleRow(parsed);
  await db.insert(recurringRules).values(row);
  revalidate();
  return RecurringRuleSchema.parse(row);
}

export async function updateRecurringRule(input: UpdateRecurringRuleInput): Promise<void> {
  const parsed = UpdateRecurringRuleInputSchema.parse(input);
  const { id, ...rest } = parsed;
  await db
    .update(recurringRules)
    .set({ ...rest, updatedAt: nowIso() })
    .where(eq(recurringRules.id, id));
  revalidate();
}

export async function pauseRecurringRule(id: string): Promise<void> {
  const now = nowIso();
  await db
    .update(recurringRules)
    .set({ pausedAt: now, updatedAt: now })
    .where(eq(recurringRules.id, id));
  revalidate();
}

export async function resumeRecurringRule(id: string): Promise<void> {
  const now = nowIso();
  await db
    .update(recurringRules)
    .set({ pausedAt: null, updatedAt: now })
    .where(eq(recurringRules.id, id));
  revalidate();
}
```

- [ ] **Step 7.2: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 7.3: Commit**

```
git add src/features/recurring/actions.ts
git commit -m "feat(recurring): add CRUD server actions"
```

---

## Task 8: Queries + dump action

**Files:**
- Create: `src/features/recurring/queries.ts`
- Create: `src/features/recurring/sync-actions.ts`

- [ ] **Step 8.1: Write the queries**

Create `src/features/recurring/queries.ts`:

```ts
import 'server-only';
import { asc, eq, isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';

export async function listRecurringRules(includePaused = true): Promise<RecurringRule[]> {
  const rows = await db
    .select()
    .from(recurringRules)
    .where(includePaused ? undefined : isNull(recurringRules.pausedAt))
    .orderBy(asc(recurringRules.label));
  return rows.map((r) => RecurringRuleSchema.parse(r));
}

export async function recurringRuleById(id: string): Promise<RecurringRule | null> {
  const rows = await db.select().from(recurringRules).where(eq(recurringRules.id, id)).limit(1);
  if (rows.length === 0) return null;
  return RecurringRuleSchema.parse(rows[0]);
}

/**
 * Lite list for selectors in Quick-add and Edit. Only unpaused, sorted by label.
 */
export async function listRecurringRulesForSelector(): Promise<
  { id: string; label: string; amount: number; currency: string; accountId: string; categoryId: string | null; kind: 'expense' | 'income' }[]
> {
  const rows = await db
    .select({
      id: recurringRules.id,
      label: recurringRules.label,
      amount: recurringRules.amount,
      currency: recurringRules.currency,
      accountId: recurringRules.accountId,
      categoryId: recurringRules.categoryId,
      kind: recurringRules.kind,
    })
    .from(recurringRules)
    .where(isNull(recurringRules.pausedAt))
    .orderBy(asc(recurringRules.label));
  return rows;
}
```

- [ ] **Step 8.2: Write the dump action**

Create `src/features/recurring/sync-actions.ts`:

```ts
'use server';

import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';

export async function dumpRecurringRules(): Promise<RecurringRule[]> {
  const rows = await db.select().from(recurringRules);
  return rows.map((r) => RecurringRuleSchema.parse(r));
}
```

- [ ] **Step 8.3: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 8.4: Commit**

```
git add src/features/recurring/queries.ts src/features/recurring/sync-actions.ts
git commit -m "feat(recurring): add queries + dump server action"
```

---

## Task 9: Dexie schema v2 + hook + SyncProvider extension

**Files:**
- Modify: `src/core/dexie/db.ts`
- Create: `src/core/dexie/hooks/useRecurringRules.ts`
- Modify: `src/core/dexie/sync.ts`
- Modify: `src/app/_components/SyncProvider.tsx`
- Modify: `src/app/layout.tsx`

- [ ] **Step 9.1: Bump Dexie to v2 with the new table**

Open `src/core/dexie/db.ts`. Add the import:

```ts
import type { RecurringRule } from '@/core/domain/recurringRule';
```

Add a Table declaration in the class:

```ts
recurringRules!: Table<RecurringRule, string>;
```

Replace the constructor body with:

```ts
  constructor() {
    super('burnrate');
    this.version(1).stores({
      accounts: 'id, type, archivedAt',
      categories: 'id, parentId, nature, archivedAt',
      transactions:
        'id, occurredAt, accountId, categoryId, kind, syncStatus, [accountId+occurredAt], [categoryId+occurredAt]',
      tags: 'id, name',
      transaction_tags: '[transactionId+tagId], tagId',
      outbox: 'id, status, nextAttemptAt, createdAt',
      meta: 'key',
    });
    this.version(2).stores({
      recurringRules: 'id, accountId, categoryId, pausedAt, kind, cadence',
    });
  }
```

- [ ] **Step 9.2: Write the hook**

Create `src/core/dexie/hooks/useRecurringRules.ts`:

```ts
import 'client-only';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { RecurringRule } from '@/core/domain/recurringRule';

export function useRecurringRules(): RecurringRule[] | undefined {
  return useLiveQuery(() => db.recurringRules.toArray());
}
```

- [ ] **Step 9.3: Extend `SyncDumps` + `syncAll`**

Open `src/core/dexie/sync.ts`. Replace its content with:

```ts
import 'client-only';
import { db } from './db';
import type { Transaction, Account, Category } from '@/core/domain/transaction';
import type { RecurringRule } from '@/core/domain/recurringRule';

const SYNC_KEY = 'burnrate.syncedAt';
const SYNC_TTL_MS = 5 * 60 * 1000; // 5 minutes

export type SyncDumps = {
  transactions: () => Promise<Transaction[]>;
  accounts: () => Promise<Account[]>;
  categories: () => Promise<Category[]>;
  recurringRules: () => Promise<RecurringRule[]>;
};

export function getSyncAge(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(SYNC_KEY);
  if (!raw) return null;
  const ts = Number(raw);
  if (Number.isNaN(ts)) return null;
  return Date.now() - ts;
}

export function invalidateSync(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SYNC_KEY);
}

export async function syncAll(dumps: SyncDumps): Promise<void> {
  const age = getSyncAge();
  if (age !== null && age < SYNC_TTL_MS) return;

  const [transactions, accounts, categories, recurringRules] = await Promise.all([
    dumps.transactions(),
    dumps.accounts(),
    dumps.categories(),
    dumps.recurringRules(),
  ]);

  await Promise.all([
    db.transactions.bulkPut(transactions),
    db.accounts.bulkPut(accounts),
    db.categories.bulkPut(categories),
    db.recurringRules.bulkPut(recurringRules),
  ]);

  localStorage.setItem(SYNC_KEY, String(Date.now()));
}
```

- [ ] **Step 9.4: Extend `SyncProvider`**

Open `src/app/_components/SyncProvider.tsx`. Replace its content with:

```tsx
'use client';

import { useEffect } from 'react';
import { syncAll } from '@/core/dexie/sync';
import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { RecurringRule } from '@/core/domain/recurringRule';

type Props = {
  dumpTransactions: () => Promise<Transaction[]>;
  dumpAccounts: () => Promise<Account[]>;
  dumpCategories: () => Promise<Category[]>;
  dumpRecurringRules: () => Promise<RecurringRule[]>;
};

export function SyncProvider({
  dumpTransactions,
  dumpAccounts,
  dumpCategories,
  dumpRecurringRules,
}: Props) {
  useEffect(() => {
    syncAll({
      transactions: dumpTransactions,
      accounts: dumpAccounts,
      categories: dumpCategories,
      recurringRules: dumpRecurringRules,
    }).catch(console.error);
  }, [dumpTransactions, dumpAccounts, dumpCategories, dumpRecurringRules]);

  return null;
}
```

- [ ] **Step 9.5: Wire into layout**

Open `src/app/layout.tsx`. Add the import:

```ts
import { dumpRecurringRules } from '@/features/recurring/sync-actions';
```

In the `<SyncProvider …>` element, add the new prop:

```tsx
<SyncProvider
  dumpTransactions={dumpTransactions}
  dumpAccounts={dumpAccounts}
  dumpCategories={dumpCategories}
  dumpRecurringRules={dumpRecurringRules}
/>
```

- [ ] **Step 9.6: Typecheck + lint**

Run: `npx tsc --noEmit && npm run lint`
Expected: PASS.

- [ ] **Step 9.7: Commit**

```
git add src/core/dexie/db.ts src/core/dexie/hooks/useRecurringRules.ts src/core/dexie/sync.ts src/app/_components/SyncProvider.tsx src/app/layout.tsx
git commit -m "feat(dexie): add recurringRules table and sync"
```

---

## Task 10: `AddRuleForm` client component

**Files:**
- Create: `src/features/recurring/components/client/AddRuleForm.tsx`

- [ ] **Step 10.1: Write the form**

Create `src/features/recurring/components/client/AddRuleForm.tsx`:

```tsx
'use client';

import { useMemo, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { createRecurringRule } from '@/features/recurring/actions';
import { invalidateSync } from '@/core/dexie/sync';
import { toMinorUnits } from '@/core/lib/money';
import { CADENCE_LABELS, DAY_OF_WEEK_LABELS } from '@/features/recurring/labels';
import { RecurringRuleBasicsInputSchema, type RecurringRuleBasicsInput } from '@/features/recurring/dto';

export type AccountOption = { id: string; name: string; currency: string };
export type CategoryOption = { id: string; name: string; depth: 0 | 1 };

type Props = {
  accounts: AccountOption[];
  categories: CategoryOption[];
};

type FormShape = {
  label: string;
  amount: string;
  accountId: string;
  categoryId: string;
  kind: 'expense' | 'income';
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly';
  dayOfMonth: string;
  dayOfWeek: string;
  startDate: string;
  endDate: string;
};

export function AddRuleForm({ accounts, categories }: Props) {
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok' } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });

  const today = new Date().toISOString().slice(0, 10);

  const { register, handleSubmit, reset, watch, formState: { errors } } = useForm<FormShape>({
    defaultValues: {
      label: '',
      amount: '',
      accountId: accounts[0]?.id ?? '',
      categoryId: '',
      kind: 'expense',
      cadence: 'monthly',
      dayOfMonth: '',
      dayOfWeek: '',
      startDate: today,
      endDate: '',
    },
  });

  const cadence = watch('cadence');
  const accountId = watch('accountId');
  const currency = useMemo(
    () => accounts.find((a) => a.id === accountId)?.currency ?? 'BDT',
    [accountId, accounts],
  );

  const onSubmit = (values: FormShape) => {
    const amountMajor = Number(values.amount);
    if (!Number.isFinite(amountMajor) || amountMajor <= 0) {
      setStatus({ kind: 'err', msg: 'Amount must be a positive number.' });
      return;
    }
    const input: RecurringRuleBasicsInput = RecurringRuleBasicsInputSchema.parse({
      label: values.label.trim(),
      amount: toMinorUnits(amountMajor, currency),
      currency,
      accountId: values.accountId,
      categoryId: values.categoryId || null,
      kind: values.kind,
      cadence: values.cadence,
      dayOfMonth: values.cadence === 'monthly' || values.cadence === 'yearly' ? Number(values.dayOfMonth) : null,
      dayOfWeek: values.cadence === 'weekly' ? Number(values.dayOfWeek) : null,
      startDate: new Date(values.startDate + 'T12:00:00Z').toISOString(),
      endDate: values.endDate ? new Date(values.endDate + 'T12:00:00Z').toISOString() : null,
    });

    startTransition(async () => {
      try {
        await createRecurringRule(input);
        invalidateSync();
        reset({
          label: '',
          amount: '',
          accountId: values.accountId,
          categoryId: values.categoryId,
          kind: values.kind,
          cadence: values.cadence,
          dayOfMonth: values.dayOfMonth,
          dayOfWeek: values.dayOfWeek,
          startDate: today,
          endDate: '',
        });
        setStatus({ kind: 'ok' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="label">Label</Label>
          <Input id="label" placeholder="e.g. Rent" autoComplete="off" {...register('label', { required: true })} />
          {errors.label && <p className="text-xs text-danger">Required</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="amount">Amount ({currency})</Label>
          <Input id="amount" inputMode="decimal" placeholder="0" {...register('amount', { required: true })} />
          {errors.amount && <p className="text-xs text-danger">Required</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="accountId">Account</Label>
          <Select id="accountId" {...register('accountId', { required: true })}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="categoryId">Category (optional)</Label>
          <Select id="categoryId" {...register('categoryId')}>
            <option value="">— none —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.depth === 1 ? '    ' : ''}{c.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="kind">Kind</Label>
          <Select id="kind" {...register('kind')}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cadence">Cadence</Label>
          <Select id="cadence" {...register('cadence')}>
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((c) => (
              <option key={c} value={c}>{CADENCE_LABELS[c]}</option>
            ))}
          </Select>
        </div>
      </div>

      {(cadence === 'monthly' || cadence === 'yearly') && (
        <div className="space-y-1.5">
          <Label htmlFor="dayOfMonth">Day of month</Label>
          <Input id="dayOfMonth" inputMode="numeric" min={1} max={31} type="number" {...register('dayOfMonth', { required: true })} />
        </div>
      )}

      {cadence === 'weekly' && (
        <div className="space-y-1.5">
          <Label htmlFor="dayOfWeek">Day of week</Label>
          <Select id="dayOfWeek" {...register('dayOfWeek', { required: true })}>
            <option value="">Select…</option>
            {DAY_OF_WEEK_LABELS.map((d, i) => (
              <option key={i} value={i}>{d}</option>
            ))}
          </Select>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="startDate">Starts</Label>
          <Input id="startDate" type="date" {...register('startDate', { required: true })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="endDate">Ends (optional)</Label>
          <Input id="endDate" type="date" {...register('endDate')} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending} className="min-w-28">
          {isPending ? 'Saving…' : 'Add rule'}
        </Button>
        {status.kind === 'ok' && <span className="text-xs text-positive">Added.</span>}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
      </div>
    </form>
  );
}
```

- [ ] **Step 10.2: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 10.3: Commit**

```
git add src/features/recurring/components/client/AddRuleForm.tsx
git commit -m "feat(recurring): add AddRuleForm client component"
```

---

## Task 11: `RuleCard` client component

**Files:**
- Create: `src/features/recurring/components/client/RuleCard.tsx`

- [ ] **Step 11.1: Write the card**

Create `src/features/recurring/components/client/RuleCard.tsx`:

```tsx
'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { Pause, Pencil, Play, Save, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { formatMoneyDisplay } from '@/core/lib/money';
import { toMinorUnits } from '@/core/lib/money';
import {
  pauseRecurringRule,
  resumeRecurringRule,
  updateRecurringRule,
} from '@/features/recurring/actions';
import { invalidateSync } from '@/core/dexie/sync';
import { CADENCE_LABELS, DAY_OF_WEEK_LABELS, dayOfWeekLabel } from '@/features/recurring/labels';
import type { RecurringRule } from '@/core/domain/recurringRule';

export type AccountOption = { id: string; name: string; currency: string };
export type CategoryOption = { id: string; name: string };

type Props = {
  rule: RecurringRule;
  accounts: AccountOption[];
  categories: CategoryOption[];
};

type FormShape = {
  label: string;
  amount: string;
  accountId: string;
  categoryId: string;
  kind: 'expense' | 'income';
  cadence: 'daily' | 'weekly' | 'monthly' | 'yearly';
  dayOfMonth: string;
  dayOfWeek: string;
  startDate: string;
  endDate: string;
};

function isoToDateInput(iso: string): string {
  return iso.slice(0, 10);
}

export function RuleCard({ rule, accounts, categories }: Props) {
  const [isEditing, setIsEditing] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok'; msg: string } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });
  const paused = rule.pausedAt !== null;
  const account = accounts.find((a) => a.id === rule.accountId);
  const category = rule.categoryId ? categories.find((c) => c.id === rule.categoryId) : null;
  const currency = account?.currency ?? rule.currency;
  const amountMajor = (rule.amount / 100).toString();

  const { register, handleSubmit, watch, reset } = useForm<FormShape>({
    defaultValues: {
      label: rule.label,
      amount: amountMajor,
      accountId: rule.accountId,
      categoryId: rule.categoryId ?? '',
      kind: rule.kind,
      cadence: rule.cadence,
      dayOfMonth: rule.dayOfMonth?.toString() ?? '',
      dayOfWeek: rule.dayOfWeek?.toString() ?? '',
      startDate: isoToDateInput(rule.startDate),
      endDate: rule.endDate ? isoToDateInput(rule.endDate) : '',
    },
  });

  const cadence = watch('cadence');

  const onSubmit = (values: FormShape) => {
    startTransition(async () => {
      try {
        await updateRecurringRule({
          id: rule.id,
          label: values.label.trim(),
          amount: toMinorUnits(Number(values.amount), currency),
          currency,
          accountId: values.accountId,
          categoryId: values.categoryId || null,
          kind: values.kind,
          cadence: values.cadence,
          dayOfMonth:
            values.cadence === 'monthly' || values.cadence === 'yearly'
              ? Number(values.dayOfMonth)
              : null,
          dayOfWeek: values.cadence === 'weekly' ? Number(values.dayOfWeek) : null,
          startDate: new Date(values.startDate + 'T12:00:00Z').toISOString(),
          endDate: values.endDate ? new Date(values.endDate + 'T12:00:00Z').toISOString() : null,
        });
        invalidateSync();
        setIsEditing(false);
        setStatus({ kind: 'ok', msg: 'Saved.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save.' });
      }
    });
  };

  const togglePause = () => {
    startTransition(async () => {
      try {
        if (paused) await resumeRecurringRule(rule.id);
        else await pauseRecurringRule(rule.id);
        invalidateSync();
        setStatus({ kind: 'ok', msg: paused ? 'Resumed.' : 'Paused.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to update.' });
      }
    });
  };

  const cancelEdit = () => {
    reset();
    setIsEditing(false);
    setStatus({ kind: 'idle' });
  };

  const cadenceDetail =
    rule.cadence === 'monthly' || rule.cadence === 'yearly'
      ? `day ${rule.dayOfMonth ?? '—'}`
      : rule.cadence === 'weekly'
        ? dayOfWeekLabel(rule.dayOfWeek)
        : 'daily';

  return (
    <li className={`rounded-lg border border-border bg-card p-4 ${paused ? 'opacity-60' : ''}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            <p className="truncate font-medium">{rule.label}</p>
            <span className="text-xs uppercase tracking-wide text-muted-foreground">
              {CADENCE_LABELS[rule.cadence]} · {cadenceDetail}
            </span>
            {paused && <span className="text-xs text-muted-foreground">Paused</span>}
          </div>
          <p className="text-xs text-muted-foreground">
            {account?.name ?? '—'}
            {category ? ` → ${category.name}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <p className="mr-1 font-mono tabular-nums">{formatMoneyDisplay(rule.amount, currency)}</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            onClick={() => {
              setIsEditing((v) => !v);
              setStatus({ kind: 'idle' });
            }}
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={isPending} onClick={togglePause}>
            {paused ? <Play className="h-4 w-4" aria-hidden="true" /> : <Pause className="h-4 w-4" aria-hidden="true" />}
            {paused ? 'Resume' : 'Pause'}
          </Button>
        </div>
      </div>

      {isEditing && (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-3 rounded-md border border-border bg-muted/30 p-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`label-${rule.id}`}>Label</Label>
              <Input id={`label-${rule.id}`} {...register('label')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`amount-${rule.id}`}>Amount ({currency})</Label>
              <Input id={`amount-${rule.id}`} inputMode="decimal" {...register('amount')} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`accountId-${rule.id}`}>Account</Label>
              <Select id={`accountId-${rule.id}`} {...register('accountId')}>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`categoryId-${rule.id}`}>Category</Label>
              <Select id={`categoryId-${rule.id}`} {...register('categoryId')}>
                <option value="">— none —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`kind-${rule.id}`}>Kind</Label>
              <Select id={`kind-${rule.id}`} {...register('kind')}>
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`cadence-${rule.id}`}>Cadence</Label>
              <Select id={`cadence-${rule.id}`} {...register('cadence')}>
                {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((c) => (
                  <option key={c} value={c}>{CADENCE_LABELS[c]}</option>
                ))}
              </Select>
            </div>
          </div>

          {(cadence === 'monthly' || cadence === 'yearly') && (
            <div className="space-y-1.5">
              <Label htmlFor={`dayOfMonth-${rule.id}`}>Day of month</Label>
              <Input id={`dayOfMonth-${rule.id}`} type="number" min={1} max={31} {...register('dayOfMonth')} />
            </div>
          )}

          {cadence === 'weekly' && (
            <div className="space-y-1.5">
              <Label htmlFor={`dayOfWeek-${rule.id}`}>Day of week</Label>
              <Select id={`dayOfWeek-${rule.id}`} {...register('dayOfWeek')}>
                <option value="">Select…</option>
                {DAY_OF_WEEK_LABELS.map((d, i) => (
                  <option key={i} value={i}>{d}</option>
                ))}
              </Select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor={`startDate-${rule.id}`}>Starts</Label>
              <Input id={`startDate-${rule.id}`} type="date" {...register('startDate')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor={`endDate-${rule.id}`}>Ends (optional)</Label>
              <Input id={`endDate-${rule.id}`} type="date" {...register('endDate')} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" size="sm" disabled={isPending}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {isPending ? 'Saving…' : 'Save'}
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={isPending} onClick={cancelEdit}>
              <X className="h-4 w-4" aria-hidden="true" />
              Cancel
            </Button>
          </div>
        </form>
      )}

      {status.kind !== 'idle' && (
        <p
          className={`mt-3 text-xs ${status.kind === 'ok' ? 'text-positive' : 'text-danger'}`}
          aria-live="polite"
        >
          {status.msg}
        </p>
      )}
    </li>
  );
}
```

- [ ] **Step 11.2: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 11.3: Commit**

```
git add src/features/recurring/components/client/RuleCard.tsx
git commit -m "feat(recurring): add RuleCard client component"
```

---

## Task 12: `/recurring` page + list server component + NavBar link

**Files:**
- Create: `src/features/recurring/components/server/RecurringRulesList.tsx`
- Create: `src/app/recurring/page.tsx`
- Modify: `src/app/_components/NavBar.tsx`

- [ ] **Step 12.1: Write the server list**

Create `src/features/recurring/components/server/RecurringRulesList.tsx`:

```tsx
import { RuleCard } from '@/features/recurring/components/client/RuleCard';
import { listRecurringRules } from '@/features/recurring/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';

export async function RecurringRulesList() {
  const [rules, accounts, categories] = await Promise.all([
    listRecurringRules(true),
    listAccountsForSelector(),
    listCategoriesForSelector(),
  ]);

  const accountOpts = accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }));
  const categoryOpts = categories.map((c) => ({ id: c.id, name: c.name }));

  if (rules.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">
          No recurring rules yet. They power section 7 of your AI export.
        </p>
      </div>
    );
  }

  const active = rules.filter((r) => r.pausedAt === null);
  const paused = rules.filter((r) => r.pausedAt !== null);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-medium">Active rules</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active rules.</p>
        ) : (
          <ul className="grid gap-3">
            {active.map((rule) => (
              <RuleCard key={rule.id} rule={rule} accounts={accountOpts} categories={categoryOpts} />
            ))}
          </ul>
        )}
      </section>

      {paused.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">Paused</h2>
          <ul className="grid gap-3">
            {paused.map((rule) => (
              <RuleCard key={rule.id} rule={rule} accounts={accountOpts} categories={categoryOpts} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
```

Note: `listCategoriesForSelector` exists in `src/features/categories/queries.ts:26` and returns `FlatCategory[]` (which is `Category & { depth: 0 | 1 }`). Use `c.depth` directly when constructing `CategoryOption[]` — do not derive from `parentId`.

- [ ] **Step 12.2: Write the page**

Create `src/app/recurring/page.tsx`:

```tsx
import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AddRuleForm } from '@/features/recurring/components/client/AddRuleForm';
import { RecurringRulesList } from '@/features/recurring/components/server/RecurringRulesList';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';

export const dynamic = 'force-dynamic';

export default async function RecurringPage() {
  const [accounts, categories] = await Promise.all([
    listAccountsForSelector(),
    listCategoriesForSelector(),
  ]);

  const accountOpts = accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }));
  // listCategoriesForSelector returns FlatCategory[] which already has .depth (0 | 1).
  const categoryOpts = categories.map((c) => ({ id: c.id, name: c.name, depth: c.depth }));

  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <NavBar />

      <header className="mb-8 space-y-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{APP_NAME}</p>
        <h1 className="font-display text-foreground">Recurring</h1>
        <p className="text-sm text-muted-foreground">
          Declare rent, salary, subscriptions. Linked transactions feed section 7 of the AI export.
        </p>
      </header>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Add new rule</CardTitle>
        </CardHeader>
        <CardContent>
          <AddRuleForm accounts={accountOpts} categories={categoryOpts} />
        </CardContent>
      </Card>

      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <RecurringRulesList />
      </Suspense>
    </main>
  );
}
```

Note: `listCategoriesForSelector` returns `FlatCategory[]` with a `.depth` field — use it directly (see `src/app/page.tsx:38` for the same pattern).

- [ ] **Step 12.3: Add Recurring link to NavBar**

Open `src/app/_components/NavBar.tsx`. In the `NAV_LINKS` array, insert between Categories and Exports:

```ts
const NAV_LINKS: { href: Route; label: string }[] = [
  { href: '/', label: 'Home' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/accounts', label: 'Accounts' },
  { href: '/categories', label: 'Categories' },
  { href: '/recurring' as Route, label: 'Recurring' },
  { href: '/exports', label: 'Exports' },
  { href: '/settings' as Route, label: 'Settings' },
];
```

- [ ] **Step 12.4: Build + typecheck**

Run: `npx tsc --noEmit && npm run lint`
Expected: PASS. If `listCategoriesForSelector` does not exist, this is the time to find the actual name (e.g., grep `categoriesForSelector` in the categories feature) and replace both imports.

- [ ] **Step 12.5: Commit**

```
git add src/features/recurring/components/server/RecurringRulesList.tsx src/app/recurring/page.tsx src/app/_components/NavBar.tsx
git commit -m "feat(recurring): /recurring page, list, and NavBar link"
```

---

## Task 13: Pipeline integration — `BuildBundleInput`, `RangeExporter`, `features/exports/actions`

**Files:**
- Modify: `src/core/exports/analyzers/analysisBundle.ts`
- Modify: `src/core/exports/exporters/RangeExporter.ts`
- Modify: `src/features/exports/actions.ts`

- [ ] **Step 13.1: Extend `BuildBundleInput` and `AnalysisBundle`**

Open `src/core/exports/analyzers/analysisBundle.ts`. Add at the top with the other imports:

```ts
import type { RecurringRule } from '@/core/domain/recurringRule';
import { computeRecurringMatches, type RecurringMatch } from './recurring';
```

Update the `AnalysisBundle` type to include `recurring`:

```ts
export type AnalysisBundle = {
  range: DateRange;
  priorRange: DateRange | null;
  current: DashboardData;
  prior: DashboardData | null;
  accountsSnapshot: AccountSnapshot[];
  rawTransactions: Transaction[];
  recurring: RecurringMatch[];
  meta: {
    currency: string;
    timezone: string;
    transactionCount: number;
    schemaVersion: '1.0.0';
    generatedAt: string;
    sourceHash: string;
  };
};
```

Update `BuildBundleInput`:

```ts
export type BuildBundleInput = {
  transactions: readonly Transaction[];
  accounts: readonly Account[];
  categories: readonly Category[];
  recurringRules: readonly RecurringRule[];
  range: DateRange;
  generatedAt: string;
  currency: string;
  timezone: string;
};
```

Update `buildAnalysisBundle` to destructure the new input and compute matches. Inside the function, after the existing `rawTransactions` computation, add:

```ts
const activeRules = input.recurringRules.filter((r) => r.currency === currency);
const recurring = computeRecurringMatches({
  rules: activeRules,
  transactions,
  range,
});
```

Add `recurring` to the returned object:

```ts
return {
  range,
  priorRange,
  current,
  prior,
  accountsSnapshot,
  rawTransactions,
  recurring,
  meta: { /* unchanged */ },
};
```

- [ ] **Step 13.2: Extend `RangeExporter`**

Open `src/core/exports/exporters/RangeExporter.ts`. Add import:

```ts
import type { RecurringRule } from '@/core/domain/recurringRule';
```

Update `ExporterInput`:

```ts
export type ExporterInput = {
  request: ExportRequest;
  transactions: readonly Transaction[];
  accounts: readonly Account[];
  categories: readonly Category[];
  recurringRules: readonly RecurringRule[];
};
```

Update the `buildAnalysisBundle` call inside `runRangeExporter`:

```ts
const bundle = buildAnalysisBundle({
  transactions: input.transactions,
  accounts: input.accounts,
  categories: input.categories,
  recurringRules: input.recurringRules,
  range: input.request.range,
  generatedAt: input.request.generatedAt,
  currency: input.request.currency,
  timezone: input.request.timezone,
});
```

- [ ] **Step 13.3: Extend `features/exports/actions.ts`**

Open `src/features/exports/actions.ts`. Add the import:

```ts
import { recurringRules as recurringRulesTable } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
```

Replace the `Promise.all` block with:

```ts
const [txRows, accountRows, categoryRows, ruleRows] = await Promise.all([
  db.select().from(transactions),
  db.select().from(accounts).where(isNull(accounts.archivedAt)),
  db.select().from(categories),
  db.select().from(recurringRulesTable),
]);

const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
const acct: Account[] = accountRows.map((r) => AccountSchema.parse(r));
const cat: Category[] = categoryRows.map((r) => CategorySchema.parse(r));
const rules: RecurringRule[] = ruleRows.map((r) => RecurringRuleSchema.parse(r));
```

Update the `runRangeExporter` call to include `recurringRules: rules`:

```ts
return await runRangeExporter({
  request: { /* unchanged */ },
  transactions: tx,
  accounts: acct,
  categories: cat,
  recurringRules: rules,
});
```

- [ ] **Step 13.4: Update existing exporter tests to pass empty rules**

Open `src/core/exports/formatters/__tests__/markdown.test.ts`. In each call to `runRangeExporter`, add `recurringRules: []` alongside `transactions`, `accounts`, `categories`. The test fixture currently includes:

```ts
const artifact = await runRangeExporter({
  request: { /* … */ },
  transactions: FIXTURE_TX,
  accounts: ACCOUNTS,
  categories: CATEGORIES,
});
```

Change to:

```ts
const artifact = await runRangeExporter({
  request: { /* … */ },
  transactions: FIXTURE_TX,
  accounts: ACCOUNTS,
  categories: CATEGORIES,
  recurringRules: [],
});
```

Apply the same change to every test in `markdown.test.ts`, `json.test.ts`, and `csv.test.ts` that calls `runRangeExporter`.

- [ ] **Step 13.5: Run vitest and typecheck**

Run: `npx tsc --noEmit && npx vitest run`
Expected: PASS. Both should be green now — section 7 markdown still renders the placeholder text (Task 14 changes it).

- [ ] **Step 13.6: Commit**

```
git add src/core/exports/analyzers/analysisBundle.ts src/core/exports/exporters/RangeExporter.ts src/features/exports/actions.ts src/core/exports/formatters/__tests__/markdown.test.ts src/core/exports/formatters/__tests__/json.test.ts src/core/exports/formatters/__tests__/csv.test.ts
git commit -m "feat(exports): wire recurringRules through analysisBundle"
```

---

## Task 14: Markdown formatter — section 7 + headline `recurringRatio` row

**Files:**
- Modify: `src/core/exports/formatters/markdown.ts`
- Modify: `src/core/exports/formatters/__tests__/markdown.test.ts`

- [ ] **Step 14.1: Add the failing test**

Open `src/core/exports/formatters/__tests__/markdown.test.ts`. Append a new top-level test block (after the existing describe blocks):

```ts
import type { RecurringRule } from '@/core/domain/recurringRule';

const recurringRule = (overrides: Partial<RecurringRule> & Pick<RecurringRule, 'id' | 'label'>): RecurringRule => ({
  amount: 28000,
  currency: 'BDT',
  accountId: 'A',
  categoryId: 'rent',
  kind: 'expense',
  cadence: 'monthly',
  dayOfMonth: 5,
  dayOfWeek: null,
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: null,
  pausedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('section 7 — Recurring Detected', () => {
  it('renders an empty-state line when no rules exist', async () => {
    const artifact = await runRangeExporter({
      request: {
        range,
        format: 'markdown',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: FIXTURE_TX,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
      recurringRules: [],
    });
    expect(artifact.content).toContain('## 7. Recurring Detected');
    expect(artifact.content).toContain('_No active recurring rules in this period._');
  });

  it('renders the table when rules exist with hits and variance', async () => {
    const rules: RecurringRule[] = [
      recurringRule({ id: 'rent', label: 'Rent' }),
      recurringRule({ id: 'netflix', label: 'Netflix', amount: 560, dayOfMonth: 18 }),
    ];
    const linkedTx = tx({
      id: 'tx-rent',
      kind: 'recurring_instance',
      sourceRuleId: 'rent',
      amount: 28000,
      occurredAt: '2026-05-05T10:00:00.000Z',
      accountId: 'A',
      categoryId: 'rent',
    });
    const artifact = await runRangeExporter({
      request: {
        range,
        format: 'markdown',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: [...FIXTURE_TX, linkedTx],
      accounts: ACCOUNTS,
      categories: CATEGORIES,
      recurringRules: rules,
    });
    expect(artifact.content).toContain('## 7. Recurring Detected');
    expect(artifact.content).toContain('Rent');
    expect(artifact.content).toContain('Netflix');
    expect(artifact.content).toContain('| Label | Cadence | Day | Amount | Monthly equiv | Hits | Period total | Variance |');
  });

  it('headline metrics include Recurring % of spend', async () => {
    const artifact = await runRangeExporter({
      request: {
        range,
        format: 'markdown',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: FIXTURE_TX,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
      recurringRules: [],
    });
    expect(artifact.content).toContain('Recurring % of spend');
  });
});
```

- [ ] **Step 14.2: Run tests — expect FAIL**

Run: `npx vitest run src/core/exports/formatters/__tests__/markdown.test.ts`
Expected: FAIL on the new assertions (table header / Recurring % of spend).

- [ ] **Step 14.3: Replace `section7Recurring`**

Open `src/core/exports/formatters/markdown.ts`. Replace the `section7Recurring()` function:

```ts
function section7Recurring(bundle: AnalysisBundle): string {
  if (bundle.recurring.length === 0) {
    return '## 7. Recurring Detected\n\n_No active recurring rules in this period._';
  }

  const cur = bundle.meta.currency;

  const dayCell = (m: typeof bundle.recurring[number]): string => {
    if (m.cadence === 'monthly' || m.cadence === 'yearly') return m.dayOfMonth?.toString() ?? '—';
    if (m.cadence === 'weekly') return dayOfWeekShort(m.dayOfWeek);
    return '—';
  };

  const rows = bundle.recurring.map(
    (m) =>
      `| ${m.label} | ${m.cadence} | ${dayCell(m)} | ${formatMoneyExport(m.amount, cur)} | ${formatMoneyExport(m.monthlyEquivalent, cur)} | ${m.hits} | ${formatMoneyExport(m.periodTotal, cur)} | ${formatDelta(m.variance, cur)} |`,
  );

  const expectedSum = bundle.recurring.reduce((s, m) => s + m.monthlyEquivalent, 0);
  const actualSum = bundle.recurring.reduce((s, m) => s + m.periodTotal, 0);
  const varianceSum = bundle.recurring.reduce((s, m) => s + m.variance, 0);
  const footer = `> ${bundle.recurring.length} active rules · ${formatMoneyExport(expectedSum, cur)} / month expected · ${formatMoneyExport(actualSum, cur)} actual this period (${formatDelta(varianceSum, cur)}).`;

  return [
    '## 7. Recurring Detected',
    '',
    '| Label | Cadence | Day | Amount | Monthly equiv | Hits | Period total | Variance |',
    '|---|---|---|---:|---:|---:|---:|---:|',
    ...rows,
    '',
    footer,
  ].join('\n');
}

function dayOfWeekShort(d: number | null): string {
  if (d === null) return '—';
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d] ?? '—';
}
```

Update the `sectionBuilders` array entry for section 7:

```ts
{ num: 7, build: () => section7Recurring(bundle) },
```

(Replaces the previous no-arg call.)

- [ ] **Step 14.4: Add `Recurring % of spend` row to headline metrics**

In the same `markdown.ts`, find `section2Headline`. After the existing rows in the `rows` array, before the final `]`, add:

```ts
['Recurring % of spend', pct(m.recurringRatio), p ? pct(p.recurringRatio) : '—', deltaPp(m.recurringRatio, p?.recurringRatio ?? null)],
```

(Use the existing `pct` and `deltaPp` helpers in this file.)

- [ ] **Step 14.5: Run tests — expect PASS**

Run: `npx vitest run src/core/exports/formatters/__tests__/markdown.test.ts`
Expected: PASS.

- [ ] **Step 14.6: Commit**

```
git add src/core/exports/formatters/markdown.ts src/core/exports/formatters/__tests__/markdown.test.ts
git commit -m "feat(exports): markdown section 7 + recurringRatio headline row"
```

---

## Task 15: JSON formatter — `recurring[]` + `recurringRatio` in metrics

**Files:**
- Modify: `src/core/exports/formatters/json.ts`
- Modify: `src/core/exports/formatters/__tests__/json.test.ts`

- [ ] **Step 15.1: Add the failing test block**

Open `src/core/exports/formatters/__tests__/json.test.ts`. Append:

```ts
import type { RecurringRule } from '@/core/domain/recurringRule';
import { RecurringMatchSchema } from '@/core/exports/analyzers/recurring';

const recurringRule = (overrides: Partial<RecurringRule> & Pick<RecurringRule, 'id' | 'label'>): RecurringRule => ({
  amount: 28000,
  currency: 'BDT',
  accountId: 'A',
  categoryId: 'rent',
  kind: 'expense',
  cadence: 'monthly',
  dayOfMonth: 5,
  dayOfWeek: null,
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: null,
  pausedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('JSON — recurring + recurringRatio', () => {
  it('emits recurring[] with the canonical field order', async () => {
    const rule = recurringRule({ id: 'rent', label: 'Rent' });
    const linkedTx = tx({
      id: 'tx-rent',
      kind: 'recurring_instance',
      sourceRuleId: 'rent',
      amount: 28000,
      occurredAt: '2026-05-05T10:00:00.000Z',
      accountId: 'A',
      categoryId: 'rent',
    });
    const artifact = await runRangeExporter({
      request: {
        range,
        format: 'json',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: [...FIXTURE_TX, linkedTx],
      accounts: ACCOUNTS,
      categories: CATEGORIES,
      recurringRules: [rule],
    });
    const parsed = JSON.parse(artifact.content);
    expect(Array.isArray(parsed.recurring)).toBe(true);
    expect(parsed.recurring).toHaveLength(1);
    expect(parsed.recurring[0]).toMatchObject({
      ruleId: 'rent',
      label: 'Rent',
      cadence: 'monthly',
      dayOfMonth: 5,
      dayOfWeek: null,
      amount: 28000,
      currency: 'BDT',
      hits: 1,
      periodTotal: 28000,
    });
    // Zod round-trip — every emitted match parses cleanly.
    for (const m of parsed.recurring) {
      RecurringMatchSchema.parse(m);
    }
  });

  it('emits recurringRatio at the top level and inside priorPeriod', async () => {
    const artifact = await runRangeExporter({
      request: {
        range,
        format: 'json',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: FIXTURE_TX,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
      recurringRules: [],
    });
    const parsed = JSON.parse(artifact.content);
    expect(typeof parsed.metrics.recurringRatio).toBe('number');
    expect(parsed.metrics.priorPeriod.recurringRatio).toBeDefined();
  });
});
```

(Reuse the existing `tx`, `account`, `category`, `FIXTURE_TX`, `ACCOUNTS`, `CATEGORIES`, `range`, `generatedAt` from earlier in the file. If they are inside a `describe` block, move shared fixtures to module scope or duplicate them inside this `describe`.)

- [ ] **Step 15.2: Run test — expect FAIL**

Run: `npx vitest run src/core/exports/formatters/__tests__/json.test.ts`
Expected: FAIL — `recurring` is currently `[]` and `recurringRatio` is missing.

- [ ] **Step 15.3: Update `formatJson`**

Open `src/core/exports/formatters/json.ts`. Replace the entire `formatJson` function body's `out` object literal to include `recurringRatio` in both metrics blocks and replace the recurring placeholder:

Inside the `metrics:` block, add `recurringRatio` after `mandatoryRatio` in both the current-period and `priorPeriod` shapes:

```ts
metrics: {
  dailyBurn: m.dailyBurn,
  monthlyBurn: m.monthlyBurn,
  totalSpend: m.totalSpend,
  income: m.income,
  runwayMonths: finiteOrNull(m.runwayMonths),
  savingsRate: m.savingsRate,
  discretionaryRatio: m.discretionaryRatio,
  mandatoryRatio: m.mandatoryRatio,
  recurringRatio: m.recurringRatio,
  priorPeriod: p
    ? {
        dailyBurn: p.dailyBurn,
        monthlyBurn: p.monthlyBurn,
        totalSpend: p.totalSpend,
        income: p.income,
        runwayMonths: finiteOrNull(p.runwayMonths),
        savingsRate: p.savingsRate,
        discretionaryRatio: p.discretionaryRatio,
        mandatoryRatio: p.mandatoryRatio,
        recurringRatio: p.recurringRatio,
      }
    : null,
},
```

Replace `recurring: [],` with:

```ts
recurring: bundle.recurring.map((m) => ({
  ruleId: m.ruleId,
  label: m.label,
  cadence: m.cadence,
  dayOfMonth: m.dayOfMonth,
  dayOfWeek: m.dayOfWeek,
  amount: m.amount,
  currency: m.currency,
  monthlyEquivalent: m.monthlyEquivalent,
  expectedInRange: m.expectedInRange,
  hits: m.hits,
  periodTotal: m.periodTotal,
  variance: m.variance,
  pausedAt: m.pausedAt,
})),
```

- [ ] **Step 15.4: Run vitest — expect PASS**

Run: `npx vitest run src/core/exports/formatters/__tests__/json.test.ts`
Expected: PASS.

- [ ] **Step 15.5: Commit**

```
git add src/core/exports/formatters/json.ts src/core/exports/formatters/__tests__/json.test.ts
git commit -m "feat(exports): json populates recurring[] and recurringRatio"
```

---

## Task 16: Quick-add — `Recurring rule` selector + `sourceRuleId` stamping

**Files:**
- Modify: `src/features/expenses/dto.ts`
- Modify: `src/features/expenses/service.ts`
- Modify: `src/features/expenses/actions.ts`
- Modify: `src/features/expenses/offline.ts`
- Modify: `src/features/expenses/components/client/QuickAddForm.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 16.1: Add `sourceRuleId` to `CreateTransactionInputSchema`**

Open `src/features/expenses/dto.ts`. Inside `CreateTransactionInputSchema`'s inner `z.object({...})` (before the `superRefine`), add the field next to `timezone`:

```ts
export const CreateTransactionInputSchema = z
  .object({
    kind: MvpTransactionKindSchema,
    amount: z.number().int().positive(),
    currency: z.string().length(3),
    accountId: z.string().min(1),
    toAccountId: z.string().min(1).nullable().optional(),
    categoryId: z.string().min(1).nullable().optional(),
    note: z.string().max(500).nullable().optional(),
    occurredAt: z.string().datetime({ offset: true }),
    timezone: z.string().min(1),
    sourceRuleId: z.string().min(1).nullable().optional(),
  })
  .superRefine(/* unchanged */);
```

No change needed to `UpdateTransactionFullInputSchema` — it derives from `CreateTransactionInputSchema._def.schema.extend({ id })` and inherits the new field automatically.

- [ ] **Step 16.2: Forward `sourceRuleId` in `buildTransactionRow`**

Open `src/features/expenses/service.ts`. Currently `sourceRuleId: null` is hardcoded. Change to:

```ts
sourceRuleId: input.sourceRuleId ?? null,
```

This is the single fix that propagates `sourceRuleId` through both `createTransaction` (server) and `enqueueCreate` (client) — both call `buildTransactionRow`.

- [ ] **Step 16.3: Add `sourceRuleId` to `updateTransaction` action**

Open `src/features/expenses/actions.ts`. Inside `updateTransaction`, extend the `.set({...})` block to include the field. Replace the existing object with:

```ts
await db
  .update(transactions)
  .set({
    kind: parsed.kind,
    amount: parsed.amount,
    currency: parsed.currency,
    accountId: parsed.accountId,
    toAccountId: parsed.toAccountId ?? null,
    categoryId: parsed.categoryId ?? null,
    note: parsed.note ?? null,
    occurredAt: parsed.occurredAt,
    timezone: parsed.timezone,
    sourceRuleId: parsed.sourceRuleId ?? null,
    updatedAt: nowIso(),
  })
  .where(eq(transactions.id, parsed.id));
```

`applyOutboxCreate` accepts a full `Transaction` row and Zod-parses it — no change needed.

- [ ] **Step 16.4: Forward `sourceRuleId` in `enqueueUpdate`**

Open `src/features/expenses/offline.ts`. Update the `db.transactions.update(...)` literal AND the outbox `payload` object in `enqueueUpdate`. Both need `sourceRuleId: input.sourceRuleId ?? null` added in the same shape as the existing fields. Replace `enqueueUpdate` with:

```ts
export async function enqueueUpdate(input: UpdateTransactionFullInput): Promise<void> {
  await db.transactions.update(input.id, {
    kind: input.kind,
    amount: input.amount,
    currency: input.currency,
    accountId: input.accountId,
    toAccountId: input.toAccountId ?? null,
    categoryId: input.categoryId ?? null,
    note: input.note ?? null,
    occurredAt: input.occurredAt,
    timezone: input.timezone,
    sourceRuleId: input.sourceRuleId ?? null,
    updatedAt: nowIso(),
    syncStatus: 'pending',
  });
  const payload = {
    id: input.id,
    kind: input.kind,
    amount: input.amount,
    currency: input.currency,
    accountId: input.accountId,
    toAccountId: input.toAccountId ?? null,
    categoryId: input.categoryId ?? null,
    note: input.note ?? null,
    occurredAt: input.occurredAt,
    timezone: input.timezone,
    sourceRuleId: input.sourceRuleId ?? null,
  };
  await db.outbox.add(makeOutboxRow('update', payload));
}
```

`enqueueCreate` already calls `buildTransactionRow` (fixed in Step 16.2), so no change needed there.

- [ ] **Step 16.5: Extend `QuickAddForm` props and `EditInitialValues`**

Open `src/features/expenses/components/client/QuickAddForm.tsx`. Add the new prop type at the top of the file (near `QuickAddAccount`):

```ts
export type QuickAddRecurringRule = {
  id: string;
  label: string;
  amount: number;
  currency: string;
  accountId: string;
  categoryId: string | null;
  kind: 'expense' | 'income';
};
```

Extend the existing `EditInitialValues` type with `sourceRuleId`:

```ts
export type EditInitialValues = {
  kind: 'expense' | 'income' | 'transfer';
  amountDisplay: string;
  accountId: string;
  toAccountId: string;
  categoryId: string;
  note: string;
  date: string;
  sourceRuleId: string;
};
```

Add to `Props` (default empty array since older callers may not yet pass it):

```ts
recurringRules?: QuickAddRecurringRule[];
```

Update the function signature to destructure `recurringRules = []`.

- [ ] **Step 16.6: Add `sourceRuleId` to the form schema**

In the same file, extend `FormSchema`:

```ts
const FormSchema = z
  .object({
    kind: z.enum(['expense', 'income', 'transfer']),
    amount: z
      .string()
      .min(1, 'Required')
      .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Must be a positive number'),
    accountId: z.string().min(1, 'Required'),
    toAccountId: z.string().optional(),
    categoryId: z.string().optional(),
    note: z.string().max(500).optional(),
    date: z.string().min(1),
    sourceRuleId: z.string().optional(),
  })
  .superRefine(/* unchanged */);
```

Extend `createDefaults` to include `sourceRuleId: ''`. Extend `editDefaults` to include `sourceRuleId: editInitialValues?.sourceRuleId ?? ''`.

- [ ] **Step 16.7: Render the optional selector**

In the JSX, before the kind radio group, add:

```tsx
{recurringRules.length > 0 && (
  <div className="space-y-1.5">
    <Label htmlFor="sourceRuleId">Recurring rule (optional)</Label>
    <Select
      id="sourceRuleId"
      {...register('sourceRuleId')}
      onChange={(e) => {
        const id = e.target.value;
        if (!id) return;
        const rule = recurringRules.find((r) => r.id === id);
        if (!rule) return;
        setValue('amount', (rule.amount / 100).toString());
        setValue('accountId', rule.accountId);
        if (rule.categoryId) setValue('categoryId', rule.categoryId);
        setValue('kind', rule.kind === 'income' ? 'income' : 'expense');
      }}
    >
      <option value="">— none —</option>
      {recurringRules.map((r) => (
        <option key={r.id} value={r.id}>{r.label}</option>
      ))}
    </Select>
  </div>
)}
```

- [ ] **Step 16.8: Stamp the right `kind` + `sourceRuleId` on submit**

Inside `onSubmit`, before `enqueueCreate`/`enqueueUpdate`, derive the actual stored kind. If the user picks a rule and then changes `kind` to something inconsistent (e.g., `transfer`), clear the rule link — explicit per the spec:

```ts
const selectedRule = values.sourceRuleId
  ? recurringRules.find((r) => r.id === values.sourceRuleId)
  : null;
const ruleMatchesForm =
  selectedRule !== null &&
  ((selectedRule.kind === 'expense' && values.kind === 'expense') ||
    (selectedRule.kind === 'income' && values.kind === 'income'));
const storedKind: 'expense' | 'income' | 'transfer' | 'recurring_instance' =
  ruleMatchesForm
    ? selectedRule!.kind === 'expense'
      ? 'recurring_instance'
      : 'income'
    : values.kind;
const sourceRuleId = ruleMatchesForm ? selectedRule!.id : null;
```

Pass `kind: storedKind` and `sourceRuleId` into both `enqueueCreate` and `enqueueUpdate` calls. (Replace `kind: values.kind` with `kind: storedKind` in both branches; add `sourceRuleId` to both call sites.) The `enqueueUpdate` call uses `UpdateTransactionFullInputSchema` shape which now accepts `sourceRuleId` via the DTO change in Step 16.1.

- [ ] **Step 16.9: Pass the rule list from home page**

Open `src/app/page.tsx`. Add the import:

```ts
import { listRecurringRulesForSelector } from '@/features/recurring/queries';
```

In the page's data-loading block, extend the `Promise.all` to include `listRecurringRulesForSelector()`:

```ts
const [accounts, categories, recurringRules] = await Promise.all([
  listAccountsForSelector(),
  listCategoriesForSelector(),
  listRecurringRulesForSelector(),
]);
```

Forward the result on the `<QuickAddForm …>` element:

```tsx
<QuickAddForm
  accounts={accounts}
  categories={categories.map((c) => ({ id: c.id, name: c.name, depth: c.depth }))}
  defaultAccountId={firstAccountId}
  defaultCategoryId={firstCategoryId}
  initialDate={todayIso}
  recurringRules={recurringRules}
/>
```

- [ ] **Step 16.10: Build + typecheck + tests**

Run: `npx tsc --noEmit && npm run lint && npx vitest run`
Expected: PASS. The existing tests do not exercise `recurringRules` in QuickAddForm; only types must check out.

- [ ] **Step 16.11: Commit**

```
git add src/features/expenses/dto.ts src/features/expenses/service.ts src/features/expenses/actions.ts src/features/expenses/offline.ts src/features/expenses/components/client/QuickAddForm.tsx src/app/page.tsx
git commit -m "feat(expenses): QuickAdd stamps sourceRuleId + kind from recurring rule"
```

---

## Task 17: Edit page — recurring rule selector wiring

`EditInitialValues` was already extended with `sourceRuleId` in Task 16.5, and `QuickAddForm` already accepts an optional `recurringRules` prop. This task wires the data through the edit route.

**Files:**
- Modify: `src/app/transactions/[id]/edit/page.tsx`
- Modify: `src/features/expenses/components/client/EditTransactionClient.tsx`

- [ ] **Step 17.1: Load rules in the edit page**

Open `src/app/transactions/[id]/edit/page.tsx`. Add the import:

```ts
import { listRecurringRulesForSelector } from '@/features/recurring/queries';
```

Extend the existing `Promise.all` to include the rule fetch:

```ts
const [tx, accounts, flatCats, recurringRules] = await Promise.all([
  transactionById(id),
  listAccountsForSelector(),
  listCategoriesForSelector(),
  listRecurringRulesForSelector(),
]);
```

Add `sourceRuleId: tx.sourceRuleId ?? ''` to the `initialValues` object:

```tsx
initialValues={{
  kind: txKind,
  amountDisplay,
  accountId: tx.accountId,
  toAccountId: tx.toAccountId ?? '',
  categoryId: tx.categoryId ?? '',
  note: tx.note ?? '',
  date,
  sourceRuleId: tx.sourceRuleId ?? '',
}}
```

Pass the rules to `EditTransactionClient` via a new prop:

```tsx
<EditTransactionClient
  transactionId={tx.id}
  accounts={accounts}
  categories={categories}
  initialValues={{ /* as above */ }}
  recurringRules={recurringRules}
/>
```

- [ ] **Step 17.2: Forward in `EditTransactionClient`**

Open `src/features/expenses/components/client/EditTransactionClient.tsx`. Replace the component body with:

```tsx
'use client';

import {
  QuickAddForm,
  type QuickAddAccount,
  type QuickAddCategory,
  type QuickAddRecurringRule,
  type EditInitialValues,
} from './QuickAddForm';

type Props = {
  transactionId: string;
  accounts: QuickAddAccount[];
  categories: QuickAddCategory[];
  initialValues: EditInitialValues;
  recurringRules: QuickAddRecurringRule[];
};

export function EditTransactionClient({
  transactionId,
  accounts,
  categories,
  initialValues,
  recurringRules,
}: Props) {
  return (
    <QuickAddForm
      accounts={accounts}
      categories={categories}
      defaultAccountId={initialValues.accountId}
      defaultCategoryId={initialValues.categoryId}
      initialDate={initialValues.date}
      mode="edit"
      transactionId={transactionId}
      editInitialValues={initialValues}
      recurringRules={recurringRules}
    />
  );
}
```

- [ ] **Step 17.3: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 17.4: Commit**

```
git add src/app/transactions/[id]/edit/page.tsx src/features/expenses/components/client/EditTransactionClient.tsx
git commit -m "feat(expenses): edit page surfaces recurring rule selector"
```

---

## Task 18: Final verification

**Files:** none.

- [ ] **Step 18.1: Typecheck**

Run: `npx tsc --noEmit`
Expected: PASS, no errors.

- [ ] **Step 18.2: Lint**

Run: `npm run lint`
Expected: PASS.

- [ ] **Step 18.3: Vitest — full run**

Run: `npx vitest run`
Expected: PASS, ≥ 68 tests (55 baseline + 8 analyzer + 5 metric + ~3 new markdown/json).

- [ ] **Step 18.4: Production build**

Run: `npm run build`
Expected: PASS. New route `/recurring` should appear in the build summary.

- [ ] **Step 18.5: Smoke test manually**

Open dev server (`npm run dev`). Walk through:

1. Open `/recurring`. Create a rule (e.g., "Rent", monthly, day 5, ৳28,000). It appears in Active rules.
2. Edit that rule's label inline; verify save persists.
3. Pause the rule; verify it moves to the Paused section.
4. Resume it; verify it moves back.
5. Open `/`. The Quick-add form shows a "Recurring rule (optional)" select at the top.
6. Pick "Rent" — amount/account/category autofill.
7. Submit; check `/transactions` shows the new row.
8. Open the new row's edit page; verify the recurring-rule selector is pre-selected.
9. Open `/exports`, generate a Markdown export. Section 7 shows the table with 1 hit, 0 variance. Headline includes "Recurring % of spend".
10. Switch to JSON; verify `recurring[]` and `metrics.recurringRatio` are populated.

If everything passes, the feature is done.

- [ ] **Step 18.6: Update `docs/progress/CURRENT_STATE.md`**

Add a new "Completed" entry above the existing top entry:

```markdown
- [x] **F006 — Recurring rules (Session N).**
  - `/recurring` route with card-list UI for CRUD + pause/resume; Dexie-synced via `useRecurringRules`.
  - Pure analyzer `computeRecurringMatches` powers export section 7 with hits, expected, period total, and variance per rule.
  - `recurringRatio` added to dashboard metrics and headline table.
  - Quick-add and edit page surface an optional rule selector; selecting stamps `sourceRuleId` and the correct kind.
  - `docs/exports/AI_EXPORT_SPEC.md` amended for the new section 7 columns + `RecurringMatch` JSON shape; `schemaVersion` stays at 1.0.0.
  - Verification: tsc clean, lint clean, vitest ≥ 68 passing, production build clean.
```

Bump the "Last updated" line and the "Updated by" line at the top of the file accordingly. Update `docs/planning/TASKS.md` to move "Recurring detection" from Backlog to Done with the current date.

- [ ] **Step 18.7: Final commit**

```
git add docs/progress/CURRENT_STATE.md docs/planning/TASKS.md
git commit -m "docs: mark F006 recurring rules complete"
```

The branch is now ready for the existing `feat/pre-deploy-complete` to be either merged (this branch lives on top of it) or rebased per the deploy plan.
