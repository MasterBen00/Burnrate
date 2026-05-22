import type { Transaction } from '@/core/domain/transaction';
import type { DateRange } from '@/core/lib/dates';

/**
 * Savings rate = (income - spend) / income, restricted to the range.
 *
 * Returns null when income in the range is zero (avoids divide-by-zero).
 * Range comparison is inclusive on both ends (ISO string compare is correct for UTC).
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

export function incomeTotal(input: Input): number {
  let total = 0;
  for (const t of input.transactions) {
    if (t.kind !== 'income') continue;
    if (t.occurredAt < input.range.start || t.occurredAt > input.range.end) continue;
    total += t.amount;
  }
  return total;
}

export function spendTotal(input: Input): number {
  let total = 0;
  for (const t of input.transactions) {
    if (!SPENDING_KINDS.has(t.kind as 'expense')) continue;
    if (t.occurredAt < input.range.start || t.occurredAt > input.range.end) continue;
    total += t.amount;
  }
  return total;
}

export function savingsRate(input: Input): number | null {
  const income = incomeTotal(input);
  if (income <= 0) return null;
  const spend = spendTotal(input);
  return (income - spend) / income;
}
