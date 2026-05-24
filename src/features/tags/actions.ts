'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, inArray } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { z } from 'zod';
import { db } from '@/core/db/client';
import { tags, transactionTags } from '@/core/db/schema';
import { TagSchema, type Tag } from '@/core/domain/tag';
import {
  CreateTagInputSchema,
  UpdateTagInputSchema,
  SetTransactionTagsInputSchema,
  type CreateTagInput,
  type UpdateTagInput,
  type SetTransactionTagsInput,
} from './dto';
import { requireActionUser } from '@/core/auth/session';
import { assertOwnership } from '@/core/auth/ownership';
import { nowIso } from '@/core/lib/dates';

function revalidate(): void {
  revalidatePath('/tags');
  revalidatePath('/transactions');
  revalidatePath('/');
}

export async function createTag(input: CreateTagInput): Promise<Tag> {
  const user = await requireActionUser();
  const parsed = CreateTagInputSchema.parse(input);
  const row = {
    id: uuidv7(),
    userId: user.id,
    name: parsed.name.trim(),
    color: parsed.color,
    createdAt: nowIso(),
  };
  await db.insert(tags).values(row);
  revalidate();
  return TagSchema.parse(row);
}

export async function updateTag(input: UpdateTagInput): Promise<void> {
  const user = await requireActionUser();
  const parsed = UpdateTagInputSchema.parse(input);
  await assertOwnership(user.id, 'tag', parsed.id);
  const patch: Record<string, unknown> = {};
  if (parsed.name !== undefined) patch.name = parsed.name.trim();
  if (parsed.color !== undefined) patch.color = parsed.color;
  if (Object.keys(patch).length === 0) return;
  await db
    .update(tags)
    .set(patch)
    .where(and(eq(tags.userId, user.id), eq(tags.id, parsed.id)));
  revalidate();
}

export async function deleteTag(id: string): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  await assertOwnership(user.id, 'tag', validId);
  await db.delete(tags).where(and(eq(tags.userId, user.id), eq(tags.id, validId)));
  revalidate();
}

/**
 * Replaces the tag set for a transaction. Verifies both the transaction and
 * every tag belong to the current user before any write (per spec).
 */
export async function setTransactionTags(input: SetTransactionTagsInput): Promise<void> {
  const user = await requireActionUser();
  const parsed = SetTransactionTagsInputSchema.parse(input);
  await assertOwnership(user.id, 'transaction', parsed.transactionId);

  if (parsed.tagIds.length > 0) {
    // Verify every tag belongs to user
    const owned = await db
      .select({ id: tags.id })
      .from(tags)
      .where(and(eq(tags.userId, user.id), inArray(tags.id, parsed.tagIds)));
    if (owned.length !== parsed.tagIds.length) {
      // Don't reveal which tag was foreign — same not-found semantics.
      throw new Error('Tag not found');
    }
  }

  await db
    .delete(transactionTags)
    .where(and(eq(transactionTags.userId, user.id), eq(transactionTags.transactionId, parsed.transactionId)));
  if (parsed.tagIds.length > 0) {
    await db.insert(transactionTags).values(
      parsed.tagIds.map((tagId) => ({
        transactionId: parsed.transactionId,
        tagId,
        userId: user.id,
      })),
    );
  }
  revalidate();
}
