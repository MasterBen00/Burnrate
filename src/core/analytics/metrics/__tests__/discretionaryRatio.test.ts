import { describe, expect, it } from 'vitest';
import { discretionaryRatio, mandatoryRatio } from '../discretionaryRatio';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

const cats = [
  { id: 'rent', nature: 'mandatory' as const },
  { id: 'dining', nature: 'discretionary' as const },
  { id: 'salary', nature: 'income' as const },
  { id: 'savings', nature: 'transfer' as const },
];

const baseTx = {
  kind: 'expense' as const,
  amount: 100,
  occurredAt: '2026-05-15T12:00:00.000Z',
};

describe('discretionaryRatio', () => {
  it('computes the ratio over qualifying spend', () => {
    const transactions = [
      { ...baseTx, amount: 30, categoryId: 'dining' },
      { ...baseTx, amount: 70, categoryId: 'rent' },
    ];
    expect(discretionaryRatio({ transactions, categories: cats, range })).toBe(0.3);
  });

  it('excludes income and transfer categories from the denominator', () => {
    const transactions = [
      { ...baseTx, amount: 100, categoryId: 'dining' },
      { ...baseTx, amount: 100, categoryId: 'rent' },
      { ...baseTx, amount: 500, categoryId: 'salary', kind: 'income' as const },
      { ...baseTx, amount: 1000, categoryId: 'savings', kind: 'transfer' as const },
    ];
    expect(discretionaryRatio({ transactions, categories: cats, range })).toBe(0.5);
  });

  it('excludes uncategorized transactions', () => {
    const transactions = [
      { ...baseTx, amount: 100, categoryId: 'dining' },
      { ...baseTx, amount: 9999, categoryId: null },
    ];
    expect(discretionaryRatio({ transactions, categories: cats, range })).toBe(1);
  });

  it('returns null when there is no qualifying spend', () => {
    expect(discretionaryRatio({ transactions: [], categories: cats, range })).toBeNull();
  });

  it('mandatoryRatio equals 1 - discretionaryRatio', () => {
    const transactions = [
      { ...baseTx, amount: 30, categoryId: 'dining' },
      { ...baseTx, amount: 70, categoryId: 'rent' },
    ];
    expect(mandatoryRatio({ transactions, categories: cats, range })).toBeCloseTo(0.7);
  });
});
