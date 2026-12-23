import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { WhatIfBasis } from '@/core/analytics/metrics/whatIf';
import { WhatIfSimulator } from './WhatIfSimulator';

afterEach(cleanup);

const basis: WhatIfBasis = {
  currency: 'BDT',
  range: { start: '2026-05-01T00:00:00.000Z', end: '2026-05-30T23:59:59.999Z' },
  todayIso: '2026-05-30T10:00:00.000Z',
  liquidMinor: 600_000,
  rangeSpendMinor: 600_000,
  recentIncomeMinor: 0,
  recentSpendMinor: 600_000,
  rules: [],
  categories: [
    { key: 'dining', name: 'Dining', rangeSpendMinor: 600_000, recentSpendMinor: 600_000, ruleIds: [], unseenRuleShare: 0 },
  ],
  hasOtherCurrencies: false,
  hasLockedSpend: false,
};

it('updates the result, explains clamping and resets', () => {
  render(<WhatIfSimulator basis={basis} />);
  expect(screen.getAllByText('30')).toHaveLength(2);

  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  const input = screen.getByRole('spinbutton', { name: /Dining/ });
  fireEvent.change(input, { target: { value: '50' } });
  expect(screen.getByText('60')).toBeInTheDocument();
  expect(screen.getByText('30 days longer')).toBeInTheDocument();
  expect(screen.getByText('2026-07-29')).toBeInTheDocument();

  fireEvent.change(input, { target: { value: '150' } });
  expect(screen.getByText(/counts as 100%/)).toBeInTheDocument();
  expect(screen.getByText('no net spending')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
  expect(screen.getAllByText('30')).toHaveLength(2);
  expect(screen.getAllByText('No change')).toHaveLength(2);
});
