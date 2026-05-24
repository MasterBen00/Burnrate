/**
 * Pure budget progress calculation. No I/O.
 */
export type BudgetStatus = 'on-track' | 'warning' | 'exceeded';

export type BudgetProgress = {
  spentMinor: number;
  capMinor: number;
  percent: number;
  daysLeftInMonth: number;
  status: BudgetStatus;
};

export function budgetProgress(
  capMinor: number,
  spentMinor: number,
  now: Date = new Date(),
): BudgetProgress {
  const pct = capMinor === 0 ? 0 : (spentMinor / capMinor) * 100;
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const today = now.getUTCDate();
  const daysLeftInMonth = Math.max(0, lastDay - today);

  let status: BudgetStatus = 'on-track';
  if (pct > 100) status = 'exceeded';
  else if (pct >= 90) status = 'warning';
  else if (pct >= 75 && daysLeftInMonth >= 7) status = 'warning';

  return { spentMinor, capMinor, percent: pct, daysLeftInMonth, status };
}
