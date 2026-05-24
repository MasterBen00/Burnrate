import { describe, expect, it } from 'vitest';
import { budgetProgress } from '../analytics';

const midMonth = new Date(Date.UTC(2026, 4, 15, 12, 0, 0)); // May 15 → 16 days left
const lateMonth = new Date(Date.UTC(2026, 4, 28, 12, 0, 0)); // May 28 →  3 days left
const lastDay = new Date(Date.UTC(2026, 4, 31, 23, 0, 0)); // May 31 →  0 days left
const firstDay = new Date(Date.UTC(2026, 4, 1, 0, 0, 0));   // May  1 → 30 days left

describe('budgetProgress — zero cap', () => {
  it('returns 0% and on-track when cap is 0 even with spend', () => {
    const p = budgetProgress(0, 5000, midMonth);
    expect(p.percent).toBe(0);
    expect(p.status).toBe('on-track');
    expect(p.daysLeftInMonth).toBe(16);
  });
});

describe('budgetProgress — under budget', () => {
  it('is on-track under 75%', () => {
    const p = budgetProgress(10_000, 5_000, midMonth);
    expect(p.percent).toBe(50);
    expect(p.status).toBe('on-track');
  });
});

describe('budgetProgress — early warning at >=75% with a week to go', () => {
  it('warns at 75% with >= 7 days left', () => {
    const p = budgetProgress(10_000, 7_500, midMonth);
    expect(p.percent).toBe(75);
    expect(p.daysLeftInMonth).toBeGreaterThanOrEqual(7);
    expect(p.status).toBe('warning');
  });

  it('stays on-track at 75% when fewer than 7 days remain', () => {
    const p = budgetProgress(10_000, 7_500, lateMonth);
    expect(p.percent).toBe(75);
    expect(p.daysLeftInMonth).toBeLessThan(7);
    expect(p.status).toBe('on-track');
  });
});

describe('budgetProgress — late warning at >=90% regardless of day', () => {
  it('warns at 90% mid-month', () => {
    const p = budgetProgress(10_000, 9_000, midMonth);
    expect(p.percent).toBe(90);
    expect(p.status).toBe('warning');
  });

  it('warns at 90% even on the last day', () => {
    const p = budgetProgress(10_000, 9_000, lastDay);
    expect(p.percent).toBe(90);
    expect(p.daysLeftInMonth).toBe(0);
    expect(p.status).toBe('warning');
  });
});

describe('budgetProgress — exactly 100%', () => {
  it('is warning at exactly 100% (only > 100 is exceeded)', () => {
    const p = budgetProgress(10_000, 10_000, midMonth);
    expect(p.percent).toBe(100);
    expect(p.status).toBe('warning');
  });
});

describe('budgetProgress — over budget', () => {
  it('is exceeded when spent > cap', () => {
    const p = budgetProgress(10_000, 12_500, midMonth);
    expect(p.percent).toBe(125);
    expect(p.status).toBe('exceeded');
  });
});

describe('budgetProgress — daysLeftInMonth boundaries', () => {
  it('returns 0 on the last day of the month', () => {
    const p = budgetProgress(100, 10, lastDay);
    expect(p.daysLeftInMonth).toBe(0);
  });

  it('returns lastDay-1 on the first day of the month', () => {
    const p = budgetProgress(100, 10, firstDay);
    expect(p.daysLeftInMonth).toBe(30); // May has 31 days; 31 - 1 = 30
  });

  it('handles February (28 days in 2026)', () => {
    const feb15 = new Date(Date.UTC(2026, 1, 15, 12, 0, 0));
    const p = budgetProgress(100, 10, feb15);
    expect(p.daysLeftInMonth).toBe(13); // 28 - 15
  });

  it('handles leap February (29 days in 2028)', () => {
    const feb15Leap = new Date(Date.UTC(2028, 1, 15, 12, 0, 0));
    const p = budgetProgress(100, 10, feb15Leap);
    expect(p.daysLeftInMonth).toBe(14); // 29 - 15
  });
});
