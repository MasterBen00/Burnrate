import type { Transaction } from '@/core/domain/transaction';
import type { Category } from '@/core/domain/category';
import type { DateRange } from '@/core/lib/dates';

/**
 * Category breakdown — expense (and spending-flavored kinds) grouped by category.
 * Output is sorted by (total DESC, name ASC) for determinism.
 *
 * Children roll up to their parents in the breakdown: if a transaction is on
 * "Food → Dining Out", its amount is attributed to "Dining Out" (its direct category),
 * not aggregated up to "Food". Aggregation by parent is a separate analyzer if/when needed.
 */

const SPENDING_KINDS = new Set([
  'expense',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const);

export type CategoryBreakdownItem = {
  categoryId: string | null;
  name: string;
  color: string | null;
  nature: Category['nature'];
  total: number;
  percentOfSpend: number; // 0..1
};

type Input = {
  transactions: readonly Pick<Transaction, 'kind' | 'amount' | 'occurredAt' | 'categoryId'>[];
  categories: readonly Pick<Category, 'id' | 'name' | 'color' | 'nature'>[];
  range: DateRange;
};

export function categoryBreakdown(input: Input): CategoryBreakdownItem[] {
  const byId = new Map<string | null, { total: number; categoryId: string | null }>();
  let grand = 0;

  for (const t of input.transactions) {
    if (!SPENDING_KINDS.has(t.kind as 'expense')) continue;
    if (t.occurredAt < input.range.start || t.occurredAt > input.range.end) continue;
    const key = t.categoryId ?? null;
    const prev = byId.get(key) ?? { total: 0, categoryId: key };
    prev.total += t.amount;
    byId.set(key, prev);
    grand += t.amount;
  }

  const catMeta = new Map(input.categories.map((c) => [c.id, c] as const));
  const items: CategoryBreakdownItem[] = [];
  for (const [, agg] of byId) {
    const meta = agg.categoryId ? catMeta.get(agg.categoryId) : undefined;
    items.push({
      categoryId: agg.categoryId,
      name: meta?.name ?? 'Uncategorized',
      color: meta?.color ?? null,
      nature: meta?.nature ?? 'discretionary',
      total: agg.total,
      percentOfSpend: grand > 0 ? agg.total / grand : 0,
    });
  }

  items.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
  return items;
}
