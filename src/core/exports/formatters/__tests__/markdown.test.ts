import { describe, expect, it } from 'vitest';
import { runRangeExporter } from '../../exporters/RangeExporter';
import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { RecurringRule } from '@/core/domain/recurringRule';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };
const generatedAt = '2026-06-01T00:00:00.000Z';

const account = (id: string, name: string, type: Account['type'] = 'cash', opening = 100_000): Account => ({
  id,
  userId: 'user-1',
  name,
  type,
  currency: 'BDT',
  openingBalance: opening,
  includeInBurn: true,
  includeInRunway: true,
  archivedAt: null,
  createdAt: '2026-04-01T00:00:00.000Z',
  updatedAt: '2026-04-01T00:00:00.000Z',
});

const category = (id: string, name: string, nature: Category['nature']): Category => ({
  id,
  userId: 'user-1',
  name,
  parentId: null,
  nature,
  icon: null,
  color: null,
  sortOrder: 0,
  archivedAt: null,
  createdAt: '2026-04-01T00:00:00.000Z',
  updatedAt: '2026-04-01T00:00:00.000Z',
});

const recurringRule = (overrides: Partial<RecurringRule> & Pick<RecurringRule, 'id' | 'label'>): RecurringRule => ({
  userId: 'user-1',
  amount: 28_000,
  currency: 'BDT',
  accountId: 'A',
  categoryId: 'rent',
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

const tx = (overrides: Partial<Transaction> & Pick<Transaction, 'id'>): Transaction => ({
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

const FIXTURE_TX: Transaction[] = [
  // Prior period (April), used for prior-period comparison
  tx({ id: 'p1', amount: 28_000, kind: 'expense', accountId: 'A', categoryId: 'rent', occurredAt: '2026-04-01T10:00:00.000Z' }),
  tx({ id: 'p2', amount: 2_500, kind: 'expense', accountId: 'A', categoryId: 'dining', occurredAt: '2026-04-15T20:00:00.000Z' }),
  tx({ id: 'p3', amount: 50_000, kind: 'income', accountId: 'A', categoryId: 'salary', occurredAt: '2026-04-25T09:00:00.000Z' }),
  // Current period (May)
  tx({ id: 't1', amount: 30_000, kind: 'expense', accountId: 'A', categoryId: 'rent', occurredAt: '2026-05-01T10:00:00.000Z', note: 'May rent' }),
  tx({ id: 't2', amount: 5_000, kind: 'expense', accountId: 'B', categoryId: 'dining', occurredAt: '2026-05-10T20:00:00.000Z', note: 'Dinner' }),
  tx({ id: 't3', amount: 50_000, kind: 'income', accountId: 'A', categoryId: 'salary', occurredAt: '2026-05-15T09:00:00.000Z' }),
  tx({ id: 't4', amount: 1_200, kind: 'expense', accountId: 'B', categoryId: 'dining', occurredAt: '2026-05-22T13:00:00.000Z' }),
];

const ACCOUNTS: Account[] = [account('A', 'City Bank', 'bank', 175_000), account('B', 'bKash', 'bkash', 12_000)];
const CATEGORIES: Category[] = [
  category('rent', 'Rent', 'mandatory'),
  category('dining', 'Dining Out', 'discretionary'),
  category('salary', 'Salary', 'income'),
];

describe('runRangeExporter — markdown', () => {
  it('produces the canonical 11 sections', async () => {
    const artifact = await runRangeExporter({
      request: {
        range,
        format: 'markdown',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: FIXTURE_TX,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
    });

    expect(artifact.format).toBe('markdown');
    expect(artifact.content).toMatch(/^# Burnrate Export/);
    expect(artifact.content).toContain('## 1. TL;DR');
    expect(artifact.content).toContain('## 2. Headline Metrics');
    expect(artifact.content).toContain('## 3. Accounts Snapshot');
    expect(artifact.content).toContain('## 4. Category Breakdown');
    expect(artifact.content).toContain('## 5. Top 10 Transactions');
    expect(artifact.content).toContain('## 6. Cashflow Timeline');
    expect(artifact.content).toContain('## 7. Recurring Detected');
    expect(artifact.content).toContain('## 8. Anomalies');
    expect(artifact.content).toContain('## 9. Behavioral Signals');
    expect(artifact.content).toContain('## 10. Raw Transactions');
    expect(artifact.content).toContain('## 11. Pre-built Prompts');
  });

  it('is byte-equal across runs (determinism rule)', async () => {
    const req = {
      range,
      format: 'markdown' as const,
      modelTarget: 'generic' as const,
      intent: 'general' as const,
      currency: 'BDT',
      timezone: 'Asia/Dhaka',
      generatedAt,
    };
    const a = (await runRangeExporter({ request: req, transactions: FIXTURE_TX, accounts: ACCOUNTS, categories: CATEGORIES })).content;
    const b = (await runRangeExporter({ request: req, transactions: FIXTURE_TX, accounts: ACCOUNTS, categories: CATEGORIES })).content;
    expect(a).toBe(b);
  });

  it('emits prior-period Δ columns when comparable data exists', async () => {
    const artifact = await runRangeExporter({
      request: {
        range,
        format: 'markdown',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: FIXTURE_TX,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
    });
    // The fixture has April data → Δ should be a number, not "—".
    expect(artifact.content).toMatch(/\| Monthly burn \|[^|]+\|[^|]+\| [+-]?\d+% \|/);
  });

  it('handles zero-transaction periods gracefully', async () => {
    const empty = await runRangeExporter({
      request: {
        range,
        format: 'markdown',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: [],
      accounts: ACCOUNTS,
      categories: CATEGORIES,
    });
    expect(empty.content).toContain('No transactions in this period.');
    // Still includes every section header — the LLM uses structure as a checklist.
    for (const h of ['## 1.', '## 2.', '## 6.', '## 10.', '## 11.']) {
      expect(empty.content).toContain(h);
    }
  });

  it('populates section 7 recurring rows and headline recurring ratio', async () => {
    const artifact = await runRangeExporter({
      request: {
        range,
        format: 'markdown',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt,
      },
      transactions: [
        ...FIXTURE_TX,
        tx({
          id: 'rent-hit',
          amount: 28_000,
          kind: 'recurring_instance',
          sourceRuleId: 'rent-rule',
          categoryId: 'rent',
          occurredAt: '2026-05-05T10:00:00.000Z',
        }),
      ],
      accounts: ACCOUNTS,
      categories: CATEGORIES,
      recurringRules: [recurringRule({ id: 'rent-rule', label: 'Rent' })],
    });

    expect(artifact.content).toContain('| Rent | monthly | 5 |');
    expect(artifact.content).toContain('| Recurring % of spend |');
    expect(artifact.content).toContain('active rule(s)');
  });
});
