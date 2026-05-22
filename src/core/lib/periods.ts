import {
  type DateRange,
  nowIso,
  startOfDayIso,
  endOfDayIso,
  addDaysIso,
  rangeLastNDays,
  rangeThisMonth,
} from './dates';

export type PeriodPreset = 'today' | 'this-week' | 'this-month' | 'last-30' | 'custom';

export function rangeToday(now: string = nowIso()): DateRange {
  return { start: startOfDayIso(now), end: endOfDayIso(now) };
}

export function rangeThisWeek(now: string = nowIso()): DateRange {
  // Week starts Monday.
  const d = new Date(now);
  const day = d.getUTCDay();
  const offset = day === 0 ? -6 : 1 - day;
  const monday = addDaysIso(now, offset);
  return { start: startOfDayIso(monday), end: endOfDayIso(now) };
}

export function resolvePeriod(preset: PeriodPreset, custom?: DateRange, now?: string): DateRange {
  switch (preset) {
    case 'today':
      return rangeToday(now);
    case 'this-week':
      return rangeThisWeek(now);
    case 'this-month':
      return rangeThisMonth(now);
    case 'last-30':
      return rangeLastNDays(30, now);
    case 'custom':
      if (!custom) throw new Error('custom period requires an explicit range');
      return custom;
  }
}

export function humanLabel(preset: PeriodPreset): string {
  return {
    today: 'Today',
    'this-week': 'This week',
    'this-month': 'This month',
    'last-30': 'Last 30 days',
    custom: 'Custom',
  }[preset];
}
