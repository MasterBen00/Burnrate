import { z } from 'zod';
import { TRANSACTION_KINDS } from '@/core/config/constants';

export const TransactionKindSchema = z.enum(TRANSACTION_KINDS);
export const SyncStatusSchema = z.enum(['local', 'pending', 'synced', 'error']);

/**
 * The canonical Transaction. Source of truth for:
 *   - Drizzle row validation
 *   - Server action inputs/outputs
 *   - Client form types
 *   - AI export JSON entries
 */
export const TransactionSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  kind: TransactionKindSchema,
  amount: z.number().int().positive(), // minor units
  currency: z.string().length(3),
  accountId: z.string().min(1),
  toAccountId: z.string().min(1).nullable(),
  categoryId: z.string().min(1).nullable(),
  paymentMethod: z.string().nullable(),
  note: z.string().nullable(),
  location: z.string().nullable(),
  receiptRef: z.string().nullable(),
  occurredAt: z.string().datetime({ offset: true }),
  timezone: z.string().min(1),
  sourceRuleId: z.string().min(1).nullable(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
  syncStatus: SyncStatusSchema,
});

export type Transaction = z.infer<typeof TransactionSchema>;
export const TransactionExportSchema = TransactionSchema.omit({ userId: true });

// Account schema lives here too — kept lean and re-exported alongside Transaction
// so the Dexie client can import a single module for both.
export { AccountSchema, type Account } from './account';
export { CategorySchema, type Category } from './category';
export { RecurringRuleSchema, CadenceSchema, type RecurringRule, type Cadence } from './recurringRule';
