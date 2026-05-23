import type { Account } from '@/core/domain/account';
import type { Transaction } from '@/core/domain/transaction';
import { computeBalance } from '@/core/analytics/metrics/balance';

export type GoalStatus = 'on-track' | 'behind' | 'completed';

export type GoalProgress = {
  progressMinor: number;
  targetMinor: number;
  percent: number;
  daysLeft: number;
  perMonthMinor: number;
  status: GoalStatus;
};

/**
 * Pure progress calculation. Reads balances from in-memory data only.
 */
export function goalProgress(input: {
  targetAmount: number;
  targetDate: string;
  accountId: string | null;
  completedAt: string | null;
  accounts: readonly Account[];
  transactions: readonly Transaction[];
  now?: Date;
}): GoalProgress {
  const now = input.now ?? new Date();
  const isCompleted = input.completedAt !== null;

  let progressMinor: number;
  if (input.accountId) {
    const account = input.accounts.find((a) => a.id === input.accountId);
    progressMinor = account ? computeBalance(account, input.transactions) : 0;
  } else {
    progressMinor = input.accounts
      .filter((a) => a.archivedAt === null && a.type !== 'card')
      .reduce((sum, a) => sum + computeBalance(a, input.transactions), 0);
  }

  const percent = input.targetAmount === 0 ? 0 : Math.min(200, Math.max(0, (progressMinor / input.targetAmount) * 100));
  const target = new Date(input.targetDate + 'T00:00:00.000Z');
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const daysLeft = Math.max(0, Math.round((target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000)));

  const remainingMinor = Math.max(0, input.targetAmount - progressMinor);
  const monthsLeft = Math.max(1, daysLeft / 30);
  const perMonthMinor = Math.round(remainingMinor / monthsLeft);

  let status: GoalStatus;
  if (isCompleted || progressMinor >= input.targetAmount) {
    status = 'completed';
  } else if (daysLeft === 0 && progressMinor < input.targetAmount) {
    status = 'behind';
  } else {
    // Behind if progressMinor / targetAmount < elapsed time fraction
    const totalDays = Math.max(1, Math.round((target.getTime() - new Date(input.targetDate).getTime() + daysLeft * 24 * 60 * 60 * 1000) / (24 * 60 * 60 * 1000)));
    const elapsedFraction = totalDays === 0 ? 1 : (totalDays - daysLeft) / totalDays;
    status = percent / 100 >= elapsedFraction ? 'on-track' : 'behind';
  }

  return { progressMinor, targetMinor: input.targetAmount, percent, daysLeft, perMonthMinor, status };
}
