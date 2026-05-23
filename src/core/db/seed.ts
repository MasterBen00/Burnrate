import 'server-only';
import { eq, isNull } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { db } from './client';
import {
  accounts,
  balanceSnapshots,
  categories,
  debts,
  installments,
  recurringRules,
  subscriptions,
  tags,
  transactionTags,
  transactions,
  users,
} from './schema';
import { nowIso } from '@/core/lib/dates';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';
import { getAuthEnv } from '@/core/auth/env';

/**
 * First-run seed. Idempotent at the entity level:
 *   - If there are zero accounts → seed the default account set.
 *   - If there are zero categories → seed the default category tree.
 * Existing users keep whatever they have.
 */

// ---------- accounts ----------

type DefaultAccount = { name: string; type: 'cash' | 'bkash' | 'nagad' | 'bank' };

const DEFAULT_ACCOUNTS: DefaultAccount[] = [
  { name: 'Cash', type: 'cash' },
  { name: 'bKash', type: 'bkash' },
  { name: 'Nagad', type: 'nagad' },
  { name: 'Primary Bank', type: 'bank' },
];

// ---------- categories (tree) ----------

type Nature = 'mandatory' | 'discretionary' | 'income' | 'transfer';
type SeedCategory = { name: string; nature: Nature; children?: { name: string; nature: Nature }[] };

const DEFAULT_CATEGORY_TREE: SeedCategory[] = [
  { name: 'Food', nature: 'discretionary', children: [
    { name: 'Groceries', nature: 'mandatory' },
    { name: 'Dining Out', nature: 'discretionary' },
    { name: 'Coffee', nature: 'discretionary' },
  ] },
  { name: 'Transport', nature: 'mandatory', children: [
    { name: 'Fuel', nature: 'mandatory' },
    { name: 'Ride-hailing', nature: 'discretionary' },
    { name: 'Public transport', nature: 'mandatory' },
  ] },
  { name: 'Rent', nature: 'mandatory' },
  { name: 'Utilities', nature: 'mandatory', children: [
    { name: 'Electricity', nature: 'mandatory' },
    { name: 'Internet', nature: 'mandatory' },
    { name: 'Mobile', nature: 'mandatory' },
  ] },
  { name: 'Education', nature: 'mandatory', children: [
    { name: 'Tuition', nature: 'mandatory' },
    { name: 'Books', nature: 'mandatory' },
    { name: 'Courses', nature: 'discretionary' },
  ] },
  { name: 'Health', nature: 'mandatory', children: [
    { name: 'Medicine', nature: 'mandatory' },
    { name: 'Doctor', nature: 'mandatory' },
    { name: 'Insurance', nature: 'mandatory' },
  ] },
  { name: 'Family', nature: 'mandatory' },
  { name: 'Savings', nature: 'transfer' },
  { name: 'Entertainment', nature: 'discretionary', children: [
    { name: 'Streaming', nature: 'discretionary' },
    { name: 'Games', nature: 'discretionary' },
    { name: 'Going out', nature: 'discretionary' },
  ] },
  { name: 'Subscriptions', nature: 'discretionary' },
  { name: 'Debt Payment', nature: 'mandatory' },
  { name: 'Shopping', nature: 'discretionary', children: [
    { name: 'Clothes', nature: 'discretionary' },
    { name: 'Electronics', nature: 'discretionary' },
    { name: 'Misc', nature: 'discretionary' },
  ] },
  { name: 'Income', nature: 'income', children: [
    { name: 'Salary', nature: 'income' },
    { name: 'Freelance', nature: 'income' },
    { name: 'Gift', nature: 'income' },
  ] },
  { name: 'Other', nature: 'discretionary' },
];

