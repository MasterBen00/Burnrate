import { describe, expect, it } from 'vitest';
import { cashflowSeries, chooseUnit } from '../cashflow';

const range10d = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-10T23:59:59.999Z' };

describe('chooseUnit', () => {
  it('picks day for ranges ≤ 60d', () => {
    expect(chooseUnit({ start: '2026-05-01T00:00:00.000Z', end: '2026-06-15T00:00:00.000Z' })).toBe('day');
  });
  it('picks week for ranges between 60 and 365 days', () => {
    expect(chooseUnit({ start: '2026-01-01T00:00:00.000Z', end: '2026-12-01T00:00:00.000Z' })).toBe('week');
  });
  it('picks month for ranges > 365 days', () => {
    expect(chooseUnit({ start: '2024-01-01T00:00:00.000Z', end: '2026-01-01T00:00:00.000Z' })).toBe('month');
  });
});

describe('cashflowSeries (day)', () => {
  it('buckets income and outflow by day and computes net + cumulative', () => {
    const transactions = [
      { kind: 'income' as const, amount: 1000, occurredAt: '2026-05-01T12:00:00.000Z' },
      { kind: 'expense' as const, amount: 200, occurredAt: '2026-05-02T08:00:00.000Z' },
      { kind: 'expense' as const, amount: 50, occurredAt: '2026-05-02T20:00:00.000Z' },
      { kind: 'transfer' as const, amount: 9999, occurredAt: '2026-05-03T10:00:00.000Z' }, // excluded
    ];
    const result = cashflowSeries({ transactions, range: range10d, unit: 'day' });
    expect(result.unit).toBe('day');
    expect(result.points).toEqual([
      { date: '2026-05-01', in: 1000, out: 0, net: 1000, cumulative: 1000 },
      { date: '2026-05-02', in: 0, out: 250, net: -250, cumulative: 750 },
    ]);
  });

  it('returns empty points for an empty transaction list', () => {
    const result = cashflowSeries({ transactions: [], range: range10d, unit: 'day' });
    expect(result.points).toEqual([]);
  });

  it('is deterministic across multiple calls', () => {
    const transactions = [
      { kind: 'expense' as const, amount: 100, occurredAt: '2026-05-02T08:00:00.000Z' },
      { kind: 'expense' as const, amount: 200, occurredAt: '2026-05-04T08:00:00.000Z' },
    ];
    const a = JSON.stringify(cashflowSeries({ transactions, range: range10d }));
    const b = JSON.stringify(cashflowSeries({ transactions, range: range10d }));
    expect(a).toBe(b);
  });
});
