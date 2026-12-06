import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { subscriptions } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';
import { UpdateSubscriptionInputSchema } from '@/features/subscriptions/dto';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const input = UpdateSubscriptionInputSchema.parse({ ...(await request.json()), id });
    const { id: _id, ...rest } = input;
    await assertOwnership(user.id, 'subscription', id);
    if (rest.accountId) await assertOwnership(user.id, 'account', rest.accountId);
    if (rest.categoryId) await assertOwnership(user.id, 'category', rest.categoryId);
    await db.update(subscriptions).set({ ...rest, updatedAt: nowIso() }).where(and(eq(subscriptions.userId, user.id), eq(subscriptions.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    await assertOwnership(user.id, 'subscription', id);
    await db.delete(subscriptions).where(and(eq(subscriptions.userId, user.id), eq(subscriptions.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
