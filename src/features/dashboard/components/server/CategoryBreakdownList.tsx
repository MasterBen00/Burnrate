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
              <li key={c.categoryId ?? 'uncat'} className="space-y-2 px-6 py-3">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-baseline gap-2">
                    {c.color && (
                      <span
                        aria-hidden
                        className="inline-block h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                    )}
                    <p className="truncate text-sm">{c.name}</p>
                    <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{c.nature}</span>
                  </div>
                  <div className="flex shrink-0 items-baseline gap-3">
                    <span className="numeric text-sm">{formatMoneyDisplay(c.total, currency)}</span>
                    <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                      {Math.round(c.percentOfSpend * 100)}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-bg-elev-2">
                  <div
                    className="h-full rounded-full bg-accent"
                    style={{ width: `${Math.max(3, Math.round(c.percentOfSpend * 100))}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
