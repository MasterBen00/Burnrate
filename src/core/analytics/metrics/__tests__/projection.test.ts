import { describe, expect, it } from 'vitest';
import { projectBalance } from '../projection';
import type { RecurringRule } from '@/core/domain/recurringRule';

const TODAY = '2026-05-15T00:00:00.000Z';

const rule = (overrides: Partial<RecurringRule> = {}): RecurringRule => ({
  id: 'r-' + Math.random().toString(36).slice(2),
  userId: 'user-1',
  label: 'Test rule',
  amount: 30_000, // 300 in major units
  currency: 'BDT',
  accountId: 'acct-1',
  categoryId: 'cat-1',
  kind: 'expense',
  cadence: 'monthly',
  dayOfMonth: 1,
  dayOfWeek: null,
  startDate: '2026-01-01T00:00:00.000Z',
  endDate: null,
  pausedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('projectBalance', () => {
  it('produces horizonDays + 1 points starting from today', () => {
    const result = projectBalance({
      startingBalance: 100_000,
      baselineNetMinor: 0,
      rules: [],
      todayIso: TODAY,
      horizonDays: 30,
    });
    expect(result.points).toHaveLength(31);
    expect(result.points[0]?.date).toBe('2026-05-15');
    expect(result.points[30]?.date).toBe('2026-06-14');
  });

  it('keeps balance flat when baseline net is zero and no rules fire', () => {
    const result = projectBalance({
      startingBalance: 50_000,
      baselineNetMinor: 0,
      rules: [],
      todayIso: TODAY,
      horizonDays: 10,
    });
    for (const p of result.points) {
      expect(p.balance).toBe(50_000);
    }
    expect(result.zeroCrossDate).toBe(null);
  });

  it('detects zero-cross when baseline net is negative', () => {
    // Start 1000, lose 100/day → hits 0 on day 10
    const result = projectBalance({
      startingBalance: 1_000,
      baselineNetMinor: -100,
      rules: [],
      todayIso: TODAY,
      horizonDays: 30,
    });
    expect(result.zeroCrossDate).toBe('2026-05-25');
    expect(result.endingBalance).toBe(-2_000);
  });

  it('reports zero-cross at day 0 when starting balance is already <= 0', () => {
    const result = projectBalance({
      startingBalance: 0,
      baselineNetMinor: -100,
      rules: [],
      todayIso: TODAY,
      horizonDays: 5,
    });
    expect(result.zeroCrossDate).toBe('2026-05-15');
  });

  it('returns null zero-cross when balance never crosses zero', () => {
    const result = projectBalance({
      startingBalance: 100_000,
      baselineNetMinor: 1_000, // growing
      rules: [],
      todayIso: TODAY,
      horizonDays: 30,
    });
    expect(result.zeroCrossDate).toBe(null);
    expect(result.endingBalance).toBeGreaterThan(100_000);
  });

  it('credits a monthly income rule on its scheduled day', () => {
    // Income rule of 50_000 on the 1st of each month
    const r = rule({
      kind: 'income',
      amount: 50_000,
      cadence: 'monthly',
      dayOfMonth: 1,
    });
    const result = projectBalance({
      startingBalance: 10_000,
      baselineNetMinor: 0,
      rules: [r],
      todayIso: TODAY,
      horizonDays: 20, // 2026-05-15 .. 2026-06-04
    });
    // Day at 2026-06-01 should have a positive recurringDelta near 50_000
    // (minus the rule's baked-in daily share, but baseline is 0 so total stays 10_000 + adjustment)
    const fireDayIdx = result.points.findIndex((p) => p.date === '2026-06-01');
    expect(fireDayIdx).toBeGreaterThan(-1);
    expect(result.points[fireDayIdx]?.recurringDelta).toBeGreaterThan(0);
    // Ending balance must reflect the rule fire.
    expect(result.endingBalance).toBeGreaterThan(10_000);
  });

  it('debits a monthly expense rule on its scheduled day', () => {
    const r = rule({ kind: 'expense', amount: 50_000, dayOfMonth: 1 });
    const result = projectBalance({
      startingBalance: 100_000,
      baselineNetMinor: 0,
      rules: [r],
      todayIso: TODAY,
      horizonDays: 20,
    });
    const fireDayIdx = result.points.findIndex((p) => p.date === '2026-06-01');
    expect(result.points[fireDayIdx]?.recurringDelta).toBeLessThan(0);
    expect(result.endingBalance).toBeLessThan(100_000);
  });

  it('ignores paused rules', () => {
    const r = rule({
      kind: 'expense',
      amount: 50_000,
      dayOfMonth: 1,
      pausedAt: '2026-05-10T00:00:00.000Z',
    });
    const result = projectBalance({
      startingBalance: 100_000,
      baselineNetMinor: 0,
      rules: [r],
      todayIso: TODAY,
      horizonDays: 20,
    });
    expect(result.endingBalance).toBe(100_000);
  });

  it('handles weekly rules firing on the correct day of week', () => {
    // Friday = 5. 2026-05-15 is a Friday in this date math.
    const day = new Date(Date.UTC(2026, 4, 15)).getUTCDay();
    const r = rule({
      kind: 'income',
      cadence: 'weekly',
      dayOfWeek: day,
      dayOfMonth: null,
      amount: 7_000,
    });
    const result = projectBalance({
      startingBalance: 0,
      baselineNetMinor: 0,
      rules: [r],
      todayIso: TODAY,
      horizonDays: 21, // 3 weeks → at least 3 fires (day 0 + 2 weekly fires)
    });
    const fires = result.points.filter((p) => p.recurringDelta !== 0).length;
    expect(fires).toBeGreaterThanOrEqual(3);
  });

  it('produces deterministic output for identical inputs', () => {
    const input = {
      startingBalance: 100_000,
      baselineNetMinor: -250,
      rules: [rule({ kind: 'expense', amount: 30_000, dayOfMonth: 5 })],
      todayIso: TODAY,
      horizonDays: 60,
    };
    const a = projectBalance(input);
    const b = projectBalance(input);
    expect(a).toEqual(b);
  });
});
