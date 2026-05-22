import { recentTransactions, listCategoriesLite, listAccountsLite } from '@/features/expenses/queries';
import { formatMoneyDisplay } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';
import { DeleteTransactionButton } from '@/features/expenses/components/client/DeleteTransactionButton';

export async function RecentTransactions() {
  const [rows, cats, accts] = await Promise.all([
    recentTransactions(20),
    listCategoriesLite(),
    listAccountsLite(),
  ]);
  const catName = new Map(cats.map((c) => [c.id, c.name] as const));
  const acctName = new Map(accts.map((a) => [a.id, a.name] as const));

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">
          No transactions yet. Log your first one above.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Date</th>
            <th className="px-3 py-2 text-left font-medium">Category</th>
            <th className="px-3 py-2 text-left font-medium">Account</th>
            <th className="px-3 py-2 text-left font-medium">Note</th>
            <th className="px-3 py-2 text-right font-medium tabular-nums">Amount</th>
            <th className="px-3 py-2" aria-label="actions" />
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const isIncome = t.kind === 'income';
            return (
              <tr key={t.id} className="border-t border-border">
                <td className="px-3 py-2 text-muted-foreground">{formatDateOnly(t.occurredAt)}</td>
                <td className="px-3 py-2">{t.categoryId ? catName.get(t.categoryId) ?? '—' : '—'}</td>
                <td className="px-3 py-2 text-muted-foreground">{acctName.get(t.accountId) ?? '—'}</td>
                <td className="px-3 py-2 text-muted-foreground">{t.note ?? ''}</td>
                <td className={`px-3 py-2 text-right font-mono tabular-nums ${isIncome ? 'text-positive' : ''}`}>
                  {isIncome ? '+' : '-'}
                  {formatMoneyDisplay(t.amount, t.currency)}
                </td>
                <td className="px-3 py-2 text-right">
                  <DeleteTransactionButton id={t.id} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
