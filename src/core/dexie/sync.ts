import 'client-only';
import { db } from './db';
import type { Transaction, Account, Category } from '@/core/domain/transaction';
import type { RecurringRule } from '@/core/domain/recurringRule';

const SYNC_KEY = 'burnrate.syncedAt';
const SYNC_TTL_MS = 5 * 60 * 1000; // 5 minutes

export type SyncDumps = {
  transactions: () => Promise<Transaction[]>;
  accounts: () => Promise<Account[]>;
  categories: () => Promise<Category[]>;
  recurringRules: () => Promise<RecurringRule[]>;
};

export function getSyncAge(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(SYNC_KEY);
  if (!raw) return null;
  const ts = Number(raw);
  if (Number.isNaN(ts)) return null;
  return Date.now() - ts;
}

export function invalidateSync(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SYNC_KEY);
}

export async function syncAll(dumps: SyncDumps): Promise<void> {
  const age = getSyncAge();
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

  localStorage.setItem(SYNC_KEY, String(Date.now()));
}
