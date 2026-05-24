import type { Cadence, RecurringRule } from '@/core/domain/recurringRule';

/**
 * Pure "what's coming up?" analyzer over the user's recurring rules.
 *
 *  - Only expense-kind rules surface as bills. Income rules are interesting on
 *    the dashboard's cashflow line, not as bills to dread.
 *  - Rules paused, ended, or not-yet-started in the horizon are skipped.
 *  - Monthly day-of-month is clamped to the actual last day of months that are
 *    shorter (a rule for "31st" fires on Feb 28 / 29). Mirrors the existing
 *    expectedOccurrencesInRange semantics in core/exports/analyzers/recurring.ts.
 *  - Yearly is supported via the same dayOfMonth + month-of-startDate semantics.
 *
 * Output is sorted by occurredAtIso ascending, then by ruleId for determinism.
 */

export type UpcomingBill = {
  ruleId: string;
  label: string;
  amount: number;
  currency: string;
  cadence: Cadence;
  accountId: string;
  categoryId: string | null;
  occurredAtIso: string;       // ISO timestamp of the projected fire
  occurredAtDay: string;       // YYYY-MM-DD (UTC)
  daysUntil: number;           // integer, 0 = today
};

type Input = {
  rules: readonly RecurringRule[];
  nowIso: string;
  horizonDays?: number;
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function upcomingBills(input: Input): UpcomingBill[] {
  const horizonDays = input.horizonDays ?? 30;
  const nowMs = Date.parse(input.nowIso);
  const endMs = nowMs + horizonDays * DAY_MS;

  const out: UpcomingBill[] = [];

  for (const rule of input.rules) {
    if (rule.kind !== 'expense') continue;
    if (rule.pausedAt && Date.parse(rule.pausedAt) <= nowMs) continue;

    const ruleStart = Date.parse(rule.startDate);
    const ruleEnd = rule.endDate ? Date.parse(rule.endDate) : Number.POSITIVE_INFINITY;
    const rulePause = rule.pausedAt ? Date.parse(rule.pausedAt) : Number.POSITIVE_INFINITY;

    const windowStart = Math.max(nowMs, ruleStart);
    const windowEnd = Math.min(endMs, ruleEnd, rulePause);
    if (windowStart > windowEnd) continue;

    for (const fireMs of fireDates(rule, windowStart, windowEnd)) {
      const iso = new Date(fireMs).toISOString();
      const daysUntil = Math.max(0, Math.round((fireMs - nowMs) / DAY_MS));
      out.push({
        ruleId: rule.id,
        label: rule.label,
        amount: rule.amount,
        currency: rule.currency,
        cadence: rule.cadence,
        accountId: rule.accountId,
        categoryId: rule.categoryId,
        occurredAtIso: iso,
        occurredAtDay: iso.slice(0, 10),
        daysUntil,
      });
    }
  }

  out.sort((a, b) => {
    if (a.occurredAtIso !== b.occurredAtIso) return a.occurredAtIso.localeCompare(b.occurredAtIso);
    return a.ruleId.localeCompare(b.ruleId);
  });

  return out;
}

function fireDates(rule: RecurringRule, startMs: number, endMs: number): number[] {
  switch (rule.cadence) {
    case 'daily':
      return fireDaily(startMs, endMs);
    case 'weekly':
      if (rule.dayOfWeek === null) return [];
      return fireWeekly(rule.dayOfWeek, startMs, endMs);
    case 'monthly':
      if (rule.dayOfMonth === null) return [];
      return fireMonthly(rule.dayOfMonth, startMs, endMs);
    case 'yearly':
      if (rule.dayOfMonth === null) return [];
      return fireYearly(rule.dayOfMonth, Date.parse(rule.startDate), startMs, endMs);
  }
}

function fireDaily(startMs: number, endMs: number): number[] {
  const fires: number[] = [];
  const cursor = new Date(startMs);
  cursor.setUTCHours(0, 0, 0, 0);
  // First candidate could be before startMs; advance until >= startMs.
  while (cursor.getTime() < startMs) cursor.setUTCDate(cursor.getUTCDate() + 1);
  while (cursor.getTime() <= endMs) {
    fires.push(cursor.getTime());
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return fires;
}

function fireWeekly(dayOfWeek: number, startMs: number, endMs: number): number[] {
  const fires: number[] = [];
  const cursor = new Date(startMs);
  cursor.setUTCHours(0, 0, 0, 0);
  while (cursor.getTime() <= endMs) {
    if (cursor.getUTCDay() === dayOfWeek && cursor.getTime() >= startMs) {
      fires.push(cursor.getTime());
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return fires;
}

function fireMonthly(dayOfMonth: number, startMs: number, endMs: number): number[] {
  const fires: number[] = [];
  const cursor = new Date(startMs);
  cursor.setUTCDate(1);
  cursor.setUTCHours(0, 0, 0, 0);
  while (cursor.getTime() <= endMs) {
    const last = lastDayOfMonth(cursor.getUTCFullYear(), cursor.getUTCMonth());
    const day = Math.min(dayOfMonth, last);
    const fire = Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), day);
    if (fire >= startMs && fire <= endMs) fires.push(fire);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return fires;
}

function fireYearly(
  dayOfMonth: number,
  ruleStartMs: number,
  startMs: number,
  endMs: number,
): number[] {
  const fires: number[] = [];
  const startMonth = new Date(ruleStartMs).getUTCMonth();
  const startYear = new Date(startMs).getUTCFullYear();
  const endYear = new Date(endMs).getUTCFullYear();
  for (let year = startYear; year <= endYear; year++) {
    const last = lastDayOfMonth(year, startMonth);
    const day = Math.min(dayOfMonth, last);
    const fire = Date.UTC(year, startMonth, day);
    if (fire >= startMs && fire <= endMs) fires.push(fire);
  }
  return fires;
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}
