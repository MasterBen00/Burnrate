import { describe, expect, it } from 'vitest';
import { runRangeExporter } from '../../exporters/RangeExporter';
import { TransactionSchema } from '@/core/domain/transaction';
import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

const tx = (overrides: Partial<Transaction> & Pick<Transaction, 'id'>): Transaction => ({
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

const ACCOUNTS: Account[] = [
  {
    id: 'A',
    name: 'Cash',
    type: 'cash',
    currency: 'BDT',
    openingBalance: 100_000,
    includeInBurn: true,
    includeInRunway: true,
    archivedAt: null,
    createdAt: '2026-04-01T00:00:00.000Z',
    updatedAt: '2026-04-01T00:00:00.000Z',
  },
];

const CATEGORIES: Category[] = [
  {
    id: 'rent',
    name: 'Rent',
    parentId: null,
    nature: 'mandatory',
    icon: null,
    color: null,
    sortOrder: 0,
    archivedAt: null,
    createdAt: '2026-04-01T00:00:00.000Z',
    updatedAt: '2026-04-01T00:00:00.000Z',
  },
];

const FIXTURE_TX: Transaction[] = [
  tx({ id: 't1', amount: 30_000, categoryId: 'rent', occurredAt: '2026-05-01T10:00:00.000Z' }),
  tx({ id: 't2', amount: 50_000, kind: 'income', occurredAt: '2026-05-15T09:00:00.000Z' }),
];

describe('runRangeExporter — json', () => {
  it('parses as JSON and contains canonical top-level keys in order', () => {
    const artifact = runRangeExporter({
      request: {
        range,
        format: 'json',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt: '2026-06-01T00:00:00.000Z',
      },
      transactions: FIXTURE_TX,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
    });
    const parsed = JSON.parse(artifact.content);
    expect(Object.keys(parsed)).toEqual([
      'schemaVersion',
      'generatedAt',
      'range',
      'metadata',
      'metrics',
      'accounts',
      'categories',
      'topTransactions',
      'cashflow',
      'recurring',
      'anomalies',
      'behavioral',
      'transactions',
      'prompts',
    ]);
    expect(parsed.schemaVersion).toBe('1.0.0');
  });

  it('emitted transactions re-validate against the canonical Zod schema', () => {
    const artifact = runRangeExporter({
      request: {
        range,
        format: 'json',
        modelTarget: 'generic',
        intent: 'general',
        currency: 'BDT',
        timezone: 'Asia/Dhaka',
        generatedAt: '2026-06-01T00:00:00.000Z',
      },
      transactions: FIXTURE_TX,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
    });
    const parsed = JSON.parse(artifact.content);
    // Strip transactions don't include syncStatus (intentional — it's local-only).
    // Re-parse against the full schema with syncStatus added back for the test.
    for (const t of parsed.transactions) {
      const enriched = { ...t, receiptRef: null, syncStatus: 'synced' };
      expect(() => TransactionSchema.parse(enriched)).not.toThrow();
    }
  });

  it('is byte-equal across runs (determinism rule)', () => {
    const req = {
      range,
      format: 'json' as const,
      modelTarget: 'generic' as const,
      intent: 'general' as const,
      currency: 'BDT',
      timezone: 'Asia/Dhaka',
      generatedAt: '2026-06-01T00:00:00.000Z',
    };
    const a = runRangeExporter({ request: req, transactions: FIXTURE_TX, accounts: ACCOUNTS, categories: CATEGORIES }).content;
    const b = runRangeExporter({ request: req, transactions: FIXTURE_TX, accounts: ACCOUNTS, categories: CATEGORIES }).content;
    expect(a).toBe(b);
  });
});
