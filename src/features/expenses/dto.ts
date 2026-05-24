import { z } from 'zod';
import { TransactionSchema, TransactionKindSchema } from '@/core/domain/transaction';

/**
 * Inputs/outputs for the expenses feature. Source of truth for forms, server actions,
 * server queries, and client display. Derived types use z.infer — never hand-written.
 */

// The form shows expense | income | transfer, but a linked expense rule stores recurring_instance.
export const MvpTransactionKindSchema = z.enum(['expense', 'income', 'transfer', 'recurring_instance']);
export type MvpTransactionKind = z.infer<typeof MvpTransactionKindSchema>;

export const CreateTransactionInputSchema = z
  .object({
    kind: MvpTransactionKindSchema,
    amount: z.number().int().positive(), // minor units
    currency: z.string().length(3),
    accountId: z.string().min(1),
    toAccountId: z.string().min(1).nullable().optional(),
    categoryId: z.string().min(1).nullable().optional(),
    note: z.string().max(500).nullable().optional(),
    occurredAt: z.string().datetime({ offset: true }),
    timezone: z.string().min(1),
    sourceRuleId: z.string().min(1).nullable().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.kind === 'transfer') {
      if (!val.toAccountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Transfer requires a destination account.' });
      } else if (val.toAccountId === val.accountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Transfer source and destination must differ.' });
      }
    }
  });

export type CreateTransactionInput = z.infer<typeof CreateTransactionInputSchema>;

export const UpdateTransactionInputSchema = CreateTransactionInputSchema._def.schema.partial().extend({
  id: z.string().min(1),
});
export type UpdateTransactionInput = z.infer<typeof UpdateTransactionInputSchema>;

export const UpdateTransactionFullInputSchema = CreateTransactionInputSchema._def.schema
  .extend({ id: z.string().min(1) })
  .superRefine((val, ctx) => {
    if (val.kind === 'transfer') {
      if (!val.toAccountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Transfer requires a destination account.' });
      } else if (val.toAccountId === val.accountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Transfer source and destination must differ.' });
      }
    }
  });
export type UpdateTransactionFullInput = z.infer<typeof UpdateTransactionFullInputSchema>;

export const TransactionFiltersSchema = z.object({
  kinds: z.array(TransactionKindSchema).optional(),
  accountIds: z.array(z.string()).optional(),
  categoryIds: z.array(z.string()).optional(),
});
export type TransactionFilters = z.infer<typeof TransactionFiltersSchema>;

// Re-export for convenience.
export { TransactionSchema };
export type { Transaction } from '@/core/domain/transaction';
export { DateRangeSchema, type DateRange } from '@/core/lib/dates';

export const HistoryFiltersSchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  kind: z.enum(['expense', 'income', 'transfer', '']).optional(),
  q: z.string().optional(),
  tagIds: z.array(z.string()).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type HistoryFilters = z.infer<typeof HistoryFiltersSchema>;
