import 'client-only';
import { db } from './db';
import type { Transaction, Account, Category } from '@/core/domain/transaction';
import type { RecurringRule } from '@/core/domain/recurringRule';

const SYNC_USER_KEY = 'burnrate.syncedUserId';
const SYNC_KEY_PREFIX = 'burnrate.syncedAt.';
const SYNC_TTL_MS = 5 * 60 * 1000; // 5 minutes

export type SyncDumps = {
  transactions: () => Promise<Transaction[]>;
  accounts: () => Promise<Account[]>;
  categories: () => Promise<Category[]>;
  recurringRules: () => Promise<RecurringRule[]>;
};

function syncKey(userId: string): string {
  return `${SYNC_KEY_PREFIX}${userId}`;
}

export function getSyncAge(userId: string): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(syncKey(userId));
  if (!raw) return null;
  const ts = Number(raw);
  if (Number.isNaN(ts)) return null;
  return Date.now() - ts;
}

export function invalidateSync(userId?: string): void {
  if (typeof window === 'undefined') return;
  if (userId) localStorage.removeItem(syncKey(userId));
  else {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(SYNC_KEY_PREFIX)) localStorage.removeItem(key);
    }
  }
}

export async function syncAll(userId: string, dumps: SyncDumps): Promise<void> {
  const previousUserId = localStorage.getItem(SYNC_USER_KEY);
  if (previousUserId !== null && previousUserId !== userId) {
    await Promise.all([
      db.transactions.clear(),
      db.accounts.clear(),
      db.categories.clear(),
      db.recurringRules.clear(),
      db.outbox.clear(),
    ]);
  }

  const age = getSyncAge(userId);
  if (age !== null && age < SYNC_TTL_MS) return;

  const [transactions, accounts, categories, recurringRules] = await Promise.all([
    dumps.transactions(),
    dumps.accounts(),
    dumps.categories(),
    dumps.recurringRules(),
  ]);

  await Promise.all([
    db.transactions.bulkPut(transactions),
    db.accounts.bulkPut(accounts),
    db.categories.bulkPut(categories),
    db.recurringRules.bulkPut(recurringRules),
  ]);

  localStorage.setItem(SYNC_USER_KEY, userId);
  localStorage.setItem(syncKey(userId), String(Date.now()));
}
