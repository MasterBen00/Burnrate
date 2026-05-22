import type { Transaction } from '@/core/domain/transaction';
import type { DateRange } from '@/core/lib/dates';

/**
 * Top N transactions in the range, sorted by amount descending.
 * Spending-flavored kinds + income are eligible; transfers are excluded.
 *
 * Tie-breaker for determinism: amount DESC, then occurredAt DESC, then id ASC.
 */

const ELIGIBLE_KINDS = new Set([
  'expense',
  'income',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

type Input = {
  transactions: readonly Transaction[];
  range: DateRange;
  limit: number;
};

export function topTransactions(input: Input): Transaction[] {
  const eligible = input.transactions.filter(
    (t) =>
      ELIGIBLE_KINDS.has(t.kind as 'expense') &&
      t.occurredAt >= input.range.start &&
      t.occurredAt <= input.range.end,
  );
  eligible.sort((a, b) => {
    if (b.amount !== a.amount) return b.amount - a.amount;
    if (b.occurredAt !== a.occurredAt) return b.occurredAt > a.occurredAt ? 1 : -1;
    return a.id.localeCompare(b.id);
  });
  return eligible.slice(0, input.limit);
}
