import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { tags } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { UpdateTagInputSchema } from '@/features/tags/dto';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const input = UpdateTagInputSchema.parse({ ...(await request.json()), id });
    const { id: _id, ...rest } = input;
    await assertOwnership(user.id, 'tag', id);
    await db.update(tags).set(rest).where(and(eq(tags.userId, user.id), eq(tags.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    await assertOwnership(user.id, 'tag', id);
    await db.delete(tags).where(and(eq(tags.userId, user.id), eq(tags.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
