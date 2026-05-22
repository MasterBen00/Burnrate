import 'server-only';
import { desc, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { transactions, accounts, categories } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';

/**
 * Server-side reads. All rows revalidated to the canonical Zod shape before crossing
 * the server/client boundary (per ADR-0002).
 */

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

// Lightweight lookups for the quick-add form labels.
export type AccountLite = { id: string; name: string; type: string; currency: string };
export type CategoryLite = { id: string; name: string };

export async function listAccountsLite(): Promise<AccountLite[]> {
  const rows = await db
    .select({ id: accounts.id, name: accounts.name, type: accounts.type, currency: accounts.currency })
    .from(accounts);
  return rows;
}

export async function listCategoriesLite(): Promise<CategoryLite[]> {
  const rows = await db.select({ id: categories.id, name: categories.name }).from(categories);
  return rows;
}
