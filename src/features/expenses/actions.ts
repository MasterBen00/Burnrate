'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { CreateTransactionInputSchema, type CreateTransactionInput } from './dto';
import { buildTransactionRow } from './service';
import { nowIso } from '@/core/lib/dates';

export async function createTransaction(input: CreateTransactionInput): Promise<Transaction> {
  const parsed = CreateTransactionInputSchema.parse(input);
  const row = buildTransactionRow(parsed);
  await db.insert(transactions).values(row);
  revalidatePath('/');
  return TransactionSchema.parse(row);
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.delete(transactions).where(eq(transactions.id, id));
  revalidatePath('/');
}

export async function updateTransactionNote(id: string, note: string | null): Promise<void> {
  await db
    .update(transactions)
    .set({ note, updatedAt: nowIso() })
    .where(eq(transactions.id, id));
  revalidatePath('/');
}
