'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { db } from '@/core/db/client';
import { budgets } from '@/core/db/schema';
import { SetBudgetInputSchema, RemoveBudgetInputSchema, type SetBudgetInput, type RemoveBudgetInput } from './dto';
import { requireActionUser } from '@/core/auth/session';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';

function revalidate(): void {
  revalidatePath('/dashboard');
  revalidatePath('/categories');
}

export async function setBudget(input: SetBudgetInput): Promise<void> {
  const user = await requireActionUser();
  const parsed = SetBudgetInputSchema.parse(input);
  await assertOwnership(user.id, 'category', parsed.categoryId);

  const existing = await db
    .select({ id: budgets.id })
    .from(budgets)
    .where(and(eq(budgets.userId, user.id), eq(budgets.categoryId, parsed.categoryId), eq(budgets.period, 'monthly')))
    .limit(1);

  const now = nowIso();
  if (existing.length > 0) {
    await db
      .update(budgets)
      .set({ amount: parsed.amount, currency: parsed.currency, updatedAt: now })
      .where(and(eq(budgets.userId, user.id), eq(budgets.id, existing[0]!.id)));
  } else {
    await db.insert(budgets).values({
      id: uuidv7(),
      userId: user.id,
      categoryId: parsed.categoryId,
      amount: parsed.amount,
      currency: parsed.currency,
      period: 'monthly',
      createdAt: now,
      updatedAt: now,
    });
  }
  revalidate();
}

export async function removeBudget(input: RemoveBudgetInput): Promise<void> {
  const user = await requireActionUser();
  const parsed = RemoveBudgetInputSchema.parse(input);
  await assertOwnership(user.id, 'category', parsed.categoryId);
  await db
    .delete(budgets)
    .where(and(eq(budgets.userId, user.id), eq(budgets.categoryId, parsed.categoryId)));
  revalidate();
}
