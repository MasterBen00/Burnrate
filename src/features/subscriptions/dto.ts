import { z } from 'zod';
import { SubscriptionSchema, SubscriptionCadenceSchema } from '@/core/domain/subscription';

const Basics = z.object({
  service: SubscriptionSchema.shape.service,
  amount: SubscriptionSchema.shape.amount,
  currency: SubscriptionSchema.shape.currency,
  cadence: SubscriptionCadenceSchema,
  accountId: SubscriptionSchema.shape.accountId,
  categoryId: SubscriptionSchema.shape.categoryId,
  nextRenewalAt: SubscriptionSchema.shape.nextRenewalAt,
});

export const CreateSubscriptionInputSchema = Basics;
export type CreateSubscriptionInput = z.infer<typeof CreateSubscriptionInputSchema>;

export const UpdateSubscriptionInputSchema = Basics.partial().extend({
  id: SubscriptionSchema.shape.id,
});
export type UpdateSubscriptionInput = z.infer<typeof UpdateSubscriptionInputSchema>;
