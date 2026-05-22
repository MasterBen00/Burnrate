import type { Transaction } from '@/core/domain/transaction';
import type { DateRange } from '@/core/lib/dates';
import { diffInDays } from '@/core/lib/dates';

/**
 * Burn = outflow of money. Inflow (income) and transfers are NOT counted.
 * Only `kind === 'expense'` and the spending-flavored kinds
 * (recurring_instance / installment_payment / debt_payment) contribute.
 *
 * All amounts are minor units. The caller decides how to display.
 *
 * Determinism: time is passed in via `range`. No Date.now() reads.
 */

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

type Input = {
  transactions: readonly Pick<Transaction, 'kind' | 'amount' | 'occurredAt'>[];
  range: DateRange;
};

function sumSpend(input: Input): number {
  let total = 0;
  for (const t of input.transactions) {
    if (!SPENDING_KINDS.has(t.kind as 'expense')) continue;
    if (t.occurredAt < input.range.start || t.occurredAt > input.range.end) continue;
    total += t.amount;
  }
  return total;
}

/**
 * Average daily spend over the range. Returns 0 when the range has no spend.
 */
export function dailyBurn(input: Input): number {
  const days = Math.max(1, diffInDays(input.range.start, input.range.end));
  return Math.round(sumSpend(input) / days);
}

/**
 * Canonical monthly burn: daily × 30 (per docs/architecture/DOMAIN_GLOSSARY.md).
 */
export function monthlyBurn(input: Input): number {
  return dailyBurn(input) * 30;
}

/**
 * Total spend in the range (the raw number).
 */
export function totalSpend(input: Input): number {
  return sumSpend(input);
}
