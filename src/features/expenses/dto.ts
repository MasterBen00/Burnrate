import { z } from 'zod';
import { TransactionSchema, TransactionKindSchema } from '@/core/domain/transaction';

/**
 * Inputs/outputs for the expenses feature. Source of truth for forms, server actions,
 * server queries, and client display. Derived types use z.infer — never hand-written.
 */

// MVP supports expense | income | transfer only. Schema declares the wider set; the form restricts.
export const MvpTransactionKindSchema = z.enum(['expense', 'income', 'transfer']);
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

export const TransactionFiltersSchema = z.object({
  kinds: z.array(TransactionKindSchema).optional(),
  accountIds: z.array(z.string()).optional(),
  categoryIds: z.array(z.string()).optional(),
});
export type TransactionFilters = z.infer<typeof TransactionFiltersSchema>;

export const DateRangeSchema = z.object({
  start: z.string().datetime({ offset: true }),
  end: z.string().datetime({ offset: true }),
});
export type DateRange = z.infer<typeof DateRangeSchema>;

// Re-export for convenience.
export { TransactionSchema };
export type { Transaction } from '@/core/domain/transaction';
