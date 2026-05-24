'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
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
import { requireActionUser } from '@/core/auth/session';
import { assertOwnership } from '@/core/auth/ownership';

function revalidateAll() {
  revalidatePath('/');
  revalidatePath('/transactions');
  revalidatePath('/dashboard');
}

export async function createTransaction(input: CreateTransactionInput): Promise<Transaction> {
  const user = await requireActionUser();
  const parsed = CreateTransactionInputSchema.parse(input);
  await assertOwnership(user.id, 'account', parsed.accountId);
  if (parsed.toAccountId) await assertOwnership(user.id, 'account', parsed.toAccountId);
  if (parsed.categoryId) await assertOwnership(user.id, 'category', parsed.categoryId);
  const row = buildTransactionRow(parsed, user.id);
  await db.insert(transactions).values(row);
  revalidateAll();
  return TransactionSchema.parse(row);
}

export async function updateTransaction(input: UpdateTransactionFullInput): Promise<Transaction> {
  const user = await requireActionUser();
  const parsed = UpdateTransactionFullInputSchema.parse(input);
  await assertOwnership(user.id, 'transaction', parsed.id);
  await assertOwnership(user.id, 'account', parsed.accountId);
  if (parsed.toAccountId) await assertOwnership(user.id, 'account', parsed.toAccountId);
  if (parsed.categoryId) await assertOwnership(user.id, 'category', parsed.categoryId);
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
    .where(and(eq(transactions.userId, user.id), eq(transactions.id, parsed.id)));
  const [row] = await db.select().from(transactions).where(and(eq(transactions.userId, user.id), eq(transactions.id, parsed.id))).limit(1);
  if (!row) throw new Error(`Transaction ${parsed.id} not found after update`);
  revalidateAll();
  return TransactionSchema.parse(row);
}

export async function deleteTransaction(id: string): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  await assertOwnership(user.id, 'transaction', validId);
  await db.delete(transactions).where(and(eq(transactions.userId, user.id), eq(transactions.id, validId)));
  revalidateAll();
}

export async function updateTransactionNote(id: string, note: string | null): Promise<void> {
  const user = await requireActionUser();
  const validId = z.string().min(1).parse(id);
  const validNote = note !== null ? z.string().max(500).parse(note) : null;
  await assertOwnership(user.id, 'transaction', validId);
  await db
    .update(transactions)
    .set({ note: validNote, updatedAt: nowIso() })
    .where(and(eq(transactions.userId, user.id), eq(transactions.id, validId)));
  revalidateAll();
}

/**
 * Replays a client-generated create from the outbox.
 * Inserts the full pre-built row with syncStatus='synced'.
 * Uses onConflictDoNothing for idempotent replay (safe to retry).
 */
export async function applyOutboxCreate(row: Transaction): Promise<void> {
  const user = await requireActionUser();
  const parsed = TransactionSchema.parse({ ...row, userId: user.id, syncStatus: 'synced' });
  await assertOwnership(user.id, 'account', parsed.accountId);
  if (parsed.toAccountId) await assertOwnership(user.id, 'account', parsed.toAccountId);
  if (parsed.categoryId) await assertOwnership(user.id, 'category', parsed.categoryId);
  await db.insert(transactions).values(parsed).onConflictDoNothing();
  revalidateAll();
}
