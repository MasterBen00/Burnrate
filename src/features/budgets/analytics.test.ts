import { describe, it, expect } from 'vitest';
import { budgetProgress } from './analytics';

describe('budgetProgress', () => {
  it('returns on-track when spent < 75%', () => {
    const out = budgetProgress(10000, 5000, new Date('2026-05-15T00:00:00.000Z'));
    expect(out.percent).toBeCloseTo(50);
    expect(out.status).toBe('on-track');
  });

  it('returns warning when >= 75% with >= 7 days left', () => {
    const out = budgetProgress(10000, 8000, new Date('2026-05-15T00:00:00.000Z'));
    expect(out.percent).toBeCloseTo(80);
    expect(out.status).toBe('warning');
    expect(out.daysLeftInMonth).toBeGreaterThanOrEqual(7);
  });

  it('returns warning when >= 90% regardless of days left', () => {
    const out = budgetProgress(10000, 9100, new Date('2026-05-30T00:00:00.000Z'));
    expect(out.percent).toBeCloseTo(91);
    expect(out.status).toBe('warning');
  });

  it('returns exceeded when > 100%', () => {
    const out = budgetProgress(10000, 12500, new Date('2026-05-15T00:00:00.000Z'));
    expect(out.percent).toBeCloseTo(125);
    expect(out.status).toBe('exceeded');
  });

  it('stays on-track at 76% with < 7 days left', () => {
    const out = budgetProgress(10000, 7600, new Date('2026-05-28T00:00:00.000Z'));
    expect(out.status).toBe('on-track');
  });

  it('computes daysLeftInMonth correctly', () => {
    const out = budgetProgress(10000, 1, new Date('2026-05-31T00:00:00.000Z'));
    expect(out.daysLeftInMonth).toBe(0);
  });

  it('handles 0 cap without crashing', () => {
    const out = budgetProgress(0, 0, new Date('2026-05-15T00:00:00.000Z'));
    expect(out.percent).toBe(0);
    expect(out.status).toBe('on-track');
  });
});
