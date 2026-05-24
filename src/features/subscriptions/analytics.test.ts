import { describe, it, expect } from 'vitest';
import { monthlyCostFromSubscriptions } from './analytics';
import type { Subscription } from '@/core/domain/subscription';

function makeSub(partial: Partial<Subscription>): Subscription {
  return {
    id: partial.id ?? 'sub-1',
    userId: partial.userId ?? 'u1',
    service: partial.service ?? 'Netflix',
    amount: partial.amount ?? 1500,
    currency: partial.currency ?? 'BDT',
    cadence: partial.cadence ?? 'monthly',
    accountId: partial.accountId ?? 'acc-1',
    categoryId: partial.categoryId ?? null,
    nextRenewalAt: partial.nextRenewalAt ?? '2026-06-01',
    canceledAt: partial.canceledAt ?? null,
    createdAt: partial.createdAt ?? '2026-05-24T00:00:00.000Z',
    updatedAt: partial.updatedAt ?? '2026-05-24T00:00:00.000Z',
  };
}

describe('monthlyCostFromSubscriptions', () => {
  it('returns empty object for no subs', () => {
    expect(monthlyCostFromSubscriptions([])).toEqual({});
  });

  it('sums monthly subs in the same currency', () => {
    const subs = [
      makeSub({ amount: 1500, cadence: 'monthly', currency: 'BDT' }),
      makeSub({ id: 'sub-2', amount: 500, cadence: 'monthly', currency: 'BDT' }),
    ];
    expect(monthlyCostFromSubscriptions(subs)).toEqual({ BDT: 2000 });
  });

  it('amortizes yearly subs by dividing by 12', () => {
    const subs = [makeSub({ amount: 12000, cadence: 'yearly', currency: 'BDT' })];
    expect(monthlyCostFromSubscriptions(subs)).toEqual({ BDT: 1000 });
  });

  it('rounds yearly amortization to integer minor units', () => {
    const subs = [makeSub({ amount: 100, cadence: 'yearly', currency: 'USD' })];
    expect(monthlyCostFromSubscriptions(subs)).toEqual({ USD: 8 });
  });

  it('excludes canceled subs', () => {
    const subs = [
      makeSub({ amount: 1500, cadence: 'monthly', currency: 'BDT' }),
      makeSub({ id: 'sub-2', amount: 9999, cadence: 'monthly', currency: 'BDT', canceledAt: '2026-05-20T00:00:00.000Z' }),
    ];
    expect(monthlyCostFromSubscriptions(subs)).toEqual({ BDT: 1500 });
  });

  it('keeps currencies separate', () => {
    const subs = [
      makeSub({ amount: 1500, currency: 'BDT' }),
      makeSub({ id: 'sub-2', amount: 999, currency: 'USD', cadence: 'monthly' }),
      makeSub({ id: 'sub-3', amount: 12000, currency: 'USD', cadence: 'yearly' }),
    ];
    expect(monthlyCostFromSubscriptions(subs)).toEqual({ BDT: 1500, USD: 1999 });
  });
});
