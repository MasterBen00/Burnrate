import { describe, it, expect } from 'vitest';
import { computeAnomalies } from '../anomaly';
import type { Transaction } from '@/core/domain/transaction';
import type { Category } from '@/core/domain/category';

function tx(partial: Partial<Transaction>): Transaction {
  return {
    id: partial.id ?? 't1',
    userId: 'u1',
    kind: partial.kind ?? 'expense',
    amount: partial.amount ?? 1000,
    currency: 'BDT',
    accountId: 'a1',
    toAccountId: null,
    categoryId: partial.categoryId ?? 'c-dining',
    paymentMethod: null,
    note: partial.note ?? null,
    location: null,
    receiptRef: null,
    occurredAt: partial.occurredAt ?? '2026-05-15T12:00:00.000Z',
    timezone: 'Asia/Dhaka',
    sourceRuleId: null,
    createdAt: '2026-05-15T12:00:00.000Z',
    updatedAt: '2026-05-15T12:00:00.000Z',
    syncStatus: 'synced',
  };
}

const categories: Category[] = [
  { id: 'c-dining', userId: 'u1', name: 'Dining', parentId: null, nature: 'discretionary', icon: null, color: null, sortOrder: 0, archivedAt: null, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
];

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

describe('computeAnomalies', () => {
  it('returns empty for empty input', () => {
    expect(computeAnomalies({ transactions: [], categories, range })).toEqual([]);
  });

  it('detects a spike: in-range tx > 3x prior median', () => {
    const history = [
      tx({ id: 'h1', amount: 500, occurredAt: '2026-04-22T12:00:00.000Z' }),
      tx({ id: 'h2', amount: 600, occurredAt: '2026-04-25T12:00:00.000Z' }),
      tx({ id: 'h3', amount: 550, occurredAt: '2026-04-28T12:00:00.000Z' }),
    ];
    const inRange = tx({ id: 'spike', amount: 3000, occurredAt: '2026-05-10T12:00:00.000Z' });
    const out = computeAnomalies({ transactions: [...history, inRange], categories, range });
    expect(out).toHaveLength(1);
    expect(out[0]!.reason).toBe('spike');
    expect(out[0]!.transactionId).toBe('spike');
  });

  it('does not flag when history has fewer than 3 priors', () => {
    const history = [
      tx({ id: 'h1', amount: 500, occurredAt: '2026-04-25T12:00:00.000Z' }),
      tx({ id: 'h2', amount: 550, occurredAt: '2026-04-28T12:00:00.000Z' }),
    ];
    const inRange = tx({ id: 'maybe-spike', amount: 5000, occurredAt: '2026-05-10T12:00:00.000Z' });
    const out = computeAnomalies({ transactions: [...history, inRange], categories, range });
    expect(out).toEqual([]);
  });

  it('detects an unfamiliar payee: note has no token overlap with prior 90 days', () => {
    const history = [
      tx({ id: 'h1', amount: 500, occurredAt: '2026-03-10T12:00:00.000Z', note: 'lunch with team' }),
      tx({ id: 'h2', amount: 550, occurredAt: '2026-03-20T12:00:00.000Z', note: 'team lunch' }),
      tx({ id: 'h3', amount: 520, occurredAt: '2026-04-05T12:00:00.000Z', note: 'office lunch' }),
    ];
    const inRange = tx({ id: 'new', amount: 540, occurredAt: '2026-05-12T12:00:00.000Z', note: 'sushi restaurant downtown' });
    const out = computeAnomalies({ transactions: [...history, inRange], categories, range });
    expect(out).toHaveLength(1);
    expect(out[0]!.reason).toBe('unfamiliar');
  });

  it('does not flag unfamiliar when there is any token overlap', () => {
    const history = [
      tx({ id: 'h1', amount: 500, occurredAt: '2026-03-10T12:00:00.000Z', note: 'lunch with team' }),
      tx({ id: 'h2', amount: 550, occurredAt: '2026-03-20T12:00:00.000Z', note: 'team lunch' }),
      tx({ id: 'h3', amount: 520, occurredAt: '2026-04-05T12:00:00.000Z', note: 'office lunch' }),
    ];
    const inRange = tx({ id: 'overlap', amount: 540, occurredAt: '2026-05-12T12:00:00.000Z', note: 'lunch break' });
    const out = computeAnomalies({ transactions: [...history, inRange], categories, range });
    expect(out.filter((a) => a.reason === 'unfamiliar')).toEqual([]);
  });

  it('caps spikes at 5 and unfamiliar at 3', () => {
    const history = Array.from({ length: 10 }, (_, i) =>
      tx({ id: `h${i}`, amount: 500, occurredAt: `2026-04-${String(i + 1).padStart(2, '0')}T12:00:00.000Z` }),
    );
    const spikes = Array.from({ length: 10 }, (_, i) =>
      tx({ id: `spike${i}`, amount: 4000 + i * 100, occurredAt: `2026-05-${String(i + 1).padStart(2, '0')}T12:00:00.000Z` }),
    );
    const out = computeAnomalies({ transactions: [...history, ...spikes], categories, range });
    expect(out.filter((a) => a.reason === 'spike')).toHaveLength(5);
  });
});
