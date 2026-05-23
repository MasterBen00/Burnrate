'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/core/db/client';
import { subscriptions } from '@/core/db/schema';
import { SubscriptionSchema, type Subscription } from '@/core/domain/subscription';
import {
  CreateSubscriptionInputSchema,
  UpdateSubscriptionInputSchema,
  type CreateSubscriptionInput,
  type UpdateSubscriptionInput,
} from './dto';
import { buildSubscriptionRow } from './service';
import { nowIso } from '@/core/lib/dates';
import { requireActionUser } from '@/core/auth/session';
import { assertOwnership } from '@/core/auth/ownership';

function revalidate(): void {
  revalidatePath('/subscriptions');
}

export async function createSubscription(
  input: CreateSubscriptionInput,
): Promise<Subscription> {
  const user = await requireActionUser();
  const parsed = CreateSubscriptionInputSchema.parse(input);
  await assertOwnership(user.id, 'account', parsed.accountId);
  if (parsed.categoryId) await assertOwnership(user.id, 'category', parsed.categoryId);
  const row = buildSubscriptionRow(parsed, user.id);
  await db.insert(subscriptions).values(row);
  revalidate();
  return SubscriptionSchema.parse(row);
}

export async function updateSubscription(input: UpdateSubscriptionInput): Promise<void> {
  const user = await requireActionUser();
  const parsed = UpdateSubscriptionInputSchema.parse(input);
  const { id, ...rest } = parsed;
  await assertOwnership(user.id, 'subscription', id);
  if (rest.accountId) await assertOwnership(user.id, 'account', rest.accountId);
  if (rest.categoryId) await assertOwnership(user.id, 'category', rest.categoryId);
  await db
    .update(subscriptions)
    .set({ ...rest, updatedAt: nowIso() })
    .where(and(eq(subscriptions.userId, user.id), eq(subscriptions.id, id)));
  revalidate();
}

export async function cancelSubscription(id: string): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  await assertOwnership(user.id, 'subscription', validId);
  const now = nowIso();
  await db
    .update(subscriptions)
    .set({ canceledAt: now, updatedAt: now })
    .where(and(eq(subscriptions.userId, user.id), eq(subscriptions.id, validId)));
  revalidate();
}

export async function restoreSubscription(id: string): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  await assertOwnership(user.id, 'subscription', validId);
  const now = nowIso();
  await db
    .update(subscriptions)
    .set({ canceledAt: null, updatedAt: now })
    .where(and(eq(subscriptions.userId, user.id), eq(subscriptions.id, validId)));
  revalidate();
}

export async function deleteSubscription(id: string): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  await assertOwnership(user.id, 'subscription', validId);
  await db
    .delete(subscriptions)
    .where(and(eq(subscriptions.userId, user.id), eq(subscriptions.id, validId)));
  revalidate();
}
