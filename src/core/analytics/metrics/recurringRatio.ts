import type { Transaction } from '@/core/domain/transaction';
import type { DateRange } from '@/core/lib/dates';

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

type Input = {
  transactions: readonly Pick<Transaction, 'kind' | 'amount' | 'occurredAt' | 'sourceRuleId'>[];
  range: DateRange;
};

/**
 * Share of spending in the range that came from rule-linked transactions.
 * Returns 0 when total spend is zero (no NaN).
 */
export function recurringRatio(input: Input): number {
  let total = 0;
  let linked = 0;
  for (const t of input.transactions) {
    if (!SPENDING_KINDS.has(t.kind as 'expense')) continue;
    if (t.occurredAt < input.range.start || t.occurredAt > input.range.end) continue;
    total += t.amount;
    if (t.sourceRuleId !== null) linked += t.amount;
  }
  if (total === 0) return 0;
  return linked / total;
}
