import { describe, expect, it } from 'vitest';
import { runDashboardPipeline } from '../dashboardPipeline';
import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

const account = (overrides: Partial<Account> = {}): Account => ({
  id: 'A',
  userId: 'user-1',
  name: 'Cash',
  type: 'cash',
  currency: 'BDT',
  openingBalance: 100_000,
  includeInBurn: true,
  includeInRunway: true,
  archivedAt: null,
  createdAt: '2026-04-01T00:00:00.000Z',
  updatedAt: '2026-04-01T00:00:00.000Z',
  ...overrides,
});

const category = (id: string, nature: Category['nature']): Category => ({
  id,
  userId: 'user-1',
  name: id,
  parentId: null,
  nature,
  icon: null,
  color: null,
  sortOrder: 0,
  archivedAt: null,
  createdAt: '2026-04-01T00:00:00.000Z',
  updatedAt: '2026-04-01T00:00:00.000Z',
});

const tx = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 'id-' + Math.random().toString(36).slice(2),
  userId: 'user-1',
  kind: 'expense',
  amount: 100,
  currency: 'BDT',
  accountId: 'A',
  toAccountId: null,
  categoryId: null,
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

describe('runDashboardPipeline', () => {
  it('returns sane empty-state values when there is no data', () => {
    const out = runDashboardPipeline({
      transactions: [],
      accounts: [account()],
      categories: [],
      range,
    });
    expect(out.metrics.dailyBurn).toBe(0);
    expect(out.metrics.monthlyBurn).toBe(0);
    expect(out.metrics.runwayMonths).toBeNull(); // monthly burn = 0
    expect(out.metrics.savingsRate).toBeNull(); // no income
    expect(out.metrics.discretionaryRatio).toBeNull(); // no spend
    expect(out.cashflow.points).toEqual([]);
    expect(out.categoryBreakdown).toEqual([]);
    expect(out.topTransactions).toEqual([]);
    expect(out.recent).toEqual([]);
  });

  it('composes all metrics consistently', () => {
    const cats = [category('rent', 'mandatory'), category('dining', 'discretionary'), category('salary', 'income')];
    const transactions = [
      tx({ id: 't1', amount: 30_000, kind: 'expense', categoryId: 'rent', occurredAt: '2026-05-01T10:00:00.000Z' }),
      tx({ id: 't2', amount: 5_000, kind: 'expense', categoryId: 'dining', occurredAt: '2026-05-10T12:00:00.000Z' }),
      tx({ id: 't3', amount: 50_000, kind: 'income', categoryId: 'salary', occurredAt: '2026-05-15T09:00:00.000Z' }),
    ];

    const out = runDashboardPipeline({ transactions, accounts: [account()], categories: cats, range });

    expect(out.metrics.totalSpend).toBe(35_000);
    expect(out.metrics.income).toBe(50_000);
    expect(out.metrics.savingsRate).toBeCloseTo((50_000 - 35_000) / 50_000);
    expect(out.metrics.discretionaryRatio).toBeCloseTo(5_000 / 35_000);
    expect(out.metrics.runwayMonths).not.toBeNull();
    expect(out.categoryBreakdown[0]?.categoryId).toBe('rent');
    expect(out.categoryBreakdown[0]?.total).toBe(30_000);
    expect(out.topTransactions.map((t) => t.id)).toEqual(['t3', 't1', 't2']);
    expect(out.recent.map((t) => t.id)).toEqual(['t3', 't2', 't1']); // by occurredAt DESC
  });

  it('is deterministic — same input, identical JSON output', () => {
    const cats = [category('rent', 'mandatory')];
    const transactions = [
      tx({ id: 't1', amount: 30_000, categoryId: 'rent', occurredAt: '2026-05-01T10:00:00.000Z' }),
      tx({ id: 't2', amount: 5_000, categoryId: 'rent', occurredAt: '2026-05-02T10:00:00.000Z' }),
    ];
    const a = JSON.stringify(runDashboardPipeline({ transactions, accounts: [account()], categories: cats, range }));
    const b = JSON.stringify(runDashboardPipeline({ transactions, accounts: [account()], categories: cats, range }));
    expect(a).toBe(b);
  });
});
