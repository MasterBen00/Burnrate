'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { DashboardData } from '@/features/dashboard/dto';
import { formatMoneyDisplay } from '@/core/lib/money';

const DEFAULT_PALETTE = [
  'hsl(var(--chart-1))',
  'hsl(var(--chart-2))',
  'hsl(var(--chart-3))',
  'hsl(var(--chart-4))',
  'hsl(var(--chart-5))',
];

type Props = {
  items: DashboardData['categoryBreakdown'];
  currency: string;
  topN?: number;
};

export function CategoryDonut({ items, currency, topN = 5 }: Props) {
  if (items.length === 0) {
    return <p className="px-2 py-6 text-sm text-muted-foreground">No category spend in this period.</p>;
  }
  const top = items.slice(0, topN);
  const otherTotal = items.slice(topN).reduce((s, i) => s + i.total, 0);
  const data = otherTotal > 0 ? [...top, { name: 'Other', total: otherTotal, color: null }] : top;

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data.map((d, i) => ({ name: d.name, value: d.total, fill: d.color ?? DEFAULT_PALETTE[i % DEFAULT_PALETTE.length] }))}
            dataKey="value"
            innerRadius={56}
            outerRadius={88}
            stroke="hsl(var(--bg-base))"
            strokeWidth={2}
            isAnimationActive={false}
          >
            {data.map((_, i) => (
              <Cell key={i} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{ background: 'hsl(var(--bg-elev-2))', border: '1px solid hsl(var(--border))', fontSize: 12 }}
            formatter={(value: number, name: string) => [formatMoneyDisplay(value, currency), name]}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
