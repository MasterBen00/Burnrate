import 'server-only';
import { and, asc, eq, isNull, or } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts, transactions } from '@/core/db/schema';
import { AccountSchema, type Account } from '@/core/domain/account';
import { computeBalances, type BalanceContributingTx } from './service';
import type { AccountWithBalance } from './dto';

/**
 * List all accounts, with each account's current balance derived from transactions.
 * MVP: one query for accounts, one query for the minimal transaction columns, computed in JS.
 * Acceptable at MVP scale (<2000 transactions). Move to SQL aggregation if perf budget
 * is exceeded in BUDGETS.md.
 */
export async function listAccountsWithBalances(userId: string, includeArchived = false): Promise<AccountWithBalance[]> {
  const acctRows = await db
    .select()
    .from(accounts)
    .where(includeArchived ? eq(accounts.userId, userId) : and(eq(accounts.userId, userId), isNull(accounts.archivedAt)))
    .orderBy(asc(accounts.name));

  const parsedAccounts: Account[] = acctRows.map((r) => AccountSchema.parse(r));
  if (parsedAccounts.length === 0) return [];

  const txCols = await db
    .select({
      accountId: transactions.accountId,
      toAccountId: transactions.toAccountId,
      kind: transactions.kind,
      amount: transactions.amount,
    })
    .from(transactions)
    .where(eq(transactions.userId, userId));

  const computed = computeBalances(parsedAccounts, txCols as readonly BalanceContributingTx[]);
  return computed.map((c) => ({ ...c.account, balance: c.balance }));
}

export async function accountById(userId: string, id: string): Promise<Account | null> {
  const rows = await db.select().from(accounts).where(and(eq(accounts.userId, userId), eq(accounts.id, id))).limit(1);
  if (rows.length === 0) return null;
  return AccountSchema.parse(rows[0]);
}

/**
 * Lite list for selectors in other features (e.g. expenses Quick-add).
 * Excludes archived accounts by default.
 */
export async function listAccountsForSelector(userId: string): Promise<{ id: string; name: string; type: string; currency: string }[]> {
  const rows = await db
    .select({ id: accounts.id, name: accounts.name, type: accounts.type, currency: accounts.currency })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), isNull(accounts.archivedAt)))
    .orderBy(asc(accounts.name));
  return rows;
}

/**
 * Whether an account currently has any transactions referencing it (as source or destination).
 * Used to decide whether archiving needs a "non-zero balance" warning.
 */
export async function accountHasTransactions(userId: string, id: string): Promise<boolean> {
  const rows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(and(eq(transactions.userId, userId), or(eq(transactions.accountId, id), eq(transactions.toAccountId, id))))
    .limit(1);
  return rows.length > 0;
}
