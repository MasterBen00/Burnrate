import { Card, CardContent } from '@/components/ui/card';
import { Sparkline } from '@/components/ui/sparkline';
import { formatMoneyDisplay } from '@/core/lib/money';
import type { CashflowPoint } from '@/core/analytics/metrics/cashflow';
import type { DashboardMetrics } from '@/features/dashboard/dto';

type Props = {
  metrics: DashboardMetrics;
  currency: string;
  cashflow: CashflowPoint[];
};

function pct(v: number | null): { value: string; hint?: string } {
  if (v === null || !Number.isFinite(v)) return { value: '—', hint: 'no data' };
  const p = Math.round(v * 100);
  if (p > 999 || p < -999) return { value: '—', hint: 'income too low to compare' };
  return { value: `${p}%` };
}

function runwayDays(v: number | null): {
  value: string;
  percent: number;
  tone: 'danger' | 'warning' | 'safe' | 'infinite';
  label: string;
} {
  if (v === null || !Number.isFinite(v)) {
    return { value: '—', percent: 0, tone: 'infinite', label: 'log some expenses to see runway' };
  }
  const days = Math.max(0, Math.round(v * 30));
  const tone = days < 30 ? 'danger' : days < 90 ? 'warning' : 'safe';
  const label = days < 30 ? 'survival mode' : days < 90 ? 'watch closely' : 'stable buffer';
  return { value: String(days), percent: Math.min(100, Math.max(6, (days / 120) * 100)), tone, label };
}

export function MetricsCards({ metrics, currency, cashflow }: Props) {
  const runway = runwayDays(metrics.runwayMonths);
  const savings = pct(metrics.savingsRate);
  const disc = pct(metrics.discretionaryRatio);

  const outSeries = cashflow.map((p) => p.out);
  const inSeries = cashflow.map((p) => p.in);

  const secondaryItems: {
    label: string;
    value: string;
    hint?: string;
    spark?: { values: number[]; tone: 'danger' | 'positive' | 'muted' };
  }[] = [
    {
      label: 'Monthly burn',
      value: formatMoneyDisplay(metrics.monthlyBurn, currency),
      hint: 'daily x 30',
      spark: { values: outSeries, tone: 'danger' },
    },
    { label: 'Savings rate', value: savings.value, hint: savings.hint ?? 'income minus spend' },
    { label: 'Discretionary', value: disc.value, hint: disc.hint ?? 'of qualifying spend' },
    {
      label: 'Income',
      value: formatMoneyDisplay(metrics.income, currency),
      hint: 'in range',
      spark: { values: inSeries, tone: 'positive' },
    },
  ];

  const badgeToneClass: Record<typeof runway.tone, string> = {
    danger: 'border-danger/30 bg-danger/10 text-danger',
    warning: 'border-warning/40 bg-warning/10 text-warning',
    safe: 'border-accent/30 bg-accent/10 text-accent',
    infinite: 'border-border bg-bg-elev-2 text-muted-foreground',
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)]">
      <Card className="relative flex min-h-[380px] items-center justify-center overflow-hidden bg-bg-elev-1">
        <div
          className={`absolute left-5 top-5 rounded-full border px-3 py-1 text-xs font-medium ${badgeToneClass[runway.tone]}`}
        >
          {runway.label}
        </div>
        <CardContent className="w-full max-w-xl space-y-8 p-8 text-center">
          <div>
            <p className="numeric text-[clamp(7rem,18vw,16rem)] font-semibold leading-[0.82] text-foreground">
              {runway.value}
            </p>
            <p className="mt-5 text-2xl font-medium text-muted-foreground">days runway</p>
          </div>
          <div className="mx-auto h-5 max-w-md overflow-hidden rounded-full border border-border bg-bg-elev-2 p-0.5 shadow-inset-highlight">
            <div
              className={
                runway.tone === 'danger'
                  ? 'h-full rounded-full bg-danger'
                  : runway.tone === 'warning'
                    ? 'h-full rounded-full bg-warning'
                    : 'h-full rounded-full bg-[repeating-linear-gradient(135deg,hsl(var(--accent))_0_8px,hsl(160_70%_31%)_8px_16px)]'
              }
              style={{ width: `${runway.percent}%` }}
            />
          </div>
          <div className="mx-auto flex max-w-md items-center justify-between text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            <span>0d</span>
            <span>30d</span>
            <span>90d</span>
            <span>120d+</span>
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.32em] text-muted-foreground">Burnrate</p>
        </CardContent>
      </Card>

      <div className="grid content-start gap-3">
        <Card className="bg-bg-elev-1 px-5 py-4 transition-colors hover:bg-bg-elev-3">
          <CardContent className="flex flex-col gap-2 p-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Daily burn
              </p>
              <p className="text-xs text-muted-foreground">avg spend / day in range</p>
            </div>
            <div className="flex items-baseline gap-3 sm:flex-row-reverse">
              <p className="numeric truncate text-2xl font-semibold leading-none text-foreground sm:text-3xl">
                {formatMoneyDisplay(metrics.dailyBurn, currency)}
              </p>
              <Sparkline values={outSeries} tone="danger" width={72} height={22} className="shrink-0" />
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-3">
          {secondaryItems.map((it) => (
            <Card key={it.label} className="group px-4 py-3 transition-colors hover:bg-bg-elev-3">
              <CardContent className="flex min-h-24 flex-col justify-between gap-2 p-0">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    {it.label}
                  </p>
                  {it.spark && (
                    <Sparkline
                      values={it.spark.values}
                      tone={it.spark.tone}
                      width={48}
                      height={16}
                      className="opacity-80"
                    />
                  )}
                </div>
                <div>
                  <p className="numeric text-lg font-semibold text-foreground">{it.value}</p>
                  {it.hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{it.hint}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
