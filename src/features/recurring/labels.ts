import type { Cadence } from '@/core/domain/recurringRule';

export const CADENCE_LABELS: Record<Cadence, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export const DAY_OF_WEEK_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function dayOfWeekLabel(d: number | null): string {
  if (d === null) return '—';
  if (d < 0 || d > 6) return '—';
  return DAY_OF_WEEK_LABELS[d] ?? '—';
}
