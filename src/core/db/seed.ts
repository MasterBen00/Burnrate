import 'server-only';
import { v7 as uuidv7 } from 'uuid';
import { db } from './client';
import { accounts, categories } from './schema';
import { nowIso } from '@/core/lib/dates';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';

/**
 * Minimal seed so F001 (Expenses) is functional before F002/F003 land.
 * Creates a single "Cash" account and a single "Other" category if neither exists.
 *
 * This will be superseded by the full onboarding flow in F002/F003. Until then, the
 * server calls ensureDefaults() before any read so the app is usable from a fresh DB.
 */
export async function ensureDefaults(): Promise<{ accountId: string; categoryId: string }> {
  const now = nowIso();

  const existingAccount = await db.select({ id: accounts.id }).from(accounts).limit(1);
  let accountId = existingAccount[0]?.id;
  if (!accountId) {
    accountId = uuidv7();
    await db.insert(accounts).values({
      id: accountId,
      name: 'Cash',
      type: 'cash',
      currency: DEFAULT_CURRENCY,
      openingBalance: 0,
      includeInBurn: true,
      includeInRunway: true,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  const existingCategory = await db.select({ id: categories.id }).from(categories).limit(1);
  let categoryId = existingCategory[0]?.id;
  if (!categoryId) {
    categoryId = uuidv7();
    await db.insert(categories).values({
      id: categoryId,
      name: 'Other',
      parentId: null,
      nature: 'discretionary',
      icon: null,
      color: null,
      sortOrder: 0,
      archivedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  return { accountId, categoryId };
}

export const DEFAULT_TZ = DEFAULT_TIMEZONE;
