import { z } from 'zod';

export const SubscriptionCadenceSchema = z.enum(['monthly', 'yearly']);
export type SubscriptionCadence = z.infer<typeof SubscriptionCadenceSchema>;

/**
 * Canonical Subscription. Source of truth for:
 *   - Drizzle row validation
 *   - Server action inputs/outputs
 *   - Client form types
 *
 * Field shape mirrors the `subscriptions` Drizzle table in core/db/schema.ts.
 */
export const SubscriptionSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  service: z.string().min(1).max(80),
  amount: z.number().int().positive(),
  currency: z.string().length(3),
  cadence: SubscriptionCadenceSchema,
  accountId: z.string().min(1),
  categoryId: z.string().min(1).nullable(),
  nextRenewalAt: z.string().min(1),
  canceledAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type Subscription = z.infer<typeof SubscriptionSchema>;
export const SubscriptionExportSchema = SubscriptionSchema.omit({ userId: true });
