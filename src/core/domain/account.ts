import { z } from 'zod';
import { ACCOUNT_TYPES } from '@/core/config/constants';

export const AccountTypeSchema = z.enum(ACCOUNT_TYPES);

export const AccountSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  name: z.string().min(1).max(80),
  type: AccountTypeSchema,
  currency: z.string().length(3),
  openingBalance: z.number().int(), // minor units; can be negative for credit cards
  includeInBurn: z.boolean(),
  includeInRunway: z.boolean(),
  archivedAt: z.string().datetime({ offset: true }).nullable(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export type Account = z.infer<typeof AccountSchema>;
export const AccountExportSchema = AccountSchema.omit({ userId: true });
