import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';
import { UpdateAccountInputSchema } from '@/features/accounts/dto';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const input = UpdateAccountInputSchema.parse({ ...(await request.json()), id });
    const { id: _id, ...rest } = input;
    await assertOwnership(user.id, 'account', id);
    await db
      .update(accounts)
      .set({ ...rest, updatedAt: nowIso() })
      .where(and(eq(accounts.userId, user.id), eq(accounts.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    await assertOwnership(user.id, 'account', id);
    await db
      .update(accounts)
      .set({ archivedAt: nowIso(), updatedAt: nowIso() })
      .where(and(eq(accounts.userId, user.id), eq(accounts.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
