import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';
import { UpdateRecurringRuleInputSchema } from '@/features/recurring/dto';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const input = UpdateRecurringRuleInputSchema.parse({ ...(await request.json()), id });
    const { id: _id, ...rest } = input;
    await assertOwnership(user.id, 'recurringRule', id);
    if (rest.accountId) await assertOwnership(user.id, 'account', rest.accountId);
    if (rest.categoryId) await assertOwnership(user.id, 'category', rest.categoryId);
    await db.update(recurringRules).set({ ...rest, updatedAt: nowIso() }).where(and(eq(recurringRules.userId, user.id), eq(recurringRules.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    await assertOwnership(user.id, 'recurringRule', id);
    await db.delete(recurringRules).where(and(eq(recurringRules.userId, user.id), eq(recurringRules.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
