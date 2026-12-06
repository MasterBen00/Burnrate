import { and, eq } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { db } from '@/core/db/client';
import { budgets } from '@/core/db/schema';
import { BudgetSchema } from '@/core/domain/budget';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';
import { SetBudgetInputSchema } from '@/features/budgets/dto';
import { listBudgets } from '@/features/budgets/queries';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    return ok({ budgets: await listBudgets(user.id) });
  } catch (error) {
    return mobileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const input = SetBudgetInputSchema.parse(await request.json());
    await assertOwnership(user.id, 'category', input.categoryId);
    const existing = await db
      .select()
      .from(budgets)
      .where(and(eq(budgets.userId, user.id), eq(budgets.categoryId, input.categoryId), eq(budgets.period, 'monthly')))
      .limit(1);
    const now = nowIso();
    if (existing[0]) {
      await db.update(budgets).set({ amount: input.amount, currency: input.currency, updatedAt: now }).where(eq(budgets.id, existing[0].id));
      return ok({ budget: BudgetSchema.parse({ ...existing[0], amount: input.amount, currency: input.currency, updatedAt: now }) });
    }
    const row = { id: uuidv7(), userId: user.id, categoryId: input.categoryId, amount: input.amount, currency: input.currency, period: 'monthly' as const, createdAt: now, updatedAt: now };
    await db.insert(budgets).values(row);
    return ok({ budget: BudgetSchema.parse(row) }, { status: 201 });
  } catch (error) {
    return mobileError(error);
  }
}
