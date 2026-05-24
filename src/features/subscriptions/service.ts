import { v7 as uuidv7 } from 'uuid';
import type { CreateSubscriptionInput } from './dto';
import type { Subscription } from '@/core/domain/subscription';
import { nowIso } from '@/core/lib/dates';

/**
 * Pure helpers. No I/O.
 */
export function buildSubscriptionRow(input: CreateSubscriptionInput, userId: string): Subscription {
  const now = nowIso();
  return {
    id: uuidv7(),
    userId,
    service: input.service,
    amount: input.amount,
    currency: input.currency,
    cadence: input.cadence,
    accountId: input.accountId,
    categoryId: input.categoryId ?? null,
    nextRenewalAt: input.nextRenewalAt,
    canceledAt: null,
    createdAt: now,
    updatedAt: now,
  };
}
