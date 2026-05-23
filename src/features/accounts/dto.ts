import { z } from 'zod';
import { AccountSchema, AccountTypeSchema, type Account } from '@/core/domain/account';

/**
 * Inputs/outputs for the accounts feature. Zod is the source of truth.
 */

export const CreateAccountInputSchema = z.object({
  name: z.string().min(1).max(80),
  type: AccountTypeSchema,
  currency: z.string().length(3),
  openingBalance: z.number().int(), // minor units; can be negative for credit cards
  includeInBurn: z.boolean().default(true),
  includeInRunway: z.boolean().default(true),
});
export type CreateAccountInput = z.infer<typeof CreateAccountInputSchema>;

export const AccountBasicsInputSchema = z.object({
  name: AccountSchema.shape.name,
  type: AccountTypeSchema,
});
export type AccountBasicsInput = z.infer<typeof AccountBasicsInputSchema>;

export const UpdateAccountInputSchema = z
  .object({
    id: AccountSchema.shape.id,
    name: AccountBasicsInputSchema.shape.name.optional(),
    type: AccountBasicsInputSchema.shape.type.optional(),
    openingBalance: z.number().int().optional(),
    includeInBurn: z.boolean().optional(),
    includeInRunway: z.boolean().optional(),
  })
  .refine((v) => Object.keys(v).length > 1, { message: 'no fields to update' });
export type UpdateAccountInput = z.infer<typeof UpdateAccountInputSchema>;

/**
 * Account with the on-demand derived balance attached. The balance is NOT stored —
 * it's recomputed from transactions per ADR-0001 ("everything reconstructable from transactions").
 */
export const AccountWithBalanceSchema = AccountSchema.extend({
  balance: z.number().int(), // minor units
});
export type AccountWithBalance = z.infer<typeof AccountWithBalanceSchema>;

export { AccountSchema };
export type { Account };
