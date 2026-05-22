import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { formatMoneyDisplay } from '@/core/lib/money';
import type { DashboardData } from '@/features/dashboard/dto';

export function CategoryBreakdownList({
  items,
  currency,
  limit = 8,
}: {
  items: DashboardData['categoryBreakdown'];
  currency: string;
  limit?: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top categories</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-muted-foreground">No spend in this period.</p>
        ) : (
          <ul className="divide-y divide-border">
            {items.slice(0, limit).map((c) => (
              <li key={c.categoryId ?? 'uncat'} className="flex items-center justify-between px-6 py-2.5">
                <div className="flex min-w-0 items-baseline gap-2">
                  {c.color && (
                    <span
                      aria-hidden
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                  )}
                  <p className="truncate text-sm">{c.name}</p>
                  <span className="text-xs uppercase tracking-wide text-muted-foreground">{c.nature}</span>
                </div>
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-sm tabular-nums">{formatMoneyDisplay(c.total, currency)}</span>
                  <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                    {Math.round(c.percentOfSpend * 100)}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