export async function ensureDefaults(userId: string): Promise<{ firstAccountId: string; firstCategoryId: string }> {
  const now = nowIso();

  // Accounts
  const existingAccounts = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.userId, userId)).limit(1);
  if (existingAccounts.length === 0) {
    const rows = DEFAULT_ACCOUNTS.map((a) => ({
      id: uuidv7(),
      userId,
      name: a.name,
      type: a.type,
      currency: DEFAULT_CURRENCY,
      openingBalance: 0,
      includeInBurn: true,
      includeInRunway: true,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    }));
    await db.insert(accounts).values(rows);
  }

  // Categories — seed the full tree only if zero categories exist.
  const existingCategory = await db.select({ id: categories.id }).from(categories).where(eq(categories.userId, userId)).limit(1);
  if (existingCategory.length === 0) {
    let sort = 0;
    for (const root of DEFAULT_CATEGORY_TREE) {
      const rootId = uuidv7();
      await db.insert(categories).values({
        id: rootId,
        userId,
        name: root.name,
        parentId: null,
        nature: root.nature,
        icon: null,
        color: null,
        sortOrder: sort++,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      });
      if (root.children) {
        let childSort = 0;
        for (const child of root.children) {
          await db.insert(categories).values({
            id: uuidv7(),
            userId,
            name: child.name,
            parentId: rootId,
            nature: child.nature,
            icon: null,
            color: null,
            sortOrder: childSort++,
            archivedAt: null,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    }
  }

  // Return the first of each so callers (e.g. the Quick-add page) have something to default to.
  const firstAccount = await db.select({ id: accounts.id }).from(accounts).where(eq(accounts.userId, userId)).limit(1);
  const firstCategory = await db.select({ id: categories.id }).from(categories).where(eq(categories.userId, userId)).limit(1);
  return {
    firstAccountId: firstAccount[0]?.id ?? '',
    firstCategoryId: firstCategory[0]?.id ?? '',
  };
}

export const DEFAULT_TZ = DEFAULT_TIMEZONE;

const MAINTAINER_EMAIL = 'bensonhedge00@gmail.com';
const MAINTAINER_NAME = 'Baniamin Shams';

export async function ensureFounderUser(): Promise<{ founderUserId: string }> {
  const { MAINTAINER_USER_ID } = getAuthEnv();
  const now = new Date();

  await db
    .insert(users)
    .values({
      id: MAINTAINER_USER_ID,
      email: MAINTAINER_EMAIL,
      emailVerified: true,
      name: MAINTAINER_NAME,
      image: null,
      role: 'admin',
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();

  await db
    .update(users)
    .set({
      email: MAINTAINER_EMAIL,
      emailVerified: true,
      name: MAINTAINER_NAME,
      role: 'admin',
      updatedAt: now,
    })
    .where(eq(users.id, MAINTAINER_USER_ID));

  await backfillFounderData(MAINTAINER_USER_ID);

  return { founderUserId: MAINTAINER_USER_ID };
}

async function backfillFounderData(founderUserId: string): Promise<void> {
  await Promise.all([
    db.update(accounts).set({ userId: founderUserId }).where(isNull(accounts.userId)),
    db.update(categories).set({ userId: founderUserId }).where(isNull(categories.userId)),
    db.update(transactions).set({ userId: founderUserId }).where(isNull(transactions.userId)),
    db.update(recurringRules).set({ userId: founderUserId }).where(isNull(recurringRules.userId)),
    db.update(tags).set({ userId: founderUserId }).where(isNull(tags.userId)),
    db.update(balanceSnapshots).set({ userId: founderUserId }).where(isNull(balanceSnapshots.userId)),
    db.update(debts).set({ userId: founderUserId }).where(isNull(debts.userId)),
    db.update(installments).set({ userId: founderUserId }).where(isNull(installments.userId)),
    db.update(subscriptions).set({ userId: founderUserId }).where(isNull(subscriptions.userId)),
  ]);

  await db
    .update(transactionTags)
    .set({ userId: founderUserId })
    .where(isNull(transactionTags.userId));
}
