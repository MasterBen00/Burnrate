'use client';

import { useEffect } from 'react';
import { syncAll } from '@/core/dexie/sync';
import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { RecurringRule } from '@/core/domain/recurringRule';

type Props = {
  userId: string | null;
  dumpTransactions: () => Promise<Transaction[]>;
  dumpAccounts: () => Promise<Account[]>;
  dumpCategories: () => Promise<Category[]>;
  dumpRecurringRules: () => Promise<RecurringRule[]>;
};

export function SyncProvider({
  userId,
  dumpTransactions,
  dumpAccounts,
  dumpCategories,
  dumpRecurringRules,
}: Props) {
  useEffect(() => {
    if (!userId) return;
    syncAll(userId, {
      transactions: dumpTransactions,
      accounts: dumpAccounts,
      categories: dumpCategories,
      recurringRules: dumpRecurringRules,
    }).catch(console.error);
  }, [userId, dumpTransactions, dumpAccounts, dumpCategories, dumpRecurringRules]);

  return null;
}
