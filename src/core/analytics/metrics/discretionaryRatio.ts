import type { Transaction } from '@/core/domain/transaction';
import type { Category } from '@/core/domain/category';
import type { DateRange } from '@/core/lib/dates';

/**
 * Discretionary ratio = discretionary spend / (discretionary spend + mandatory spend).
 * Uncategorized spend (categoryId null) is excluded from both numerator and denominator —
 * we can't classify it.
 *
 * Returns null when there's no qualifying spend.
 *
 * Category nature is resolved per-transaction:
 *   - If the transaction's category has parentId === null, use that category's nature.
 *   - If the category has a parent, the child's own nature still wins
 *     (per docs/features/003-categories.md: "A child's `nature` overrides its parent's").
 */

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

type Input = {
  transactions: readonly Pick<Transaction, 'kind' | 'amount' | 'occurredAt' | 'categoryId'>[];
  categories: readonly Pick<Category, 'id' | 'nature'>[];
  range: DateRange;
};

export function discretionaryRatio(input: Input): number | null {
  const natureById = new Map<string, Category['nature']>();
  for (const c of input.categories) natureById.set(c.id, c.nature);

  let discretionary = 0;
  let mandatory = 0;

  for (const t of input.transactions) {
    if (!SPENDING_KINDS.has(t.kind as 'expense')) continue;
    if (t.occurredAt < input.range.start || t.occurredAt > input.range.end) continue;
    if (!t.categoryId) continue;
    const nature = natureById.get(t.categoryId);
    if (nature === 'discretionary') discretionary += t.amount;
    else if (nature === 'mandatory') mandatory += t.amount;
  }

  const denom = discretionary + mandatory;
  if (denom === 0) return null;
  return discretionary / denom;
}

export function mandatoryRatio(input: Input): number | null {
  const r = discretionaryRatio(input);
  if (r === null) return null;
  return 1 - r;
}
