import { describe, expect, it } from 'vitest';
import { formatCsv } from '../csv';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import type { Transaction } from '@/core/domain/transaction';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

function tx(overrides: Partial<Transaction> & Pick<Transaction, 'id' | 'occurredAt'>): Transaction {
  return {
    userId: 'user-1',
    kind: 'expense',
    amount: 142_000,
    currency: 'BDT',
    accountId: 'acc-cash',
    toAccountId: null,
    categoryId: 'cat-rent',
    paymentMethod: null,
    note: null,
    location: null,
    receiptRef: null,
    timezone: 'Asia/Dhaka',
    sourceRuleId: null,
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:00:00.000Z',
    syncStatus: 'synced',
    ...overrides,
  };
}

const BUNDLE: AnalysisBundle = {
  range,
  priorRange: null,
  current: {
    range,
    metrics: {
      dailyBurn: 0,
      monthlyBurn: 0,
      totalSpend: 0,
      income: 0,
      runwayMonths: null,
      savingsRate: null,
      discretionaryRatio: null,
      mandatoryRatio: null,
      recurringRatio: 0,
    },
    cashflow: { unit: 'week', points: [] },
    categoryBreakdown: [
      {
        categoryId: 'cat-rent',
        name: 'Rent',
        color: null,
        total: 142_000,
        percentOfSpend: 1,
        nature: 'mandatory',
      },
    ],
    topTransactions: [],
    recent: [],
  },
  prior: null,
  accountsSnapshot: [
    {
      id: 'acc-cash',
      name: 'Cash',
      type: 'cash',
      currency: 'BDT',
      balance: 100_000,
      deltaInRange: -142_000,
    },
    {
      id: 'acc-bkash',
      name: 'bKash',
      type: 'bkash',
      currency: 'BDT',
      balance: 50_000,
      deltaInRange: 142_000,
    },
  ],
  recurring: [],
  anomalies: [],
  tagsByTransactionId: {},
  rawTransactions: [
    tx({ id: 'tx-1', occurredAt: '2026-05-10T12:00:00.000Z' }),
    tx({ id: 'tx-2', occurredAt: '2026-05-20T12:00:00.000Z' }),
  ],
  meta: {
    currency: 'BDT',
    timezone: 'Asia/Dhaka',
    transactionCount: 2,
    schemaVersion: '1.0.0',
    generatedAt: '2026-05-31T00:00:00.000Z',
    sourceHash: 'abc123',
  },
};

function lines(content: string): string[] {
  return content.replace(/^\ufeff/, '').split('\n');
}

describe('formatCsv', () => {
  it('starts with UTF-8 BOM for Excel compatibility', () => {
    expect(formatCsv(BUNDLE).content.charCodeAt(0)).toBe(0xfeff);
  });

  it('renders headers in correct order', () => {
    expect(lines(formatCsv(BUNDLE).content)[0]).toBe(
      'Date,Kind,Amount,Currency,Category,Account,To Account,Note',
    );
  });

  it('includes all raw transactions sorted by date descending', () => {
    const output = lines(formatCsv(BUNDLE).content);
    expect(output).toHaveLength(3);
    expect(output[1]).toContain('2026-05-20');
    expect(output[2]).toContain('2026-05-10');
  });

  it('formats amount as major units with 2 decimal places', () => {
    expect(formatCsv(BUNDLE).content).toContain('1420.00');
  });

  it('resolves expense category and account names', () => {
    const output = formatCsv(BUNDLE).content;
    expect(output).toContain('Rent');
    expect(output).toContain('Cash');
  });

  it('leaves Category empty and fills To Account for transfer rows', () => {
    const transferBundle: AnalysisBundle = {
      ...BUNDLE,
      rawTransactions: [
        tx({
          id: 'tx-t1',
          occurredAt: '2026-05-15T00:00:00.000Z',
          kind: 'transfer',
          categoryId: null,
          toAccountId: 'acc-bkash',
        }),
      ],
    };

    const dataLine = lines(formatCsv(transferBundle).content)[1]!;
    const cols = dataLine.split(',');
    expect(cols[4]).toBe('');
    expect(cols[6]).toBe('bKash');
  });

  it('quotes cells containing commas and escapes quotes', () => {
    const noteBundle: AnalysisBundle = {
      ...BUNDLE,
      rawTransactions: [
        tx({
          id: 'tx-c1',
          occurredAt: '2026-05-05T00:00:00.000Z',
          note: 'coffee, "tea"',
        }),
      ],
    };

    expect(formatCsv(noteBundle).content).toContain('"coffee, ""tea"""');
  });

  it('is deterministic and returns tokenEstimate 0', () => {
    const a = formatCsv(BUNDLE);
    const b = formatCsv(BUNDLE);
    expect(a.content).toBe(b.content);
    expect(a.tokenEstimate).toBe(0);
  });
});
