'use client';

import dynamic from 'next/dynamic';
import type { CashflowPoint } from '@/core/analytics/metrics/cashflow';
import type { ProjectionPoint } from '@/core/analytics/metrics/projection';
import type { DashboardData } from '@/features/dashboard/dto';

const CashflowChart = dynamic(
  () => import('@/features/dashboard/components/client/CashflowChart').then((mod) => mod.CashflowChart),
  {
    ssr: false,
    loading: () => <p className="px-2 py-6 text-sm text-muted-foreground">Loading chart...</p>,
  },
);

const CategoryDonut = dynamic(
  () => import('@/features/dashboard/components/client/CategoryDonut').then((mod) => mod.CategoryDonut),
  {
    ssr: false,
    loading: () => <p className="px-2 py-6 text-sm text-muted-foreground">Loading chart...</p>,
  },
);

const ProjectionChart = dynamic(
  () => import('@/features/dashboard/components/client/ProjectionChart').then((mod) => mod.ProjectionChart),
  {
    ssr: false,
    loading: () => <p className="px-2 py-6 text-sm text-muted-foreground">Loading chart...</p>,
  },
);

export function CashflowChartIsland({
  points,
  currency,
}: {
  points: CashflowPoint[];
  currency: string;
}) {
  return <CashflowChart points={points} currency={currency} />;
}

export function CategoryDonutIsland({
  items,
  currency,
}: {
  items: DashboardData['categoryBreakdown'];
  currency: string;
}) {
  return <CategoryDonut items={items} currency={currency} />;
}

export function ProjectionChartIsland({
  points,
  zeroCrossDate,
  currency,
}: {
  points: ProjectionPoint[];
  zeroCrossDate: string | null;
  currency: string;
}) {
  return <ProjectionChart points={points} zeroCrossDate={zeroCrossDate} currency={currency} />;
}
