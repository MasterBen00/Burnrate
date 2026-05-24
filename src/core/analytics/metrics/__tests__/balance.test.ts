import { describe, expect, it } from 'vitest';
import { computeBalance } from '../balance';
import type { Account } from '@/core/domain/account';
import type { BalanceContributingTx } from '../balance';

const acct = (overrides: Partial<Account> = {}): Account => ({
  id: 'A',
  userId: 'user-1',
  name: 'Acct',
  type: 'cash',
  currency: 'BDT',
  openingBalance: 1000,
  includeInBurn: true,
  includeInRunway: true,
  archivedAt: null,
  createdAt: '2026-05-01T00:00:00.000Z',
  updatedAt: '2026-05-01T00:00:00.000Z',
  ...overrides,
});

const tx = (overrides: Partial<BalanceContributingTx> = {}): BalanceContributingTx => ({
  accountId: 'A',
  toAccountId: null,
  kind: 'expense',
  amount: 0,
  ...overrides,
});

describe('computeBalance', () => {
  it('starts at openingBalance with no transactions', () => {
    expect(computeBalance(acct({ openingBalance: 500 }), [])).toBe(500);
  });

  it('adds income, subtracts expense', () => {
    const txs = [tx({ kind: 'income', amount: 200 }), tx({ kind: 'expense', amount: 50 })];
    expect(computeBalance(acct(), txs)).toBe(1000 + 200 - 50);
  });

  it('subtracts transfer-out, adds transfer-in', () => {
    const txs = [
      tx({ kind: 'transfer', amount: 300 }), // outgoing on A
      tx({ accountId: 'B', toAccountId: 'A', kind: 'transfer', amount: 100 }), // incoming on A
    ];
    expect(computeBalance(acct(), txs)).toBe(1000 - 300 + 100);
  });

  it('subtracts debt and installment payments', () => {
    const txs = [
      tx({ kind: 'debt_payment', amount: 50 }),
      tx({ kind: 'installment_payment', amount: 25 }),
      tx({ kind: 'recurring_instance', amount: 10 }),
    ];
    expect(computeBalance(acct(), txs)).toBe(1000 - 85);
  });

  it('ignores transactions on other accounts', () => {
    const txs = [tx({ accountId: 'OTHER', amount: 99999 })];
    expect(computeBalance(acct(), txs)).toBe(1000);
  });

  it('is order-independent', () => {
    const txs = [
      tx({ kind: 'income', amount: 200 }),
      tx({ kind: 'expense', amount: 50 }),
      tx({ kind: 'transfer', amount: 100 }),
    ];
    const a = computeBalance(acct(), txs);
    const b = computeBalance(acct(), [...txs].reverse());
    expect(a).toBe(b);
  });
});
