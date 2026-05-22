/**
 * App-wide limits and budgets. Tuned by hand, documented in docs/exports/AI_EXPORT_SPEC.md
 * and docs/performance/BUDGETS.md.
 */
export const limits = {
  // Token budgets per LLM target model.
  // Soft = start collapsing sections. Hard = switch to chunked output.
  tokenBudgets: {
    'claude-sonnet': { soft: 60_000, hard: 180_000 },
    'claude-opus-1m': { soft: 200_000, hard: 900_000 },
    'gpt-4o': { soft: 40_000, hard: 110_000 },
    'gemini-1.5': { soft: 200_000, hard: 900_000 },
    generic: { soft: 30_000, hard: 90_000 },
  },

  // Export pipeline.
  export: {
    topTransactionsMax: 10,
    rawTransactionsMaxRows: 2000,
    cashflowMaxPoints: 120,
  },

  // Sync (Phase 2).
  sync: {
    maxAttempts: 5,
    baseBackoffMs: 1000,
    maxBackoffMs: 60_000,
  },

  // Transaction list.
  transactionList: {
    virtualizeAbove: 100,
    pageSize: 50,
  },
} as const;

export type Limits = typeof limits;
