'use server';

import { db } from '@/core/db/client';
import { categories } from '@/core/db/schema';
import { CategorySchema, type Category } from '@/core/domain/category';

export async function dumpCategories(): Promise<Category[]> {
  const rows = await db.select().from(categories);
  return rows.map((r) => CategorySchema.parse(r));
}
