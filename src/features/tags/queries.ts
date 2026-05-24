import 'server-only';
import { and, asc, eq, inArray } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { tags, transactionTags } from '@/core/db/schema';
import { TagSchema, type Tag } from '@/core/domain/tag';

export async function listTags(userId: string): Promise<Tag[]> {
  const rows = await db
    .select()
    .from(tags)
    .where(eq(tags.userId, userId))
    .orderBy(asc(tags.name));
  return rows.map((r) => TagSchema.parse(r));
}

/**
 * Returns a map of transactionId -> Tag[] for the given transaction ids and user.
 */
export async function tagsByTransactionIds(
  userId: string,
  transactionIds: readonly string[],
): Promise<Map<string, Tag[]>> {
  const out = new Map<string, Tag[]>();
  if (transactionIds.length === 0) return out;
  const rows = await db
    .select({
      transactionId: transactionTags.transactionId,
      tagId: tags.id,
      name: tags.name,
      color: tags.color,
      createdAt: tags.createdAt,
      userId: tags.userId,
    })
    .from(transactionTags)
    .innerJoin(tags, eq(tags.id, transactionTags.tagId))
    .where(and(eq(transactionTags.userId, userId), inArray(transactionTags.transactionId, transactionIds as string[])));
  for (const r of rows) {
    const tag: Tag = TagSchema.parse({
      id: r.tagId,
      userId: r.userId,
      name: r.name,
      color: r.color,
      createdAt: r.createdAt,
    });
    const list = out.get(r.transactionId) ?? [];
    list.push(tag);
    out.set(r.transactionId, list);
  }
  return out;
}

export async function tagsForTransaction(userId: string, transactionId: string): Promise<Tag[]> {
  const map = await tagsByTransactionIds(userId, [transactionId]);
  return map.get(transactionId) ?? [];
}
