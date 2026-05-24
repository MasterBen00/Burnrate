import 'server-only';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { subscriptions } from '@/core/db/schema';
import { SubscriptionSchema, type Subscription } from '@/core/domain/subscription';

export async function listSubscriptions(userId: string): Promise<Subscription[]> {
  const rows = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId))
    .orderBy(asc(subscriptions.canceledAt), asc(subscriptions.nextRenewalAt));
  return rows.map((r) => SubscriptionSchema.parse(r));
}

export async function listActiveSubscriptions(userId: string): Promise<Subscription[]> {
  const rows = await db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), isNull(subscriptions.canceledAt)))
    .orderBy(asc(subscriptions.nextRenewalAt));
  return rows.map((r) => SubscriptionSchema.parse(r));
}

export async function subscriptionById(userId: string, id: string): Promise<Subscription | null> {
  const rows = await db
    .select()
    .from(subscriptions)
    .where(and(eq(subscriptions.userId, userId), eq(subscriptions.id, id)))
    .limit(1);
  if (rows.length === 0) return null;
  return SubscriptionSchema.parse(rows[0]!);
}
