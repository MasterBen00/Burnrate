import type { Account } from '@/core/domain/account';

/**
 * The columns needed to compute a balance. Kept narrow so callers can fetch only what's needed.
 */
export type BalanceContributingTx = {
  accountId: string;
  toAccountId: string | null;
  kind: 'expense' | 'income' | 'transfer' | 'recurring_instance' | 'installment_payment' | 'debt_payment';
  amount: number;
};

/**
 * Derive a single account's current balance from its opening balance and the transactions
 * that touch it.
 *
 * Conventions:
 *   - income on this account → +amount
 *   - expense / transfer-out / debt / installment / recurring_instance → -amount
 *   - transfer with toAccountId == this → +amount
 *
 * Determinism: stable result for any input order. No floats, no clock.
 */
export function computeBalance(account: Account, txs: readonly BalanceContributingTx[]): number {
  let bal = account.openingBalance;
  for (const t of txs) {
    if (t.accountId === account.id) {
      switch (t.kind) {
        case 'income':
          bal += t.amount;
          break;
        case 'expense':
        case 'transfer':
        case 'recurring_instance':
        case 'installment_payment':
        case 'debt_payment':
          bal -= t.amount;
          break;
      }
    }
    if (t.toAccountId === account.id && t.kind === 'transfer') {
      bal += t.amount;
    }
  }
  return bal;
}

/**
 * Run computeBalance for many accounts using a single transaction set.
 * Preserves input order.
 */
export function computeBalances(
  accounts: readonly Account[],
  txs: readonly BalanceContributingTx[],
): { account: Account; balance: number }[] {
  return accounts.map((a) => ({ account: a, balance: computeBalance(a, txs) }));
}
