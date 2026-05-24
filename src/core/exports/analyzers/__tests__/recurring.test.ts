import { describe, expect, it } from 'vitest';
import {
  monthlyEquivalent,
  expectedOccurrencesInRange,
  computeRecurringMatches,
} from '../recurring';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { Transaction } from '@/core/domain/transaction';

const baseRule: RecurringRule = {
  id: 'r1',
  userId: 'user-1',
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

const tx = (overrides: Partial<Transaction> & Pick<Transaction, 'id'>): Transaction => ({
  userId: 'user-1',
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
    expect(matches[0]!.hits).toBe(0);
    expect(matches[0]!.periodTotal).toBe(0);
  });

  it('ignores transactions whose sourceRuleId does not match any rule', () => {
    const txs: Transaction[] = [tx({ id: 'orphan', sourceRuleId: 'missing-rule', amount: 999 })];
    const matches = computeRecurringMatches({ rules: [rent], transactions: txs, range: may });
    expect(matches[0]!.hits).toBe(0);
  });
});
