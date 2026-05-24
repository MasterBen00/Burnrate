import { v7 as uuidv7 } from 'uuid';
import type { CreateTransactionInput, Transaction } from './dto';
import { nowIso } from '@/core/lib/dates';

/**
 * Pure helpers. No I/O. Tested as plain functions.
 */

export function buildTransactionRow(input: CreateTransactionInput, userId: string): Transaction {
  const now = nowIso();
  return {
    id: uuidv7(),
    userId,
    kind: input.kind,
    amount: input.amount,
    currency: input.currency,
    accountId: input.accountId,
    toAccountId: input.toAccountId ?? null,
    categoryId: input.categoryId ?? null,
    paymentMethod: null,
    note: input.note ?? null,
    location: null,
    receiptRef: null,
    occurredAt: input.occurredAt,
    timezone: input.timezone,
    sourceRuleId: input.sourceRuleId ?? null,
    createdAt: now,
    updatedAt: now,
    syncStatus: 'synced',
  };
}
