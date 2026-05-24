'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/core/db/client';
import { balanceSnapshots, transactions } from '@/core/db/schema';
import { requireActionUser } from '@/core/auth/session';

const WipeRangeSchema = z.discriminatedUnion('preset', [
  z.object({ preset: z.literal('last-7-days') }),
  z.object({ preset: z.literal('last-30-days') }),
  z.object({ preset: z.literal('this-year') }),
  z.object({ preset: z.literal('all') }),
  z.object({
    preset: z.literal('custom'),
    from: z.string().min(1),
    to: z.string().min(1),
  }),
]);

export type WipeRange = z.infer<typeof WipeRangeSchema>;

function resolveRange(range: WipeRange): { fromIso: string; toIso: string } | null {
  if (range.preset === 'all') return null;
  const now = new Date();
  const toIso = now.toISOString();
  if (range.preset === 'last-7-days') {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return { fromIso: d.toISOString(), toIso };
  }
  if (range.preset === 'last-30-days') {
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    return { fromIso: d.toISOString(), toIso };
  }
  if (range.preset === 'this-year') {
    const d = new Date(now.getFullYear(), 0, 1);
    return { fromIso: d.toISOString(), toIso };
  }
  return {
    fromIso: new Date(range.from + 'T00:00:00.000Z').toISOString(),
    toIso: new Date(range.to + 'T23:59:59.999Z').toISOString(),
  };
}

export async function countTransactionsInRange(input: WipeRange): Promise<number> {
  const user = await requireActionUser();
  const parsed = WipeRangeSchema.parse(input);
  const r = resolveRange(parsed);
  const where = r
    ? and(
        eq(transactions.userId, user.id),
        gte(transactions.occurredAt, r.fromIso),
        lte(transactions.occurredAt, r.toIso),
      )
    : eq(transactions.userId, user.id);
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(transactions).where(where);
  return Number(row?.count ?? 0);
}

export async function wipeTransactionsInRange(input: WipeRange): Promise<{ deleted: number }> {
  const user = await requireActionUser();
  const parsed = WipeRangeSchema.parse(input);
  const r = resolveRange(parsed);
  const where = r
    ? and(
        eq(transactions.userId, user.id),
        gte(transactions.occurredAt, r.fromIso),
        lte(transactions.occurredAt, r.toIso),
      )
    : eq(transactions.userId, user.id);

  const deletedRows = await db.delete(transactions).where(where).returning({ id: transactions.id });
  await db.delete(balanceSnapshots).where(eq(balanceSnapshots.userId, user.id));

  revalidatePath('/');
  revalidatePath('/transactions');
  revalidatePath('/dashboard');
  revalidatePath('/account');

  return { deleted: deletedRows.length };
}
