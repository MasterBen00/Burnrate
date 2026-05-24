import type { Transaction } from '@/core/domain/transaction';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { Category } from '@/core/domain/category';

/**
 * Pure recurring-rule-suggestion analyzer.
 *
 * Scans the user's transaction history for repeating patterns the user has NOT yet
 * captured as a RecurringRule, and surfaces a small ranked list of candidates.
 *
 * Detection rules (deliberately conservative — false suggestions are worse than missing ones):
 *  1. Group transactions by (categoryId, kind, currency). Drop uncategorized groups.
 *  2. Require ≥ 3 transactions in the group over the lookback window (default 180 days).
 *  3. Drop transactions already linked to a rule via sourceRuleId (we know about them).
 *  4. Compute pairwise day intervals. Cadence is:
 *      - 'monthly' if ≥ MIN_REGULARITY of intervals fall in [25,35] days.
 *      - 'weekly'  if ≥ MIN_REGULARITY of intervals fall in [6,8]   days.
 *      - else: skip.
 *  5. Amount coefficient-of-variation must be ≤ MAX_AMOUNT_COV.
 *  6. Suppress when an existing rule already covers the same (categoryId, kind, cadence)
 *     so we don't keep nagging the user to recreate something.
 *  7. Sort by occurrences desc, then confidence desc. Cap at MAX_SUGGESTIONS.
 *
 * Output is fully deterministic given the same inputs (sorted by id as final tiebreaker).
 */

const DEFAULT_LOOKBACK_DAYS = 180;
const MIN_REGULARITY = 0.7;
const MAX_AMOUNT_COV = 0.3;
const MAX_SUGGESTIONS = 5;
const MIN_OCCURRENCES = 3;

export type RecurringSuggestion = {
  id: string;
  categoryId: string;
  categoryName: string;
  kind: 'expense' | 'income';
  cadence: 'monthly' | 'weekly';
  medianAmount: number;
  currency: string;
  accountId: string;
  typicalDayOfMonth: number | null;
  typicalDayOfWeek: number | null;
  occurrences: number;
  exampleTransactionIds: string[];
  /** 0..1; combines amount stability and cadence regularity. */
  confidence: number;
};

type SuggestInput = {
  transactions: readonly Transaction[];
  existingRules: readonly RecurringRule[];
  categories: readonly Category[];
  now: string;
  lookbackDays?: number;
};

