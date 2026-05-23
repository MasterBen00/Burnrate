import { z } from 'zod';
import type { Cadence, RecurringRule } from '@/core/domain/recurringRule';
import type { DateRange } from '@/core/lib/dates';
import type { Transaction } from '@/core/domain/transaction';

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

function effectiveWindow(
  rule: RecurringRule,
  range: DateRange,
): { start: number; end: number } | null {
  const ruleStart = Date.parse(rule.startDate);
  const ruleEnd = rule.endDate ? Date.parse(rule.endDate) : Number.POSITIVE_INFINITY;
  const rulePause = rule.pausedAt ? Date.parse(rule.pausedAt) : Number.POSITIVE_INFINITY;
  const start = Math.max(Date.parse(range.start), ruleStart);
  const end = Math.min(Date.parse(range.end), ruleEnd, rulePause);
  if (start > end) return null;
  return { start, end };
}

function lastDayOfMonth(year: number, month: number): number {
  // month is 0-indexed (UTC). Date.UTC(year, month+1, 0) gives last day of that month.
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

export function expectedOccurrencesInRange(rule: RecurringRule, range: DateRange): number {
  const window = effectiveWindow(rule, range);
  if (!window) return 0;

  let count = 0;
  const endMs = window.end;

  if (rule.cadence === 'daily') {
    const cursor = new Date(window.start);
    cursor.setUTCHours(0, 0, 0, 0);
    while (cursor.getTime() <= endMs) {
      count += 1;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return count;
  }

  if (rule.cadence === 'weekly') {
    if (rule.dayOfWeek === null) return 0;
    const cursor = new Date(window.start);
    cursor.setUTCHours(0, 0, 0, 0);
    while (cursor.getTime() <= endMs) {
      if (cursor.getUTCDay() === rule.dayOfWeek) count += 1;
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return count;
  }

  if (rule.cadence === 'monthly') {
    if (rule.dayOfMonth === null) return 0;
    // Iterate month-by-month within the range, checking the fire date each month.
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
