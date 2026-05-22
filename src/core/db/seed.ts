import 'server-only';
import { v7 as uuidv7 } from 'uuid';
import { db } from './client';
import { accounts, categories } from './schema';
import { nowIso } from '@/core/lib/dates';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';

/**
 * First-run seed.
 *
 * Idempotent: only seeds when there are NO accounts (or NO categories) yet.
 * Existing users keep whatever they have. Fresh installs get the default set.
 *
 * F002 expanded the account set to {Cash, bKash, Nagad, Primary Bank}.
 * F003 will replace the single "Other" category with the full default tree.
 */
type DefaultAccount = { name: string; type: 'cash' | 'bkash' | 'nagad' | 'bank' };

const DEFAULT_ACCOUNTS: DefaultAccount[] = [
  { name: 'Cash', type: 'cash' },
  { name: 'bKash', type: 'bkash' },
  { name: 'Nagad', type: 'nagad' },
  { name: 'Primary Bank', type: 'bank' },
];

export async function ensureDefaults(): Promise<{ firstAccountId: string; firstCategoryId: string }> {
  const now = nowIso();

  const existingAccounts = await db.select({ id: accounts.id }).from(accounts).limit(1);
  if (existingAccounts.length === 0) {
    const rows = DEFAULT_ACCOUNTS.map((a) => ({
      id: uuidv7(),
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

  const existingCategory = await db.select({ id: categories.id }).from(categories).limit(1);
  if (existingCategory.length === 0) {
    await db.insert(categories).values({
      id: uuidv7(),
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

  // Return the first of each so callers (e.g. the Quick-add page) have something to default to.
  const firstAccount = await db.select({ id: accounts.id }).from(accounts).limit(1);
  const firstCategory = await db.select({ id: categories.id }).from(categories).limit(1);
  return {
    firstAccountId: firstAccount[0]?.id ?? '',
    firstCategoryId: firstCategory[0]?.id ?? '',
  };
}

export const DEFAULT_TZ = DEFAULT_TIMEZONE;
