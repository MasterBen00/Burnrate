import { db } from '@/core/db/client';
import { categories } from '@/core/db/schema';
import { CategorySchema } from '@/core/domain/category';
import { assertOwnership } from '@/core/auth/ownership';
import { CreateCategoryInputSchema } from '@/features/categories/dto';
import { listCategories } from '@/features/categories/queries';
import { buildCategoryRow, validateDepth } from '@/features/categories/service';
import { ValidationError } from '@/core/lib/errors';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    return ok({ categories: await listCategories(user.id, false) });
  } catch (error) {
    return mobileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const input = CreateCategoryInputSchema.parse(await request.json());
    if (input.parentId) {
      await assertOwnership(user.id, 'category', input.parentId);
      const depth = validateDepth(input.parentId, await listCategories(user.id, true));
      if (!depth.ok) throw new ValidationError(depth.reason);
    }
    const row = buildCategoryRow(input, user.id);
    await db.insert(categories).values(row);
    return ok({ category: CategorySchema.parse(row) }, { status: 201 });
  } catch (error) {
    return mobileError(error);
  }
}
