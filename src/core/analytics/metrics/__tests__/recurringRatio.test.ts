import { describe, expect, it } from 'vitest';
import { recurringRatio } from '../recurringRatio';
import type { Transaction } from '@/core/domain/transaction';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

const tx = (overrides: Partial<Transaction> & Pick<Transaction, 'id'>): Transaction => ({
  userId: 'user-1',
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
