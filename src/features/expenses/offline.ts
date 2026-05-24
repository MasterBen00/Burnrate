import 'client-only';
import { v7 as uuidv7 } from 'uuid';
import { db } from '@/core/dexie/db';
import { nowIso } from '@/core/lib/dates';
import { buildTransactionRow } from './service';
import type { CreateTransactionInput, UpdateTransactionFullInput } from './dto';
import type { Transaction } from '@/core/domain/transaction';

function makeOutboxRow(op: 'create' | 'update' | 'delete', payload: unknown) {
  const now = nowIso();
  return {
    id: uuidv7(),
    op,
    entity: 'transaction' as const,
    payload,
    attempts: 0,
    nextAttemptAt: now,
    createdAt: now,
    lastError: null,
    status: 'pending' as const,
  };
}

export async function enqueueCreate(input: CreateTransactionInput, userId: string): Promise<Transaction> {
  const row: Transaction = { ...buildTransactionRow(input, userId), syncStatus: 'pending' };
  await db.transactions.put(row);
  await db.outbox.add(makeOutboxRow('create', row));
  return row;
}

export async function enqueueUpdate(input: UpdateTransactionFullInput): Promise<void> {
  await db.transactions.update(input.id, {
    kind: input.kind,
    amount: input.amount,
    currency: input.currency,
    accountId: input.accountId,
    toAccountId: input.toAccountId ?? null,
    categoryId: input.categoryId ?? null,
    note: input.note ?? null,
    occurredAt: input.occurredAt,
    timezone: input.timezone,
    sourceRuleId: input.sourceRuleId ?? null,
    updatedAt: nowIso(),
    syncStatus: 'pending',
  });
  const payload = {
    id: input.id,
    kind: input.kind,
    amount: input.amount,
    currency: input.currency,
    accountId: input.accountId,
    toAccountId: input.toAccountId ?? null,
    categoryId: input.categoryId ?? null,
    note: input.note ?? null,
    occurredAt: input.occurredAt,
    timezone: input.timezone,
    sourceRuleId: input.sourceRuleId ?? null,
  };
  await db.outbox.add(makeOutboxRow('update', payload));
}

export async function enqueueDelete(id: string): Promise<void> {
  await db.transactions.delete(id);
  await db.outbox.add(makeOutboxRow('delete', { id }));
}
