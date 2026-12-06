import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { budgets } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

type Params = { params: Promise<{ categoryId: string }> };

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { categoryId } = await params;
    await assertOwnership(user.id, 'category', categoryId);
    await db.delete(budgets).where(and(eq(budgets.userId, user.id), eq(budgets.categoryId, categoryId)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
