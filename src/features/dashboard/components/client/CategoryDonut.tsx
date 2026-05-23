'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Sector, Tooltip } from 'recharts';
import type { PieSectorDataItem } from 'recharts/types/polar/Pie';
import type { DashboardData } from '@/features/dashboard/dto';
import { formatMoneyDisplay } from '@/core/lib/money';

function ActiveSlice(props: PieSectorDataItem) {
  const { cx, cy, innerRadius, outerRadius = 0, startAngle, endAngle, fill } = props;
  return (
    <g>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius + 6}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
        stroke="hsl(var(--bg-base))"
        strokeWidth={2}
      />
    </g>
  );
}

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
  const data = otherTotal > 0 ? [...top, { name: 'Other', total: otherTotal }] : top;

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data.map((d) => ({ name: d.name, value: d.total }))}
            dataKey="value"
            innerRadius={56}
            outerRadius={88}
            stroke="hsl(var(--bg-base))"
            strokeWidth={2}
            isAnimationActive={false}
            activeShape={ActiveSlice}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={DEFAULT_PALETTE[i % DEFAULT_PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip
            cursor={{ fill: 'hsl(var(--fg) / 0.04)' }}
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
            labelStyle={{ color: 'hsl(var(--fg-muted))' }}
            formatter={(value: number, name: string) => [formatMoneyDisplay(value, currency), name]}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
