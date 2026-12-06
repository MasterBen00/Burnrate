import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { goals } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';
import { UpdateGoalInputSchema } from '@/features/goals/dto';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const input = UpdateGoalInputSchema.parse({ ...(await request.json()), id });
    const { id: _id, ...rest } = input;
    await assertOwnership(user.id, 'goal', id);
    if (rest.accountId) await assertOwnership(user.id, 'account', rest.accountId);
    await db.update(goals).set({ ...rest, updatedAt: nowIso() }).where(and(eq(goals.userId, user.id), eq(goals.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    await assertOwnership(user.id, 'goal', id);
    await db.delete(goals).where(and(eq(goals.userId, user.id), eq(goals.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
