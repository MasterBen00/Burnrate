import { describe, expect, it } from 'vitest';
import { dailyBurn, monthlyBurn, totalSpend } from '../burnRate';
import type { Transaction } from '@/core/domain/transaction';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-10T23:59:59.999Z' }; // 10 days

const tx = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 'id-' + Math.random().toString(36).slice(2),
  userId: 'user-1',
  kind: 'expense',
  amount: 100,
  currency: 'BDT',
  accountId: 'acct-1',
  toAccountId: null,
  categoryId: null,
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

describe('totalSpend', () => {
  it('sums only spending-flavored kinds inside the range', () => {
    const transactions = [
      tx({ amount: 100, kind: 'expense' }),
      tx({ amount: 200, kind: 'income' }), // ignored
      tx({ amount: 300, kind: 'transfer' }), // ignored
      tx({ amount: 50, kind: 'debt_payment' }), // counted
      tx({ amount: 999, kind: 'expense', occurredAt: '2026-06-01T00:00:00.000Z' }), // out of range
    ];
    expect(totalSpend({ transactions, range })).toBe(150);
  });

  it('returns 0 for an empty transaction list', () => {
    expect(totalSpend({ transactions: [], range })).toBe(0);
  });
});

describe('dailyBurn', () => {
  it('divides total spend by the number of days in the range', () => {
    const transactions = [tx({ amount: 1000, kind: 'expense' }), tx({ amount: 500, kind: 'expense' })];
    // 1500 / 10 days = 150
    expect(dailyBurn({ transactions, range })).toBe(150);
  });

  it('floors at one day to avoid divide-by-zero for same-day ranges', () => {
    const sameDay = { start: '2026-05-05T00:00:00.000Z', end: '2026-05-05T23:59:59.999Z' };
    const transactions = [tx({ amount: 750, kind: 'expense' })];
    expect(dailyBurn({ transactions, range: sameDay })).toBe(750);
  });
});

describe('monthlyBurn', () => {
  it('is dailyBurn × 30', () => {
    const transactions = [tx({ amount: 1000 })];
    // daily = 100, monthly = 3000
    expect(monthlyBurn({ transactions, range })).toBe(100 * 30);
  });
});

describe('determinism', () => {
  it('returns identical results across multiple runs with the same input', () => {
    const transactions = [tx({ amount: 100 }), tx({ amount: 200 }), tx({ amount: 50, kind: 'income' })];
    const a = dailyBurn({ transactions, range });
    const b = dailyBurn({ transactions, range });
    expect(a).toBe(b);
  });
});
