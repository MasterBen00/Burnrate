/**
 * Date utilities. All input/output is ISO 8601. No locale-dependent parsing.
 *
 * Stronger date math (DST, tz conversion) should add a dedicated dep (date-fns-tz or Luxon)
 * once needed. MVP gets away with native Date for the simple cases below.
 */

import { z } from 'zod';

export const DateRangeSchema = z.object({
  start: z.string().datetime({ offset: true }),
  end: z.string().datetime({ offset: true }),
});
export type DateRange = z.infer<typeof DateRangeSchema>;

export function nowIso(): string {
  return new Date().toISOString();
}

export function startOfDayIso(iso: string): string {
  const d = new Date(iso);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

export function endOfDayIso(iso: string): string {
  const d = new Date(iso);
  d.setUTCHours(23, 59, 59, 999);
  return d.toISOString();
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

export function diffInDays(start: string, end: string): number {
  const ms = Date.parse(end) - Date.parse(start);
  return Math.max(1, Math.ceil(ms / (1000 * 60 * 60 * 24)));
}

export function isWithin(iso: string, range: DateRange): boolean {
  const t = Date.parse(iso);
  return t >= Date.parse(range.start) && t <= Date.parse(range.end);
}

export function rangeLastNDays(n: number, now: string = nowIso()): DateRange {
  return { start: startOfDayIso(addDaysIso(now, -n + 1)), end: endOfDayIso(now) };
}

export function rangeThisMonth(now: string = nowIso()): DateRange {
  const d = new Date(now);
  const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 23, 59, 59, 999));
  return { start: start.toISOString(), end: end.toISOString() };
}

/**
 * Format a date as YYYY-MM-DD in UTC. Used in exports for stability.
 */
export function formatDateOnly(iso: string): string {
  return iso.slice(0, 10);
}
