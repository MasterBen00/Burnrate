import { Sparkles, ArrowDown } from 'lucide-react';
import { recentTransactions, listCategoriesLite, listAccountsLite } from '@/features/expenses/queries';
import { tagsByTransactionIds } from '@/features/tags/queries';
import { TransactionTable, type TransactionRow } from './TransactionTable';

export async function RecentTransactions({ userId }: { userId: string }) {
  const [rows, cats, accts] = await Promise.all([
    recentTransactions(userId, 20),
    listCategoriesLite(userId),
    listAccountsLite(userId),
  ]);

  if (rows.length === 0) {
    return <FirstRunWelcome />;
  }

  const tagMap = await tagsByTransactionIds(userId, rows.map((r) => r.id));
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
    tags: tagMap.get(t.id) ?? [],
  }));

  return <TransactionTable rows={mappedRows} emptyMessage="No recent transactions." />;
}

function FirstRunWelcome() {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-bg-elev-1 p-6">
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-foreground text-background"
        >
          <Sparkles size={16} />
        </span>
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-semibold text-foreground">Welcome to Burnrate</p>
          <p className="text-sm text-muted-foreground">
            Log your first transaction and we&apos;ll start building your runway, daily burn, and category picture.
          </p>
        </div>
      </div>

      <ol className="mt-5 space-y-2 text-xs text-muted-foreground">
        <li className="flex gap-2">
          <span className="text-foreground">1.</span>
          <span>Pick a type (expense, income, or transfer) in the form to the left.</span>
        </li>
        <li className="flex gap-2">
          <span className="text-foreground">2.</span>
          <span>Enter an amount, account, and category — note is optional.</span>
        </li>
        <li className="flex gap-2">
          <span className="text-foreground">3.</span>
          <span>Hit Add. Your dashboard fills in as soon as we have a couple of days of data.</span>
        </li>
      </ol>

      <p className="mt-5 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-fg-subtle lg:hidden">
        <ArrowDown size={12} /> form is below
      </p>
      <p className="mt-5 hidden items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-fg-subtle lg:flex">
        Quick add is on the left
      </p>
    </div>
  );
}
