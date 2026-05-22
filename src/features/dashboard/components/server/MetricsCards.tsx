import { Card, CardContent } from '@/components/ui/card';
import { formatMoneyDisplay } from '@/core/lib/money';
import type { DashboardMetrics } from '@/features/dashboard/dto';

type Props = {
  metrics: DashboardMetrics;
  currency: string;
};

function pct(v: number | null): string {
  if (v === null) return '—';
  return `${Math.round(v * 100)}%`;
}

function months(v: number | null): string {
  if (v === null) return '∞';
  if (!Number.isFinite(v)) return '∞';
  return `${v.toFixed(1)} mo`;
}

export function MetricsCards({ metrics, currency }: Props) {
  const items: { label: string; value: string; hint?: string }[] = [
    { label: 'Daily burn', value: formatMoneyDisplay(metrics.dailyBurn, currency), hint: 'avg / day' },
    { label: 'Monthly burn', value: formatMoneyDisplay(metrics.monthlyBurn, currency), hint: 'daily × 30' },
    { label: 'Runway', value: months(metrics.runwayMonths), hint: 'liquid ÷ burn' },
    { label: 'Discretionary', value: pct(metrics.discretionaryRatio), hint: 'of qualifying spend' },
    { label: 'Savings rate', value: pct(metrics.savingsRate), hint: '(income − spend) / income' },
    { label: 'Income', value: formatMoneyDisplay(metrics.income, currency), hint: 'in range' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((it) => (
        <Card key={it.label} className="px-4 py-3">
          <CardContent className="space-y-1 p-0">
            <p className="text-xs uppercase tracking-wide text-muted-foreground">{it.label}</p>
            <p className="font-mono text-2xl font-semibold tabular-nums">{it.value}</p>
            {it.hint && <p className="text-xs text-muted-foreground">{it.hint}</p>}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
