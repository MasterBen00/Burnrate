import 'client-only';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { Transaction } from '@/core/domain/transaction';

export type TransactionFilters = {
  accountId?: string;
  categoryId?: string;
  kind?: Transaction['kind'];
  from?: string; // ISO date string YYYY-MM-DD
  to?: string;   // ISO date string YYYY-MM-DD
};

export function useTransactions(filters?: TransactionFilters): Transaction[] | undefined {
  const { accountId, categoryId, kind, from, to } = filters ?? {};

  return useLiveQuery(async () => {
    const all = await db.transactions.orderBy('occurredAt').reverse().toArray();
    return all.filter((tx) => {
      if (accountId && tx.accountId !== accountId) return false;
      if (categoryId && tx.categoryId !== categoryId) return false;
      if (kind && tx.kind !== kind) return false;
      if (from && tx.occurredAt < from) return false;
      if (to && tx.occurredAt > to + 'T23:59:59') return false;
      return true;
    });
  }, [accountId, categoryId, kind, from, to]);
}
