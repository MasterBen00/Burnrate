import { describe, expect, it } from 'vitest';
import { upcomingBills } from '../upcomingBills';
import type { RecurringRule } from '@/core/domain/recurringRule';

const NOW = '2026-05-25T00:00:00.000Z';

const rule = (overrides: Partial<RecurringRule> = {}): RecurringRule => ({
  id: 'r-' + Math.random().toString(36).slice(2),
  userId: 'u',
  label: 'Test',
  amount: 28_000,
  currency: 'BDT',
  accountId: 'acct-1',
  categoryId: 'cat-1',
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

describe('upcomingBills — empty', () => {
  it('returns [] when no rules', () => {
    expect(upcomingBills({ rules: [], nowIso: NOW })).toEqual([]);
  });
});

describe('upcomingBills — kind filter', () => {
  it('excludes income rules', () => {
    const out = upcomingBills({
      rules: [rule({ kind: 'income', label: 'Salary' })],
      nowIso: NOW,
    });
    expect(out).toEqual([]);
  });
});

describe('upcomingBills — paused', () => {
  it('excludes already-paused rules', () => {
    const out = upcomingBills({
      rules: [rule({ pausedAt: '2026-05-01T00:00:00.000Z' })],
      nowIso: NOW,
    });
    expect(out).toEqual([]);
  });
});

describe('upcomingBills — ended', () => {
  it('excludes rules whose endDate is in the past', () => {
    const out = upcomingBills({
      rules: [rule({ endDate: '2026-04-01T00:00:00.000Z' })],
      nowIso: NOW,
    });
    expect(out).toEqual([]);
  });
});

describe('upcomingBills — monthly cadence', () => {
  it('finds next monthly fire within horizon', () => {
    // Today is May 25. Rule fires on the 5th. Next fire = June 5.
    const out = upcomingBills({
      rules: [rule({ id: 'rent', label: 'Rent', dayOfMonth: 5 })],
      nowIso: NOW,
      horizonDays: 30,
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.occurredAtDay).toBe('2026-06-05');
    expect(out[0]?.daysUntil).toBe(11);
    expect(out[0]?.label).toBe('Rent');
  });

  it('finds two fires when horizon spans two month boundaries', () => {
    // Today is May 25, horizon 60 → covers June 5 AND July 5.
    const out = upcomingBills({
      rules: [rule({ id: 'rent', dayOfMonth: 5 })],
      nowIso: NOW,
      horizonDays: 60,
    });
    expect(out.map((b) => b.occurredAtDay)).toEqual(['2026-06-05', '2026-07-05']);
  });

  it('finds same-month fire when day is later than today', () => {
    // Today is May 25, day-of-month is 28.
    const out = upcomingBills({
      rules: [rule({ id: 'gym', dayOfMonth: 28 })],
      nowIso: NOW,
      horizonDays: 30,
    });
    expect(out[0]?.occurredAtDay).toBe('2026-05-28');
    expect(out[0]?.daysUntil).toBe(3);
  });

  it('clamps day-of-month to the last day of short months', () => {
    // Rule fires on 31st. Next fire from May 25, horizon 30 = May 31. Then June 30 (capped).
    const out = upcomingBills({
      rules: [rule({ id: 'eom', dayOfMonth: 31 })],
      nowIso: NOW,
      horizonDays: 40,
    });
    expect(out.map((b) => b.occurredAtDay)).toEqual(['2026-05-31', '2026-06-30']);
  });
});

describe('upcomingBills — weekly cadence', () => {
  it('finds weekly fires across the horizon', () => {
    // Today is May 25 (Mon). dayOfWeek=1 (Mon). Horizon 21 → 3 Mondays after now.
    const out = upcomingBills({
      rules: [
        rule({
          id: 'weekly',
          cadence: 'weekly',
          dayOfWeek: 1,
          dayOfMonth: null,
        }),
      ],
      nowIso: NOW,
      horizonDays: 21,
    });
    // May 25 is a Mon; first fire on May 25 (today), then June 1, June 8, June 15.
    expect(out.length).toBeGreaterThanOrEqual(3);
    expect(out[0]?.daysUntil).toBe(0);
  });
});

describe('upcomingBills — daily cadence', () => {
  it('emits one bill per day in horizon', () => {
    const out = upcomingBills({
      rules: [
        rule({
          id: 'daily',
          cadence: 'daily',
          dayOfMonth: null,
        }),
      ],
      nowIso: NOW,
      horizonDays: 5,
    });
    // Today + 5 days = 6 fires (inclusive of day 0..5)
    expect(out.length).toBe(6);
  });
});

describe('upcomingBills — ordering', () => {
  it('sorts by date ascending', () => {
    const out = upcomingBills({
      rules: [
        rule({ id: 'r-late', dayOfMonth: 28 }),  // May 28
        rule({ id: 'r-early', dayOfMonth: 26 }), // May 26
      ],
      nowIso: NOW,
      horizonDays: 7,
    });
    expect(out.map((b) => b.occurredAtDay)).toEqual(['2026-05-26', '2026-05-28']);
  });

  it('breaks ties on date by ruleId for determinism', () => {
    const out = upcomingBills({
      rules: [
        rule({ id: 'rZ', dayOfMonth: 26 }),
        rule({ id: 'rA', dayOfMonth: 26 }),
      ],
      nowIso: NOW,
      horizonDays: 7,
    });
    expect(out.map((b) => b.ruleId)).toEqual(['rA', 'rZ']);
  });
});

describe('upcomingBills — not-yet-started rules', () => {
  it('excludes rules whose startDate is after the horizon', () => {
    const out = upcomingBills({
      rules: [rule({ startDate: '2027-01-01T00:00:00.000Z' })],
      nowIso: NOW,
      horizonDays: 60,
    });
    expect(out).toEqual([]);
  });

  it('includes rules whose startDate is inside the horizon', () => {
    // Rule starts June 1; fires on the 5th. Horizon May 25 + 30 = June 24 → June 5 is in.
    const out = upcomingBills({
      rules: [rule({ startDate: '2026-06-01T00:00:00.000Z', dayOfMonth: 5 })],
      nowIso: NOW,
      horizonDays: 30,
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.occurredAtDay).toBe('2026-06-05');
  });
});
