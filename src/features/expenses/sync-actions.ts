'use server';

import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { requireActionUser } from '@/core/auth/session';
import { eq } from 'drizzle-orm';

export async function dumpTransactions(): Promise<Transaction[]> {
  const user = await requireActionUser();
  const rows = await db.select().from(transactions).where(eq(transactions.userId, user.id));
  return rows.map((r) => TransactionSchema.parse(r));
}
