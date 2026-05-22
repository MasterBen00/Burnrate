'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { categories } from '@/core/db/schema';
import { CategorySchema, type Category } from '@/core/domain/category';
import {
  CreateCategoryInputSchema,
  UpdateCategoryInputSchema,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from './dto';
import { buildCategoryRow, validateDepth, validateNoCycle } from './service';
import { listCategories } from './queries';
import { nowIso } from '@/core/lib/dates';
import { ValidationError } from '@/core/lib/errors';

export async function createCategory(input: CreateCategoryInput): Promise<Category> {
  const parsed = CreateCategoryInputSchema.parse(input);
  if (parsed.parentId !== undefined && parsed.parentId !== null) {
    const all = await listCategories(true);
    const depth = validateDepth(parsed.parentId, all);
    if (!depth.ok) throw new ValidationError(depth.reason);
  }
  const row = buildCategoryRow(parsed);
  await db.insert(categories).values(row);
  revalidatePath('/categories');
  revalidatePath('/');
  return CategorySchema.parse(row);
}

export async function updateCategory(input: UpdateCategoryInput): Promise<void> {
  const parsed = UpdateCategoryInputSchema.parse(input);
  const { id, ...rest } = parsed;

  if (rest.parentId !== undefined) {
    const all = await listCategories(true);
    const depth = validateDepth(rest.parentId, all);
    if (!depth.ok) throw new ValidationError(depth.reason);
    const cycle = validateNoCycle(id, rest.parentId, all);
    if (!cycle.ok) throw new ValidationError(cycle.reason);
  }

  await db
    .update(categories)
    .set({ ...rest, updatedAt: nowIso() })
    .where(eq(categories.id, id));
  revalidatePath('/categories');
  revalidatePath('/');
}

export async function archiveCategory(id: string): Promise<void> {
  await db
    .update(categories)
    .set({ archivedAt: nowIso(), updatedAt: nowIso() })
    .where(eq(categories.id, id));
  revalidatePath('/categories');
  revalidatePath('/');
}

export async function restoreCategory(id: string): Promise<void> {
  await db
    .update(categories)
    .set({ archivedAt: null, updatedAt: nowIso() })
    .where(eq(categories.id, id));
  revalidatePath('/categories');
  revalidatePath('/');
}
