import { z } from 'zod';
import { DateRangeSchema, type DateRange } from '@/core/lib/dates';
import { type DashboardData, type DashboardMetrics } from '@/core/analytics/pipelines/dashboardPipeline';

/**
 * Period presets. URL query param `?range=this-month` etc.
 * "custom" requires `from=YYYY-MM-DD&to=YYYY-MM-DD`.
 */
export const PeriodPresetSchema = z.enum(['today', 'this-week', 'this-month', 'last-30', 'custom']);
export type PeriodPreset = z.infer<typeof PeriodPresetSchema>;

export const PERIOD_LABELS: Record<PeriodPreset, string> = {
  today: 'Today',
  'this-week': 'This week',
  'this-month': 'This month',
  'last-30': 'Last 30',
  custom: 'Custom',
};

export const DEFAULT_PERIOD: PeriodPreset = 'this-month';

export { DateRangeSchema };
export type { DateRange, DashboardData, DashboardMetrics };
