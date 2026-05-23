import 'server-only';
import { and, desc, eq, gte, like, lte, sql } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { transactions, accounts, categories } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import type { HistoryFilters } from './dto';

export async function recentTransactions(limit = 20): Promise<Transaction[]> {
  const rows = await db
    .select()
    .from(transactions)
    .orderBy(desc(transactions.occurredAt), desc(transactions.id))
    .limit(limit);
  return rows.map((r) => TransactionSchema.parse(r));
}

export async function transactionById(id: string): Promise<Transaction | null> {
  const rows = await db.select().from(transactions).where(eq(transactions.id, id)).limit(1);
  if (rows.length === 0) return null;
  return TransactionSchema.parse(rows[0]);
}

export async function transactionsFiltered(
  filters: HistoryFilters,
): Promise<{ rows: Transaction[]; total: number }> {
  const conds = [];
  if (filters.from) conds.push(gte(transactions.occurredAt, filters.from + 'T00:00:00.000Z'));
  if (filters.to) conds.push(lte(transactions.occurredAt, filters.to + 'T23:59:59.999Z'));
  if (filters.accountId) conds.push(eq(transactions.accountId, filters.accountId));
  if (filters.categoryId) conds.push(eq(transactions.categoryId, filters.categoryId));
  if (filters.kind) conds.push(eq(transactions.kind, filters.kind as Transaction['kind']));
  if (filters.q) conds.push(like(transactions.note, `%${filters.q}%`));

  const where = conds.length > 0 ? and(...conds) : undefined;
  const limit = filters.limit ?? 25;
  const offset = ((filters.page ?? 1) - 1) * limit;

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(where)
      .orderBy(desc(transactions.occurredAt), desc(transactions.id))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(transactions).where(where),
  ]);

  return {
    rows: rows.map((r) => TransactionSchema.parse(r)),
    total: Number(countResult[0]?.count ?? 0),
  };
}

export type AccountLite = { id: string; name: string; type: string; currency: string };
export type CategoryLite = { id: string; name: string };

export async function listAccountsLite(): Promise<AccountLite[]> {
  return db
    .select({ id: accounts.id, name: accounts.name, type: accounts.type, currency: accounts.currency })
    .from(accounts);
}

export async function listCategoriesLite(): Promise<CategoryLite[]> {
  return db.select({ id: categories.id, name: categories.name }).from(categories);
}
