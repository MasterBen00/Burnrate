import { v7 as uuidv7 } from 'uuid';
import type { Account } from '@/core/domain/account';
import type { CreateAccountInput } from './dto';
import { nowIso } from '@/core/lib/dates';

/**
 * Pure helpers for the accounts feature.
 *
 * Balance computation is shared infrastructure in `core/analytics/metrics/balance`
 * (promoted on its second use case — accounts list + dashboard runway).
 */

export function buildAccountRow(input: CreateAccountInput, userId: string): Account {
  const now = nowIso();
  return {
    id: uuidv7(),
    userId,
    name: input.name,
    type: input.type,
    currency: input.currency,
    openingBalance: input.openingBalance,
    includeInBurn: input.includeInBurn,
    includeInRunway: input.includeInRunway,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export { computeBalance, computeBalances, type BalanceContributingTx } from '@/core/analytics/metrics/balance';
