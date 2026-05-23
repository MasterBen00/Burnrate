import { Card, CardContent } from '@/components/ui/card';
import { formatMoneyDisplay } from '@/core/lib/money';
import type { DashboardMetrics } from '@/features/dashboard/dto';

type Props = {
  metrics: DashboardMetrics;
  currency: string;
};

function pct(v: number | null): string {
  if (v === null) return '-';
  return `${Math.round(v * 100)}%`;
}

function months(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return 'infinite';
  return `${v.toFixed(1)} mo`;
}

function runwayDays(v: number | null): { value: string; percent: number } {
  if (v === null || !Number.isFinite(v)) return { value: 'inf', percent: 100 };
  const days = Math.max(0, Math.round(v * 30));
  return { value: String(days), percent: Math.min(100, Math.max(6, (days / 90) * 100)) };
}

export function MetricsCards({ metrics, currency }: Props) {
  const runway = runwayDays(metrics.runwayMonths);
  const items: { label: string; value: string; hint?: string }[] = [
    { label: 'Daily burn', value: formatMoneyDisplay(metrics.dailyBurn, currency), hint: 'avg / day' },
    { label: 'Monthly burn', value: formatMoneyDisplay(metrics.monthlyBurn, currency), hint: 'daily x 30' },
    { label: 'Runway', value: months(metrics.runwayMonths), hint: 'liquid / burn' },
    { label: 'Discretionary', value: pct(metrics.discretionaryRatio), hint: 'of qualifying spend' },
    { label: 'Savings rate', value: pct(metrics.savingsRate), hint: 'income minus spend' },
    { label: 'Income', value: formatMoneyDisplay(metrics.income, currency), hint: 'in range' },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
      <Card className="flex min-h-[340px] items-center justify-center bg-bg-elev-1">
        <CardContent className="w-full max-w-xl space-y-8 p-8 text-center">
          <div>
            <p className="numeric text-[clamp(7rem,18vw,16rem)] font-semibold leading-[0.82] text-foreground">
              {runway.value}
            </p>
            <p className="mt-5 text-2xl font-medium text-muted-foreground">days runway</p>
          </div>
          <div className="mx-auto h-5 max-w-md overflow-hidden rounded-full border border-border bg-bg-elev-2 p-0.5">
            <div
              className="h-full rounded-full bg-[repeating-linear-gradient(135deg,hsl(var(--accent))_0_8px,hsl(160_70%_31%)_8px_16px)]"
              style={{ width: `${runway.percent}%` }}
            />
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Burnrate</p>
        </CardContent>
      </Card>

      <div className="grid content-start grid-cols-2 gap-3">
        {items.map((it) => (
          <Card key={it.label} className="px-4 py-3">
            <CardContent className="space-y-1 p-0">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                {it.label}
              </p>
              <p className="numeric text-xl font-semibold text-foreground">{it.value}</p>
              {it.hint && <p className="text-xs text-muted-foreground">{it.hint}</p>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
