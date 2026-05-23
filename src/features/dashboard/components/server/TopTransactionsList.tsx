import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatMoneyDisplay } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';
import type { Transaction } from '@/core/domain/transaction';

export function TopTransactionsList({
  items,
  categoryNames,
  categoryColors,
  accountNames,
}: {
  items: Transaction[];
  categoryNames: Map<string, string>;
  categoryColors: Map<string, string | null>;
  accountNames: Map<string, string>;
}) {
  const maxAmount = items.reduce((m, t) => (t.amount > m ? t.amount : m), 0);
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
              const color = t.categoryId ? categoryColors.get(t.categoryId) ?? null : null;
              const Icon = isIncome ? ArrowUpRight : ArrowDownRight;
              const pctOfMax = maxAmount > 0 ? Math.max(4, Math.round((t.amount / maxAmount) * 100)) : 0;
              const barColor = color ?? (isIncome ? 'hsl(var(--positive, var(--accent)))' : 'hsl(var(--fg-muted))');
              return (
                <li key={t.id} className="relative px-6 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-border bg-bg-elev-2"
                      style={color ? { backgroundColor: color + '22', borderColor: color + '55' } : undefined}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 ${isIncome ? 'text-positive' : 'text-fg-muted'}`}
                        style={color && !isIncome ? { color } : undefined}
                      />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">
                        {t.categoryId ? categoryNames.get(t.categoryId) ?? '-' : 'Uncategorized'}
                        {t.note ? <span className="text-muted-foreground"> · {t.note}</span> : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateOnly(t.occurredAt)} · {accountNames.get(t.accountId) ?? '-'}
                      </p>
                    </div>
                    <span className={`numeric shrink-0 text-sm tabular-nums ${isIncome ? 'text-positive' : ''}`}>
                      {isIncome ? '+' : '−'}
                      {formatMoneyDisplay(t.amount, t.currency)}
                    </span>
                  </div>
                  <div
                    aria-hidden
                    className="mt-2 h-[3px] overflow-hidden rounded-full bg-bg-elev-2"
                  >
                    <div
                      className="h-full rounded-full opacity-70"
                      style={{ width: `${pctOfMax}%`, backgroundColor: barColor }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
