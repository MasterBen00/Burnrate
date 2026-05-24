/**
 * App-wide limits and budgets. Tuned by hand, documented in docs/exports/AI_EXPORT_SPEC.md
 * and docs/performance/BUDGETS.md.
 */
export const limits = {
  // Token budgets per LLM target model.
  // Soft = start collapsing sections. Hard = switch to chunked output.
  // Numbers reflect each model's real context window with headroom reserved
  // for the user's prompt and the model's response.
  tokenBudgets: {
    'claude-sonnet-4':  { soft: 60_000,  hard: 180_000 },
    'claude-opus-4':    { soft: 200_000, hard: 900_000 },
    'gpt-5':            { soft: 100_000, hard: 350_000 },
    'gpt-5-mini':       { soft: 80_000,  hard: 350_000 },
    'gemini-2.5-pro':   { soft: 200_000, hard: 900_000 },
    'gemini-2.5-flash': { soft: 150_000, hard: 900_000 },
    'llama-4':          { soft: 70_000,  hard: 220_000 },
    'deepseek-v3':      { soft: 40_000,  hard: 110_000 },
    'qwen3':            { soft: 40_000,  hard: 110_000 },
    'mistral-large-2':  { soft: 40_000,  hard: 110_000 },
    generic:            { soft: 30_000,  hard: 90_000 },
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
