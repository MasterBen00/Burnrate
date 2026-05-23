'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CashflowPoint } from '@/core/analytics/metrics/cashflow';
import { formatMoneyDisplay, toMajorUnits } from '@/core/lib/money';

type Props = {
  points: CashflowPoint[];
  currency: string;
};

const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function formatAxisTick(minor: number, currency: string): string {
  const major = toMajorUnits(minor, currency);
  if (major === 0) return '0';
  return compactFormatter.format(major);
}

export function CashflowChart({ points, currency }: Props) {
  if (points.length === 0) {
    return <p className="px-2 py-6 text-sm text-muted-foreground">No activity in this period.</p>;
  }

  // Plot net flow; positive in chart-1, negative in chart-3.
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="netUp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.4} />
              <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
          <XAxis dataKey="date" stroke="hsl(var(--fg-muted))" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis
            stroke="hsl(var(--fg-muted))"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v: number) => formatAxisTick(v, currency)}
          />
          <Tooltip
            cursor={{ stroke: 'hsl(var(--fg-muted))', strokeOpacity: 0.3, strokeDasharray: '3 3' }}
            contentStyle={{
              background: 'hsl(var(--bg-elev-3))',
              border: '1px solid hsl(var(--border))',
              borderRadius: 8,
              boxShadow: 'var(--shadow-popover)',
              padding: '8px 12px',
              fontSize: 12,
              color: 'hsl(var(--fg))',
            }}
            itemStyle={{ color: 'hsl(var(--fg))' }}
            labelStyle={{ color: 'hsl(var(--fg-muted))', marginBottom: 4 }}
            formatter={(value: number, name: string) => [formatMoneyDisplay(value, currency), name]}
          />
          <Area
            type="monotone"
            dataKey="net"
            name="Net"
            stroke="hsl(var(--chart-1))"
            strokeWidth={2}
            fill="url(#netUp)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
