import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { categories } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';
import { ValidationError } from '@/core/lib/errors';
import { UpdateCategoryInputSchema } from '@/features/categories/dto';
import { listCategories } from '@/features/categories/queries';
import { validateDepth, validateNoCycle } from '@/features/categories/service';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const input = UpdateCategoryInputSchema.parse({ ...(await request.json()), id });
    const { id: _id, ...rest } = input;
    await assertOwnership(user.id, 'category', id);
    if (rest.parentId !== undefined) {
      if (rest.parentId) await assertOwnership(user.id, 'category', rest.parentId);
      const all = await listCategories(user.id, true);
      const depth = validateDepth(rest.parentId, all);
      if (!depth.ok) throw new ValidationError(depth.reason);
      const cycle = validateNoCycle(id, rest.parentId, all);
      if (!cycle.ok) throw new ValidationError(cycle.reason);
    }
    await db
      .update(categories)
      .set({ ...rest, updatedAt: nowIso() })
      .where(and(eq(categories.userId, user.id), eq(categories.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    await assertOwnership(user.id, 'category', id);
    await db
      .update(categories)
      .set({ archivedAt: nowIso(), updatedAt: nowIso() })
      .where(and(eq(categories.userId, user.id), eq(categories.id, id)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
