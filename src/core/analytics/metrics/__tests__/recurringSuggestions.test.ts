import { describe, expect, it } from 'vitest';
import { suggestRecurringRules } from '../recurringSuggestions';
import type { Transaction } from '@/core/domain/transaction';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { Category } from '@/core/domain/category';

const NOW = '2026-05-25T00:00:00.000Z';

const cat = (id: string, name: string): Category => ({
  id,
  userId: 'u',
  name,
  parentId: null,
  nature: 'discretionary',
  icon: null,
  color: null,
  sortOrder: 0,
  archivedAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const tx = (overrides: Partial<Transaction> & Pick<Transaction, 'id' | 'occurredAt'>): Transaction => ({
  userId: 'u',
  kind: 'expense',
  amount: 28_000,
  currency: 'BDT',
  accountId: 'acct-1',
  toAccountId: null,
  categoryId: 'cat-rent',
  paymentMethod: null,
  note: null,
  location: null,
  timezone: 'Asia/Dhaka',
  sourceRuleId: null,
  createdAt: overrides.occurredAt,
  updatedAt: overrides.occurredAt,
  syncStatus: 'synced',
  receiptRef: null,
  ...overrides,
});

function monthlyStream(opts: {
  categoryId: string;
  amounts: number[];
  startIso: string;
  dayOfMonth: number;
  idPrefix?: string;
}): Transaction[] {
  const prefix = opts.idPrefix ?? opts.categoryId;
  return opts.amounts.map((amount, i) => {
    const d = new Date(opts.startIso);
    d.setUTCMonth(d.getUTCMonth() + i);
    d.setUTCDate(opts.dayOfMonth);
    const iso = d.toISOString();
    return tx({ id: `${prefix}-${i}`, occurredAt: iso, amount, categoryId: opts.categoryId });
  });
}

function weeklyStream(opts: {
  categoryId: string;
  amounts: number[];
  startIso: string;
  idPrefix?: string;
}): Transaction[] {
  const prefix = opts.idPrefix ?? opts.categoryId;
  return opts.amounts.map((amount, i) => {
    const d = new Date(opts.startIso);
    d.setUTCDate(d.getUTCDate() + i * 7);
    const iso = d.toISOString();
    return tx({ id: `${prefix}-${i}`, occurredAt: iso, amount, categoryId: opts.categoryId });
  });
}

describe('suggestRecurringRules — threshold', () => {
  it('drops a category with fewer than 3 transactions', () => {
    const transactions = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    });
    const out = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    expect(out).toEqual([]);
  });
});

describe('suggestRecurringRules — monthly detection', () => {
  it('flags 4+ same-amount monthly transactions as a monthly suggestion', () => {
    const transactions = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000, 28_000, 28_000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    });
    const out = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.cadence).toBe('monthly');
    expect(out[0]?.categoryId).toBe('cat-rent');
    expect(out[0]?.medianAmount).toBe(28_000);
    expect(out[0]?.typicalDayOfMonth).toBe(5);
    expect(out[0]?.occurrences).toBe(4);
    expect(out[0]?.confidence).toBeGreaterThan(0.5);
  });
});

describe('suggestRecurringRules — weekly detection', () => {
  it('flags 4+ weekly transactions as weekly', () => {
    const transactions = weeklyStream({
      categoryId: 'cat-coffee',
      amounts: [500, 520, 480, 510, 500],
      startIso: '2026-03-02T00:00:00.000Z',
    });
    const out = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-coffee', 'Coffee')],
      now: NOW,
    });
    expect(out).toHaveLength(1);
    expect(out[0]?.cadence).toBe('weekly');
    expect(out[0]?.typicalDayOfWeek).toBeGreaterThanOrEqual(0);
    expect(out[0]?.typicalDayOfWeek).toBeLessThanOrEqual(6);
  });
});

describe('suggestRecurringRules — variance threshold', () => {
  it('rejects monthly stream when amount variance is too high', () => {
    const transactions = monthlyStream({
      categoryId: 'cat-shop',
      amounts: [1_000, 5_000, 10_000, 20_000], // huge CoV
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    });
    const out = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-shop', 'Shopping')],
      now: NOW,
    });
    expect(out).toEqual([]);
  });
});

describe('suggestRecurringRules — irregular cadence', () => {
  it('rejects sparse stream where intervals are not monthly or weekly', () => {
    const transactions = [
      tx({ id: 'a', occurredAt: '2026-01-01T00:00:00.000Z', amount: 1000, categoryId: 'cat-x' }),
      tx({ id: 'b', occurredAt: '2026-01-10T00:00:00.000Z', amount: 1000, categoryId: 'cat-x' }),
      tx({ id: 'c', occurredAt: '2026-04-22T00:00:00.000Z', amount: 1000, categoryId: 'cat-x' }),
      tx({ id: 'd', occurredAt: '2026-05-01T00:00:00.000Z', amount: 1000, categoryId: 'cat-x' }),
    ];
    const out = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-x', 'Misc')],
      now: NOW,
    });
    expect(out).toEqual([]);
  });
});

