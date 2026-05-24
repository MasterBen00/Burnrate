'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { z } from 'zod';
import { db } from '@/core/db/client';
import { goals } from '@/core/db/schema';
import { GoalSchema, type Goal } from '@/core/domain/goal';
import {
  CreateGoalInputSchema,
  UpdateGoalInputSchema,
  type CreateGoalInput,
  type UpdateGoalInput,
} from './dto';
import { requireActionUser } from '@/core/auth/session';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';

function revalidate(): void {
  revalidatePath('/goals');
  revalidatePath('/dashboard');
}

export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const user = await requireActionUser();
  const parsed = CreateGoalInputSchema.parse(input);
  if (parsed.accountId) await assertOwnership(user.id, 'account', parsed.accountId);
  const now = nowIso();
  const row = {
    id: uuidv7(),
    userId: user.id,
    label: parsed.label.trim(),
    targetAmount: parsed.targetAmount,
    currency: parsed.currency,
    targetDate: parsed.targetDate,
    accountId: parsed.accountId,
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(goals).values(row);
  revalidate();
  return GoalSchema.parse(row);
}

export async function updateGoal(input: UpdateGoalInput): Promise<void> {
  const user = await requireActionUser();
  const parsed = UpdateGoalInputSchema.parse(input);
  const { id, ...rest } = parsed;
  await assertOwnership(user.id, 'goal', id);
  if (rest.accountId) await assertOwnership(user.id, 'account', rest.accountId);
  await db
    .update(goals)
    .set({ ...rest, updatedAt: nowIso() })
    .where(and(eq(goals.userId, user.id), eq(goals.id, id)));
  revalidate();
}

export async function completeGoal(id: string): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  await assertOwnership(user.id, 'goal', validId);
  const now = nowIso();
  await db
    .update(goals)
    .set({ completedAt: now, updatedAt: now })
    .where(and(eq(goals.userId, user.id), eq(goals.id, validId)));
  revalidate();
}

export async function reopenGoal(id: string): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  await assertOwnership(user.id, 'goal', validId);
  const now = nowIso();
  await db
    .update(goals)
    .set({ completedAt: null, updatedAt: now })
    .where(and(eq(goals.userId, user.id), eq(goals.id, validId)));
  revalidate();
}

export async function deleteGoal(id: string): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  await assertOwnership(user.id, 'goal', validId);
  await db.delete(goals).where(and(eq(goals.userId, user.id), eq(goals.id, validId)));
  revalidate();
}
