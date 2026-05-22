import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatMoneyDisplay } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';
import type { Transaction } from '@/core/domain/transaction';

export function TopTransactionsList({
  items,
  categoryNames,
  accountNames,
}: {
  items: Transaction[];
  categoryNames: Map<string, string>;
  accountNames: Map<string, string>;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top transactions</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-muted-foreground">No transactions in this period.</p>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((t) => {
              const isIncome = t.kind === 'income';
              return (
                <li key={t.id} className="flex items-center justify-between px-6 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm">
                      {t.categoryId ? categoryNames.get(t.categoryId) ?? '—' : 'Uncategorized'}
                      {t.note ? <span className="text-muted-foreground"> · {t.note}</span> : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateOnly(t.occurredAt)} · {accountNames.get(t.accountId) ?? '—'}
                    </p>
                  </div>
                  <span className={`font-mono text-sm tabular-nums ${isIncome ? 'text-positive' : ''}`}>
                    {isIncome ? '+' : '-'}
                    {formatMoneyDisplay(t.amount, t.currency)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
