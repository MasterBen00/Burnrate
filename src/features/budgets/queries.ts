import 'server-only';
import { and, eq, gte, lte } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { budgets, categories, transactions } from '@/core/db/schema';
import { BudgetSchema, type Budget } from '@/core/domain/budget';

export async function listBudgets(userId: string): Promise<Budget[]> {
  const rows = await db.select().from(budgets).where(eq(budgets.userId, userId));
  return rows.map((r) => BudgetSchema.parse(r));
}

export async function budgetForCategory(userId: string, categoryId: string): Promise<Budget | null> {
  const rows = await db
    .select()
    .from(budgets)
    .where(and(eq(budgets.userId, userId), eq(budgets.categoryId, categoryId)))
    .limit(1);
  if (rows.length === 0) return null;
  return BudgetSchema.parse(rows[0]!);
}

export type BudgetWithCategory = Budget & {
  categoryName: string;
  spentMinor: number;
};

/**
 * Active budgets with current-month spend joined in. Filters out budgets whose
 * category was archived.
 */
export async function listBudgetsWithSpend(userId: string): Promise<BudgetWithCategory[]> {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999)).toISOString();

  const rows = await db
    .select({
      id: budgets.id,
      userId: budgets.userId,
      categoryId: budgets.categoryId,
      amount: budgets.amount,
      currency: budgets.currency,
      period: budgets.period,
      createdAt: budgets.createdAt,
      updatedAt: budgets.updatedAt,
      categoryName: categories.name,
      categoryArchivedAt: categories.archivedAt,
    })
    .from(budgets)
    .innerJoin(categories, eq(categories.id, budgets.categoryId))
    .where(eq(budgets.userId, userId));

  const out: BudgetWithCategory[] = [];
  for (const r of rows) {
    if (r.categoryArchivedAt !== null) continue;
    const spendRows = await db
      .select({ amount: transactions.amount })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.categoryId, r.categoryId),
          gte(transactions.occurredAt, monthStart),
          lte(transactions.occurredAt, monthEnd),
        ),
      );
    const spentMinor = spendRows.reduce((sum, x) => sum + x.amount, 0);
    out.push(
      BudgetSchema.parse({
        id: r.id,
        userId: r.userId,
        categoryId: r.categoryId,
        amount: r.amount,
        currency: r.currency,
        period: r.period,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      }) as Budget & { categoryName: string; spentMinor: number },
    );
    const lastIdx = out.length - 1;
    out[lastIdx] = { ...out[lastIdx]!, categoryName: r.categoryName, spentMinor };
  }

  return out.sort((a, b) => a.categoryName.localeCompare(b.categoryName));
}
