import type { Account } from '@/core/domain/account';
import { LIQUID_ACCOUNT_TYPES } from '@/core/config/constants';
import { computeBalance, type BalanceContributingTx } from './balance';

/**
 * Runway = liquid assets / monthly burn.
 *
 * "Liquid" = accounts whose type is in LIQUID_ACCOUNT_TYPES AND whose includeInRunway = true.
 * Burn is passed in by the caller — same value the dashboard / export displays.
 *
 * Returns `null` when monthly burn is zero or negative (would be Infinity / nonsensical).
 */

type Input = {
  accounts: readonly Account[];
  transactions: readonly BalanceContributingTx[];
  monthlyBurn: number; // minor units
};

const LIQUID_SET = new Set<string>(LIQUID_ACCOUNT_TYPES);

function isLiquidContributor(a: Account): boolean {
  return a.archivedAt === null && a.includeInRunway && LIQUID_SET.has(a.type);
}

export function liquidAssets(input: Pick<Input, 'accounts' | 'transactions'>): number {
  let total = 0;
  for (const a of input.accounts) {
    if (!isLiquidContributor(a)) continue;
    total += computeBalance(a, input.transactions);
  }
  return total;
}

export function runwayMonths(input: Input): number | null {
  if (input.monthlyBurn <= 0) return null;
  const liquid = liquidAssets(input);
  return liquid / input.monthlyBurn;
}
