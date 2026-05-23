'use client';

import { useEffect } from 'react';
import { syncAll } from '@/core/dexie/sync';
import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { RecurringRule } from '@/core/domain/recurringRule';

type Props = {
  dumpTransactions: () => Promise<Transaction[]>;
  dumpAccounts: () => Promise<Account[]>;
  dumpCategories: () => Promise<Category[]>;
  dumpRecurringRules: () => Promise<RecurringRule[]>;
};

export function SyncProvider({
  dumpTransactions,
  dumpAccounts,
  dumpCategories,
  dumpRecurringRules,
}: Props) {
  useEffect(() => {
    syncAll({
      transactions: dumpTransactions,
      accounts: dumpAccounts,
      categories: dumpCategories,
      recurringRules: dumpRecurringRules,
    }).catch(console.error);
  }, [dumpTransactions, dumpAccounts, dumpCategories, dumpRecurringRules]);

  return null;
}