export function suggestRecurringRules(input: SuggestInput): RecurringSuggestion[] {
  const lookbackDays = input.lookbackDays ?? DEFAULT_LOOKBACK_DAYS;
  const cutoff = new Date(Date.parse(input.now) - lookbackDays * 24 * 60 * 60 * 1000).toISOString();

  const categoryName = new Map(input.categories.map((c) => [c.id, c.name] as const));

  // existing rules suppression: key = `${categoryId}:${kind}:${cadence}` for monthly/weekly only.
  const ruleCover = new Set<string>();
  for (const r of input.existingRules) {
    if (!r.categoryId) continue;
    if (r.cadence !== 'monthly' && r.cadence !== 'weekly') continue;
    if (r.pausedAt) continue;
    ruleCover.add(`${r.categoryId}:${r.kind}:${r.cadence}`);
  }

  // candidate filter: expense/income, in lookback, categorized, not rule-linked
  const candidates = input.transactions.filter((t) => {
    if (t.kind !== 'expense' && t.kind !== 'income') return false;
    if (!t.categoryId) return false;
    if (t.sourceRuleId) return false;
    if (t.occurredAt < cutoff) return false;
    if (t.occurredAt > input.now) return false;
    if (t.amount <= 0) return false;
    return true;
  });

  // group by (categoryId, kind, currency)
  const groups = new Map<string, Transaction[]>();
  for (const t of candidates) {
    const key = `${t.categoryId}|${t.kind}|${t.currency}`;
    const arr = groups.get(key) ?? [];
    arr.push(t);
    groups.set(key, arr);
  }

  const suggestions: RecurringSuggestion[] = [];

  for (const [key, txs] of groups) {
    if (txs.length < MIN_OCCURRENCES) continue;

    const [categoryId, kind, currency] = key.split('|');
    if (!categoryId || !kind || !currency) continue;
    if (kind !== 'expense' && kind !== 'income') continue;

    const sorted = [...txs].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));
    const intervals = pairwiseIntervalDays(sorted);
    if (intervals.length === 0) continue;

    const cadence = detectCadence(intervals);
    if (!cadence) continue;

    const compositeKey = `${categoryId}:${kind}:${cadence}`;
    if (ruleCover.has(compositeKey)) continue;

    const amounts = sorted.map((t) => t.amount);
    const cov = coefficientOfVariation(amounts);
    if (cov > MAX_AMOUNT_COV) continue;

    const medianAmount = median(amounts);
    const accountId = modeOf(sorted.map((t) => t.accountId));

    const typicalDayOfMonth = cadence === 'monthly'
      ? medianInt(sorted.map((t) => dayOfMonthUtc(t.occurredAt)))
      : null;
    const typicalDayOfWeek = cadence === 'weekly'
      ? medianInt(sorted.map((t) => dayOfWeekUtc(t.occurredAt)))
      : null;

    const regularity = cadenceRegularity(intervals, cadence);
    const amountStability = Math.max(0, 1 - cov / MAX_AMOUNT_COV);
    const confidence = clamp01(regularity * amountStability);

    suggestions.push({
      id: compositeKey,
      categoryId,
      categoryName: categoryName.get(categoryId) ?? 'Uncategorized',
      kind,
      cadence,
      medianAmount,
      currency,
      accountId,
      typicalDayOfMonth,
      typicalDayOfWeek,
      occurrences: sorted.length,
      exampleTransactionIds: sorted.slice(-3).map((t) => t.id),
      confidence,
    });
  }

  suggestions.sort((a, b) => {
    if (b.occurrences !== a.occurrences) return b.occurrences - a.occurrences;
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    return a.id.localeCompare(b.id);
  });

  return suggestions.slice(0, MAX_SUGGESTIONS);
}

// ---------- helpers ----------

function pairwiseIntervalDays(sorted: readonly Transaction[]): number[] {
  const days: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = Date.parse(sorted[i - 1]!.occurredAt);
    const curr = Date.parse(sorted[i]!.occurredAt);
    days.push((curr - prev) / (24 * 60 * 60 * 1000));
  }
  return days;
}

function detectCadence(intervals: readonly number[]): 'monthly' | 'weekly' | null {
  if (intervals.length === 0) return null;
  const monthly = intervals.filter((d) => d >= 25 && d <= 35).length / intervals.length;
  const weekly = intervals.filter((d) => d >= 6 && d <= 8).length / intervals.length;
  if (monthly >= MIN_REGULARITY) return 'monthly';
  if (weekly >= MIN_REGULARITY) return 'weekly';
  return null;
}

function cadenceRegularity(intervals: readonly number[], cadence: 'monthly' | 'weekly'): number {
  const [lo, hi] = cadence === 'monthly' ? [25, 35] : [6, 8];
  const hits = intervals.filter((d) => d >= lo && d <= hi).length;
  return intervals.length === 0 ? 0 : hits / intervals.length;
}

function coefficientOfVariation(values: readonly number[]): number {
  if (values.length === 0) return Infinity;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (mean === 0) return Infinity;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance) / mean;
}

function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? Math.round((sorted[mid - 1]! + sorted[mid]!) / 2) : sorted[mid]!;
}

function medianInt(values: readonly number[]): number {
  return Math.round(median(values));
}

function modeOf<T>(values: readonly T[]): T {
  const counts = new Map<T, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: T = values[0]!;
  let bestCount = -1;
  for (const [v, c] of counts) {
    if (c > bestCount) {
      best = v;
      bestCount = c;
    }
  }
  return best;
}

function dayOfMonthUtc(iso: string): number {
  return new Date(iso).getUTCDate();
}

function dayOfWeekUtc(iso: string): number {
  return new Date(iso).getUTCDay();
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}
