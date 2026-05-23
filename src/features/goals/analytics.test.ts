import { describe, it, expect } from 'vitest';
import { goalProgress } from './analytics';
import type { Account } from '@/core/domain/account';
import type { Transaction } from '@/core/domain/transaction';

const NOW = new Date('2026-05-24T00:00:00.000Z');

function acct(partial: Partial<Account>): Account {
  return {
    id: partial.id ?? 'a1',
    userId: 'u1',
    name: partial.name ?? 'Savings',
    type: partial.type ?? 'savings',
    currency: 'BDT',
    openingBalance: partial.openingBalance ?? 0,
    includeInBurn: true,
    includeInRunway: true,
    archivedAt: partial.archivedAt ?? null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function income(accountId: string, amount: number): Transaction {
  return {
    id: 'tx-' + accountId + '-' + amount,
    userId: 'u1',
    kind: 'income',
    amount,
    currency: 'BDT',
    accountId,
    toAccountId: null,
    categoryId: null,
    paymentMethod: null,
    note: null,
    location: null,
    receiptRef: null,
    occurredAt: '2026-03-01T00:00:00.000Z',
    timezone: 'Asia/Dhaka',
    sourceRuleId: null,
    createdAt: '2026-03-01T00:00:00.000Z',
    updatedAt: '2026-03-01T00:00:00.000Z',
    syncStatus: 'synced',
  };
}

describe('goalProgress', () => {
  it('uses bound account balance when accountId set', () => {
    const accounts = [acct({ id: 'savings', openingBalance: 10_000 })];
    const out = goalProgress({
      targetAmount: 50_000,
      targetDate: '2026-12-31',
      accountId: 'savings',
      completedAt: null,
      accounts,
      transactions: [income('savings', 5_000)],
      now: NOW,
    });
    expect(out.progressMinor).toBe(15_000);
    expect(out.percent).toBe(30);
  });

  it('sums liquid accounts when accountId is null', () => {
    const accounts = [
      acct({ id: 'a', openingBalance: 1_000, type: 'cash' }),
      acct({ id: 'b', openingBalance: 2_000, type: 'bank' }),
      acct({ id: 'c', openingBalance: 9_999, type: 'card' }), // excluded
    ];
    const out = goalProgress({
      targetAmount: 10_000,
      targetDate: '2026-12-31',
      accountId: null,
      completedAt: null,
      accounts,
      transactions: [],
      now: NOW,
    });
    expect(out.progressMinor).toBe(3_000);
  });

  it('caps percent at 200', () => {
    const accounts = [acct({ id: 'savings', openingBalance: 999_999 })];
    const out = goalProgress({
      targetAmount: 10_000,
      targetDate: '2026-12-31',
      accountId: 'savings',
      completedAt: null,
      accounts,
      transactions: [],
      now: NOW,
    });
    expect(out.percent).toBe(200);
    expect(out.status).toBe('completed');
  });

  it('returns completed when completedAt is set', () => {
    const accounts = [acct({ id: 'savings', openingBalance: 100 })];
    const out = goalProgress({
      targetAmount: 50_000,
      targetDate: '2026-12-31',
      accountId: 'savings',
      completedAt: '2026-05-20T00:00:00.000Z',
      accounts,
      transactions: [],
      now: NOW,
    });
    expect(out.status).toBe('completed');
  });

  it('computes daysLeft correctly', () => {
    const out = goalProgress({
      targetAmount: 50_000,
      targetDate: '2026-06-23',
      accountId: null,
      completedAt: null,
      accounts: [],
      transactions: [],
      now: NOW,
    });
    expect(out.daysLeft).toBe(30);
  });

  it('returns behind when targetDate has passed and not completed', () => {
    const accounts = [acct({ id: 'savings', openingBalance: 100 })];
    const out = goalProgress({
      targetAmount: 50_000,
      targetDate: '2026-05-01',
      accountId: 'savings',
      completedAt: null,
      accounts,
      transactions: [],
      now: NOW,
    });
    expect(out.daysLeft).toBe(0);
    expect(out.status).toBe('behind');
  });
});
