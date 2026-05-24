'use server';

import { db } from '@/core/db/client';
import { categories } from '@/core/db/schema';
import { CategorySchema, type Category } from '@/core/domain/category';
import { requireActionUser } from '@/core/auth/session';
import { eq } from 'drizzle-orm';

export async function dumpCategories(): Promise<Category[]> {
  const user = await requireActionUser();
  const rows = await db.select().from(categories).where(eq(categories.userId, user.id));
  return rows.map((r) => CategorySchema.parse(r));
}
