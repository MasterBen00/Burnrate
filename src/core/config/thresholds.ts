/**
 * Analyzer thresholds. Tunable via this single file so analyzer behavior is reviewable in one place.
 */
export const thresholds = {
  anomaly: {
    // Standard deviations above category rolling mean to flag as anomalous.
    zScore: 2.0,
    // Minimum prior samples in the category before we'll flag anything (statistical confidence).
    minSamples: 5,
    // Rolling window for the baseline (days).
    baselineWindowDays: 90,
  },

  recurring: {
    // Minimum occurrences before a pattern is considered recurring.
    minOccurrences: 3,
    // Tolerance for cadence drift (±days).
    cadenceTolerance: {
      daily: 0,
      weekly: 1,
      monthly: 2,
      yearly: 7,
    },
    // Amount tolerance (±percent) before we consider amounts inconsistent.
    amountTolerancePct: 5,
  },

  waste: {
    // Small repeated charges aggregated above this monthly total trigger a hint.
    smallChargeMonthlyTotal: 1000, // minor units
    // Duplicate-merchant on same day with same amount triggers a hint.
    duplicateSameDay: true,
  },

  // Default category nature mapping for the seed categories.
  // Categories themselves carry the actual nature; this only seeds the defaults.
  defaultMandatoryCategories: ['Rent', 'Utilities', 'Groceries', 'Medicine', 'Debt Payment'],
  defaultDiscretionaryCategories: ['Entertainment', 'Dining Out', 'Shopping', 'Subscriptions', 'Coffee'],
} as const;

export type Thresholds = typeof thresholds;
