import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { goals } from '@/core/db/schema';
import { GoalSchema, type Goal } from '@/core/domain/goal';

export async function listGoals(userId: string): Promise<Goal[]> {
  const rows = await db
    .select()
    .from(goals)
    .where(eq(goals.userId, userId))
    .orderBy(asc(goals.completedAt), asc(goals.targetDate));
  return rows.map((r) => GoalSchema.parse(r));
}
