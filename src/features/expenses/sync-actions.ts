'use server';

import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';

export async function dumpTransactions(): Promise<Transaction[]> {
  const rows = await db.select().from(transactions);
  return rows.map((r) => TransactionSchema.parse(r));
}
