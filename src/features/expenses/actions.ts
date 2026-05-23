'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import {
  CreateTransactionInputSchema,
  type CreateTransactionInput,
  UpdateTransactionFullInputSchema,
  type UpdateTransactionFullInput,
} from './dto';
import { buildTransactionRow } from './service';
import { nowIso } from '@/core/lib/dates';

function revalidateAll() {
  revalidatePath('/');
  revalidatePath('/transactions');
  revalidatePath('/dashboard');
}

export async function createTransaction(input: CreateTransactionInput): Promise<Transaction> {
  const parsed = CreateTransactionInputSchema.parse(input);
  const row = buildTransactionRow(parsed);
  await db.insert(transactions).values(row);
  revalidateAll();
  return TransactionSchema.parse(row);
}

export async function updateTransaction(input: UpdateTransactionFullInput): Promise<Transaction> {
  const parsed = UpdateTransactionFullInputSchema.parse(input);
  await db
    .update(transactions)
    .set({
      kind: parsed.kind,
      amount: parsed.amount,
      currency: parsed.currency,
      accountId: parsed.accountId,
      toAccountId: parsed.toAccountId ?? null,
      categoryId: parsed.categoryId ?? null,
      note: parsed.note ?? null,
      occurredAt: parsed.occurredAt,
      timezone: parsed.timezone,
      sourceRuleId: parsed.sourceRuleId ?? null,
      updatedAt: nowIso(),
    })
    .where(eq(transactions.id, parsed.id));
  const [row] = await db.select().from(transactions).where(eq(transactions.id, parsed.id)).limit(1);
  if (!row) throw new Error(`Transaction ${parsed.id} not found after update`);
  revalidateAll();
  return TransactionSchema.parse(row);
}

export async function deleteTransaction(id: string): Promise<void> {
  const validId = z.string().min(1).parse(id);
  await db.delete(transactions).where(eq(transactions.id, validId));
  revalidateAll();
}

export async function updateTransactionNote(id: string, note: string | null): Promise<void> {
  const validId = z.string().min(1).parse(id);
  const validNote = note !== null ? z.string().max(500).parse(note) : null;
  await db
    .update(transactions)
    .set({ note: validNote, updatedAt: nowIso() })
    .where(eq(transactions.id, validId));
  revalidateAll();
}

/**
 * Replays a client-generated create from the outbox.
 * Inserts the full pre-built row with syncStatus='synced'.
 * Uses onConflictDoNothing for idempotent replay (safe to retry).
 */
export async function applyOutboxCreate(row: Transaction): Promise<void> {
  const parsed = TransactionSchema.parse({ ...row, syncStatus: 'synced' });
  await db.insert(transactions).values(parsed).onConflictDoNothing();
  revalidateAll();
}
