import type { Subscription } from '@/core/domain/subscription';

/**
 * Aggregate active-subscription cost per currency, expressed in minor units per month.
 * Yearly subs are amortized as amount / 12 (rounded). Canceled subs are excluded.
 *
 * Multi-currency users see a per-currency object rather than a meaningless single total —
 * we don't do FX conversion.
 */
export function monthlyCostFromSubscriptions(subs: Subscription[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const sub of subs) {
    if (sub.canceledAt !== null) continue;
    const monthly = sub.cadence === 'yearly' ? Math.round(sub.amount / 12) : sub.amount;
    totals[sub.currency] = (totals[sub.currency] ?? 0) + monthly;
  }
  return totals;
}
