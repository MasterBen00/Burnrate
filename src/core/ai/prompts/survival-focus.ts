import type { PromptSlots } from './index';

export const survivalFocusTemplate = {
  id: 'survival-focus',
  intent: 'survival-focus' as const,
  title: 'Prompt B — Survival focus',
  version: 1,
  description: 'Runway-extension advice. Specific cuts, no fluff.',
  render(slots: PromptSlots): string {
    return [
      'You are a candid financial advisor. Read the Burnrate export above.',
      '',
      `Current runway: ${slots.runway_label}. Net flow: ${slots.net_flow_label}.`,
      '',
      'Your task:',
      `1. Given the current runway, identify the three categories from "${slots.top_categories}" with the most reducible discretionary spend.`,
      '2. For each, propose a concrete monthly cut amount (in the export\'s currency) that is realistic — not aspirational.',
      '3. Compute the new runway if those cuts are applied.',
      '4. Identify one mandatory category that I should NOT touch even under pressure, and explain why.',
      '',
      'Do not invent transactions. Reference only what appears in the export. If a category is too thin to advise on, say so.',
    ].join('\n');
  },
};
