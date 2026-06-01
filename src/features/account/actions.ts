'use server';

import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/core/db/client';
import {
  accounts,
  balanceSnapshots,
  categories,
  debts,
  installments,
  recurringRules,
  sessions,
  subscriptions,
  tags,
  transactionTags,
  transactions,
  users,
} from '@/core/db/schema';
import { requireActionUser } from '@/core/auth/session';

const UpdateProfileInputSchema = z.object({
  name: z.string().trim().min(1).max(80).nullable(),
  image: z
    .string()
    .max(700_000) // ~512 KB of base64 — generous for a 256x256 JPEG avatar (~15-25 KB)
    .nullable()
    .refine(
      (v) => v === null || v === '' || /^https?:\/\//.test(v) || v.startsWith('data:image/'),
      'Image must be an https:// URL or a data:image/... URI',
    ),
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileInputSchema>;

export async function setWeeklyDigest(enabled: boolean): Promise<void> {
  const user = await requireActionUser();
  const value = z.boolean().parse(enabled);
  await db
    .update(users)
    .set({ weeklyDigestEnabled: value, updatedAt: new Date() })
    .where(eq(users.id, user.id));
  revalidatePath('/account');
}

export async function updateMyProfile(input: UpdateProfileInput): Promise<void> {
  const user = await requireActionUser();
  const parsed = UpdateProfileInputSchema.parse(input);
  await db
    .update(users)
    .set({
      name: parsed.name,
      image: parsed.image === '' ? null : parsed.image,
      updatedAt: new Date(),
    })
    .where(eq(users.id, user.id));
  revalidatePath('/account');
  revalidatePath('/', 'layout');
}

function stripUserId<T>(rows: T[]): Omit<T, 'userId'>[] {
  return rows.map((row) => {
    const { userId: _userId, ...rest } = row as T & { userId?: string };
    return rest;
  });
}

export async function downloadMyData(): Promise<Record<string, unknown>> {
  const user = await requireActionUser();
  const [
    accountRows,
    categoryRows,
    transactionRows,
    recurringRuleRows,
    tagRows,
    transactionTagRows,
    balanceSnapshotRows,
    debtRows,
    installmentRows,
    subscriptionRows,
  ] = await Promise.all([
    db.select().from(accounts).where(eq(accounts.userId, user.id)),
    db.select().from(categories).where(eq(categories.userId, user.id)),
    db.select().from(transactions).where(eq(transactions.userId, user.id)),
    db.select().from(recurringRules).where(eq(recurringRules.userId, user.id)),
    db.select().from(tags).where(eq(tags.userId, user.id)),
    db.select().from(transactionTags).where(eq(transactionTags.userId, user.id)),
    db.select().from(balanceSnapshots).where(eq(balanceSnapshots.userId, user.id)),
    db.select().from(debts).where(eq(debts.userId, user.id)),
    db.select().from(installments).where(eq(installments.userId, user.id)),
    db.select().from(subscriptions).where(eq(subscriptions.userId, user.id)),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    account: { email: user.email },
    accounts: stripUserId(accountRows),
    categories: stripUserId(categoryRows),
    transactions: stripUserId(transactionRows),
    recurringRules: stripUserId(recurringRuleRows),
    tags: stripUserId(tagRows),
    transactionTags: stripUserId(transactionTagRows),
    balanceSnapshots: stripUserId(balanceSnapshotRows),
    debts: stripUserId(debtRows),
    installments: stripUserId(installmentRows),
    subscriptions: stripUserId(subscriptionRows),
  };
}

export async function signOutEverywhere(): Promise<void> {
  const user = await requireActionUser();
  await db.delete(sessions).where(eq(sessions.userId, user.id));
  redirect('/login');
}

export async function deleteMyAccount(): Promise<void> {
  const user = await requireActionUser();
  await db.delete(users).where(eq(users.id, user.id));
  redirect('/login');
}
