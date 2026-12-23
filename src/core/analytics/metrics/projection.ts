import type { RecurringRule } from '@/core/domain/recurringRule';

/**
 * Forward balance projection.
 *
 * Given the user's starting liquid balance, their observed baseline daily net
 * flow, and their active recurring rules, project balance forward day-by-day.
 *
 * The baseline already represents the user's average behavior over the recent
 * past (including past recurring fires). To avoid double-counting recurring
 * rules on their fire days, we add the rule's amount but subtract its baked-in
 * per-day share — see `ruleAdjustmentOnFireDay`.
 *
 * Pure: no clock reads, no I/O. `todayIso` is supplied by the caller.
 */

export type ProjectionPoint = {
  date: string; // YYYY-MM-DD (UTC day)
  balance: number; // minor units
  recurringDelta: number; // signed minor units credited from rule fires that day
};

export type ProjectionResult = {
  points: ProjectionPoint[];
  zeroCrossDate: string | null; // first YYYY-MM-DD with balance <= 0, or null if never crosses within horizon
  startingBalance: number;
  endingBalance: number;
  baselineNetMinor: number;
};

const DAILY_TO_MONTHLY = 365.25 / 12;
const WEEKLY_TO_MONTHLY = 52 / 12;

export type ProjectInput = {
  /** Today's liquid balance in minor units. */
  startingBalance: number;
  /** Observed net flow per day (income - spend), signed. */
  baselineNetMinor: number;
  /** Active recurring rules. Paused / ended rules can be passed in; they will be filtered. */
  rules: readonly RecurringRule[];
  /** ISO datetime; the projection starts from start-of-day(todayIso). */
  todayIso: string;
  /** Horizon in days (e.g. 90). Result will contain horizonDays + 1 points (day 0 .. day H). */
  horizonDays: number;
};

export function projectBalance(input: ProjectInput): ProjectionResult {
  const horizon = Math.max(1, Math.floor(input.horizonDays));
  const today = startOfUtcDay(input.todayIso);

  // Pre-compute each rule's baseline per-day so we can offset it on fire days
  // (avoids double-counting since baselineNetMinor already includes their average).
  const activeRules = input.rules.filter((r) => isActiveOn(r, today.getTime()));
  const dailyShares = new Map<string, number>(); // ruleId -> signed minor units per day
  for (const r of activeRules) {
    const sign = r.kind === 'income' ? 1 : -1;
    const monthly = r.kind === 'income' ? r.amount : r.amount; // amount is positive minor units
    dailyShares.set(r.id, sign * (monthlyEquivalent(r.amount, r.cadence) / 30));
  }

  const points: ProjectionPoint[] = [];
  let balance = input.startingBalance;
  let zeroCrossDate: string | null = null;

  // Day 0 (today).
  points.push({ date: toDateOnly(today), balance, recurringDelta: 0 });
  if (balance <= 0) zeroCrossDate = toDateOnly(today);

  // Walk forward.
  const cursor = new Date(today.getTime());
  for (let i = 1; i <= horizon; i++) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    let recurringDelta = 0;
    for (const r of activeRules) {
      if (!firesOnDay(r, cursor)) continue;
      const sign = r.kind === 'income' ? 1 : -1;
      // Replace the rule's daily-baseline share with its lumpy actual fire.
      const adjustment = sign * r.amount - (dailyShares.get(r.id) ?? 0);
      recurringDelta += adjustment;
    }
    balance = balance + input.baselineNetMinor + recurringDelta;
    const date = toDateOnly(cursor);
    points.push({ date, balance, recurringDelta });
    if (zeroCrossDate === null && balance <= 0) zeroCrossDate = date;
  }

  return {
    points,
    zeroCrossDate,
    startingBalance: input.startingBalance,
    endingBalance: balance,
    baselineNetMinor: input.baselineNetMinor,
  };
}

export function isActiveOn(rule: RecurringRule, dayMs: number): boolean {
  if (rule.pausedAt && Date.parse(rule.pausedAt) <= dayMs) return false;
  if (Date.parse(rule.startDate) > dayMs + 86_400_000 - 1) return false; // allow same-day start
  if (rule.endDate && Date.parse(rule.endDate) < dayMs) return false;
  return true;
}

function firesOnDay(rule: RecurringRule, day: Date): boolean {
  const dayMs = day.getTime();
  if (!isActiveOn(rule, dayMs)) return false;
  switch (rule.cadence) {
    case 'daily':
      return true;
    case 'weekly':
      return rule.dayOfWeek !== null && day.getUTCDay() === rule.dayOfWeek;
    case 'monthly': {
      if (rule.dayOfMonth === null) return false;
      const last = lastDayOfMonth(day.getUTCFullYear(), day.getUTCMonth());
      const fireDay = Math.min(rule.dayOfMonth, last);
      return day.getUTCDate() === fireDay;
    }
    case 'yearly': {
      if (rule.dayOfMonth === null) return false;
      const startMonth = new Date(rule.startDate).getUTCMonth();
      if (day.getUTCMonth() !== startMonth) return false;
      const last = lastDayOfMonth(day.getUTCFullYear(), startMonth);
      const fireDay = Math.min(rule.dayOfMonth, last);
      return day.getUTCDate() === fireDay;
    }
  }
}

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

function startOfUtcDay(iso: string): Date {
  const d = new Date(iso);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}

function toDateOnly(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function monthlyEquivalent(amount: number, cadence: RecurringRule['cadence']): number {
  switch (cadence) {
    case 'daily':
      return amount * DAILY_TO_MONTHLY;
    case 'weekly':
      return amount * WEEKLY_TO_MONTHLY;
    case 'monthly':
      return amount;
    case 'yearly':
      return amount / 12;
  }
}
