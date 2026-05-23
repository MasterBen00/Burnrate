import { recentTransactions, listCategoriesLite, listAccountsLite } from '@/features/expenses/queries';
import { TransactionTable, type TransactionRow } from './TransactionTable';

export async function RecentTransactions() {
  const [rows, cats, accts] = await Promise.all([
    recentTransactions(20),
    listCategoriesLite(),
    listAccountsLite(),
  ]);

  const catName = new Map(cats.map((c) => [c.id, c.name] as const));
  const acctName = new Map(accts.map((a) => [a.id, a.name] as const));

  const mappedRows: TransactionRow[] = rows.map((t) => ({
    id: t.id,
    kind: t.kind,
    amount: t.amount,
    currency: t.currency,
    accountName: acctName.get(t.accountId) ?? '—',
    categoryName: t.categoryId ? (catName.get(t.categoryId) ?? null) : null,
    toAccountName: t.toAccountId ? (acctName.get(t.toAccountId) ?? null) : null,
    note: t.note,
    occurredAt: t.occurredAt,
  }));

  return (
    <TransactionTable rows={mappedRows} emptyMessage="No recent transactions." />
  );
}
