import { eq } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { db } from '@/core/db/client';
import { goals } from '@/core/db/schema';
import { GoalSchema } from '@/core/domain/goal';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';
import { CreateGoalInputSchema } from '@/features/goals/dto';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const rows = await db.select().from(goals).where(eq(goals.userId, user.id));
    return ok({ goals: rows.map((row) => GoalSchema.parse(row)) });
  } catch (error) {
    return mobileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const input = CreateGoalInputSchema.parse(await request.json());
    if (input.accountId) await assertOwnership(user.id, 'account', input.accountId);
    const now = nowIso();
    const row = { id: uuidv7(), userId: user.id, label: input.label, targetAmount: input.targetAmount, currency: input.currency, targetDate: input.targetDate, accountId: input.accountId, completedAt: null, createdAt: now, updatedAt: now };
    await db.insert(goals).values(row);
    return ok({ goal: GoalSchema.parse(row) }, { status: 201 });
  } catch (error) {
    return mobileError(error);
  }
}
