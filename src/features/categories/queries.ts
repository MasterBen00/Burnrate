import 'server-only';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { categories, transactions } from '@/core/db/schema';
import { CategorySchema, type Category, type CategoryNode } from '@/core/domain/category';
import { buildTree, flattenTree, type FlatCategory } from './service';

export async function listCategories(userId: string, includeArchived = false): Promise<Category[]> {
  const rows = await db
    .select()
    .from(categories)
    .where(includeArchived ? eq(categories.userId, userId) : and(eq(categories.userId, userId), isNull(categories.archivedAt)))
    .orderBy(asc(categories.sortOrder), asc(categories.name));
  return rows.map((r) => CategorySchema.parse(r));
}

export async function listCategoryTree(userId: string, includeArchived = false): Promise<CategoryNode[]> {
  const flat = await listCategories(userId, includeArchived);
  return buildTree(flat);
}

/**
 * Tree-ordered flat list (root then its children, depth-0 / depth-1 tagged).
 * Used by selectors that want to render parents and children together.
 */
export async function listCategoriesForSelector(userId: string): Promise<FlatCategory[]> {
  const tree = await listCategoryTree(userId, false);
  return flattenTree(tree);
}

export async function categoryById(userId: string, id: string): Promise<Category | null> {
  const rows = await db.select().from(categories).where(and(eq(categories.userId, userId), eq(categories.id, id))).limit(1);
  if (rows.length === 0) return null;
  return CategorySchema.parse(rows[0]);
}

export async function categoryHasTransactions(userId: string, id: string): Promise<boolean> {
  const rows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(and(eq(transactions.userId, userId), eq(transactions.categoryId, id)))
    .limit(1);
  return rows.length > 0;
}