describe('suggestRecurringRules — existing rule suppression', () => {
  it('suppresses a category that already has an active monthly rule', () => {
    const transactions = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000, 28_000, 28_000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    });
    const existingRules: RecurringRule[] = [
      {
        id: 'rule-1',
        userId: 'u',
        label: 'Rent',
        amount: 28_000,
        currency: 'BDT',
        accountId: 'acct-1',
        categoryId: 'cat-rent',
        kind: 'expense',
        cadence: 'monthly',
        dayOfMonth: 5,
        dayOfWeek: null,
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: null,
        pausedAt: null,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    const out = suggestRecurringRules({
      transactions,
      existingRules,
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    expect(out).toEqual([]);
  });

  it('does NOT suppress when the existing rule is paused', () => {
    const transactions = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000, 28_000, 28_000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    });
    const existingRules: RecurringRule[] = [
      {
        id: 'rule-1',
        userId: 'u',
        label: 'Rent (paused)',
        amount: 28_000,
        currency: 'BDT',
        accountId: 'acct-1',
        categoryId: 'cat-rent',
        kind: 'expense',
        cadence: 'monthly',
        dayOfMonth: 5,
        dayOfWeek: null,
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: null,
        pausedAt: '2026-02-01T00:00:00.000Z',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-02-01T00:00:00.000Z',
      },
    ];
    const out = suggestRecurringRules({
      transactions,
      existingRules,
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    expect(out).toHaveLength(1);
  });
});

describe('suggestRecurringRules — sourceRuleId filter', () => {
  it('ignores transactions already attributed to a rule', () => {
    const linked = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000, 28_000, 28_000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    }).map((t) => ({ ...t, sourceRuleId: 'rule-1' }));
    const out = suggestRecurringRules({
      transactions: linked,
      existingRules: [],
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    expect(out).toEqual([]);
  });
});

describe('suggestRecurringRules — uncategorized', () => {
  it('drops transactions with no category', () => {
    const transactions = monthlyStream({
      categoryId: '',
      amounts: [1000, 1000, 1000, 1000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    }).map((t) => ({ ...t, categoryId: null }));
    const out = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [],
      now: NOW,
    });
    expect(out).toEqual([]);
  });
});

describe('suggestRecurringRules — ranking', () => {
  it('orders suggestions by occurrences desc', () => {
    const rent = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000, 28_000, 28_000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
      idPrefix: 'r',
    });
    const gym = monthlyStream({
      categoryId: 'cat-gym',
      amounts: [3_000, 3_000, 3_000, 3_000, 3_000],
      startIso: '2025-12-15T00:00:00.000Z',
      dayOfMonth: 15,
      idPrefix: 'g',
    });
    const out = suggestRecurringRules({
      transactions: [...rent, ...gym],
      existingRules: [],
      categories: [cat('cat-rent', 'Rent'), cat('cat-gym', 'Gym')],
      now: NOW,
    });
    expect(out).toHaveLength(2);
    expect(out[0]?.categoryId).toBe('cat-gym'); // 5 occurrences
    expect(out[1]?.categoryId).toBe('cat-rent'); // 4 occurrences
  });

  it('is deterministic on identical inputs', () => {
    const transactions = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000, 28_000, 28_000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    });
    const a = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    const b = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    expect(a).toStrictEqual(b);
  });
});

describe('suggestRecurringRules — lookback window', () => {
  it('drops transactions older than the lookback', () => {
    // 4 same-amount transactions but the first three are >180 days ago → only 1 counts
    const old = monthlyStream({
      categoryId: 'cat-x',
      amounts: [1000, 1000, 1000],
      startIso: '2025-06-01T00:00:00.000Z',
      dayOfMonth: 1,
    });
    const recent = monthlyStream({
      categoryId: 'cat-x',
      amounts: [1000],
      startIso: '2026-05-01T00:00:00.000Z',
      dayOfMonth: 1,
      idPrefix: 'recent',
    });
    const out = suggestRecurringRules({
      transactions: [...old, ...recent],
      existingRules: [],
      categories: [cat('cat-x', 'X')],
      now: NOW,
      lookbackDays: 180,
    });
    expect(out).toEqual([]);
  });
});

describe('suggestRecurringRules — typical day computation', () => {
  it('returns the median day-of-month for monthly cadence', () => {
    const transactions = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000, 28_000, 28_000],
      startIso: '2026-01-12T00:00:00.000Z',
      dayOfMonth: 12,
    });
    const out = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    expect(out[0]?.typicalDayOfMonth).toBe(12);
    expect(out[0]?.typicalDayOfWeek).toBe(null);
  });
});

describe('suggestRecurringRules — mode account', () => {
  it('picks the most-common account', () => {
    const transactions = monthlyStream({
      categoryId: 'cat-rent',
      amounts: [28_000, 28_000, 28_000, 28_000],
      startIso: '2026-01-05T00:00:00.000Z',
      dayOfMonth: 5,
    });
    transactions[0]!.accountId = 'acct-2'; // outlier
    const out = suggestRecurringRules({
      transactions,
      existingRules: [],
      categories: [cat('cat-rent', 'Rent')],
      now: NOW,
    });
    expect(out[0]?.accountId).toBe('acct-1');
  });
});
