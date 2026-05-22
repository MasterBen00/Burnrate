import { limits } from '@/core/config/limits';

export type ModelTarget = keyof typeof limits.tokenBudgets;

/**
 * Cheap, deterministic token estimate.
 * Conservative: chars / 4. Real tokenization happens model-side.
 */
export function estimateTokens(content: string): number {
  return Math.ceil(content.length / 4);
}

export function withinSoftBudget(estimate: number, model: ModelTarget): boolean {
  return estimate <= limits.tokenBudgets[model].soft;
}

export function withinHardBudget(estimate: number, model: ModelTarget): boolean {
  return estimate <= limits.tokenBudgets[model].hard;
}

export function budgetFor(model: ModelTarget) {
  return limits.tokenBudgets[model];
}
