'use client';

import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ProjectionPoint } from '@/core/analytics/metrics/projection';
import { formatMoneyDisplay, toMajorUnits } from '@/core/lib/money';

const compactFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

type Props = {
  points: ProjectionPoint[];
  zeroCrossDate: string | null;
  currency: string;
};

export function ProjectionChart({ points, zeroCrossDate, currency }: Props) {
  const chartData = useMemo(
    () =>
      points.map((p) => ({
        date: p.date,
        balanceMinor: p.balance,
        recurringDelta: p.recurringDelta,
      })),
    [points],
  );

  if (points.length < 2) {
    return (
      <div className="flex h-72 flex-col items-center justify-center gap-1 text-center">
        <p className="text-sm text-muted-foreground">Not enough data to project yet.</p>
        <p className="text-xs text-fg-subtle">Log a few transactions and we&apos;ll plot the curve.</p>
      </div>
    );
  }

  const ticksEvery = Math.ceil(points.length / 6);
  const xTicks = points
    .filter((_, i) => i % ticksEvery === 0 || i === points.length - 1)
    .map((p) => p.date);

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="projFillPos" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.34} />
              <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="hsl(var(--border))" strokeOpacity={0.5} vertical={false} />
          <XAxis
            dataKey="date"
            ticks={xTicks}
            stroke="hsl(var(--fg-muted))"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: string) => v.slice(5)}
          />
          <YAxis
            stroke="hsl(var(--fg-muted))"
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(v: number) => {
              const major = toMajorUnits(v, currency);
              if (major === 0) return '0';
              return compactFormatter.format(major);
            }}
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
            labelStyle={{ color: 'hsl(var(--fg-muted))', marginBottom: 4 }}
            formatter={(value: number, name: string, item) => {
              if (name === 'Projected balance') return [formatMoneyDisplay(value, currency), name];
              if (name === 'recurringDelta') {
                if (!item || item.payload?.recurringDelta === 0) return null as unknown as [string, string];
                return [formatMoneyDisplay(value, currency), 'Recurring fire'];
              }
              return [formatMoneyDisplay(value, currency), name];
            }}
          />
          <ReferenceLine y={0} stroke="hsl(var(--danger))" strokeDasharray="3 3" strokeOpacity={0.6} />
          {zeroCrossDate && (
            <ReferenceLine
              x={zeroCrossDate}
              stroke="hsl(var(--danger))"
              strokeDasharray="3 3"
              label={{
                value: `0 day · ${zeroCrossDate.slice(5)}`,
                position: 'top',
                fill: 'hsl(var(--danger))',
                fontSize: 11,
              }}
            />
          )}
          <Area
            type="monotone"
            dataKey="balanceMinor"
            name="Projected balance"
            stroke="hsl(var(--chart-1))"
            strokeWidth={2}
            fill="url(#projFillPos)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
