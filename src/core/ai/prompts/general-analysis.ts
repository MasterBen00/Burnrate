import type { PromptSlots } from './index';

export const generalAnalysisTemplate = {
  id: 'general-analysis',
  intent: 'general' as const,
  title: 'Prompt A — General analysis',
  version: 1,
  description: 'Calm, balanced financial-coach analysis covering everything.',
  render(slots: PromptSlots): string {
    return [
      'You are a calm, practical personal-finance coach. Read the Burnrate export above carefully.',
      '',
      'Context summary:',
      `- Period: ${slots.range_label}`,
      `- Net flow: ${slots.net_flow_label}`,
      `- Runway: ${slots.runway_label}`,
      `- Top categories: ${slots.top_categories}`,
      '',
      'Your task:',
      '1. Confirm the headline numbers match what you see in the data.',
      '2. Identify the three most useful observations for a thoughtful person to act on.',
      '3. Give one concrete behavior change that would meaningfully improve runway over the next 30 days.',
      '4. End with a short paragraph on emotional posture — encouragement or honest concern, calibrated to the data.',
      '',
      'Be specific. Use the currency shown in the export. Do not hedge or generalize; the data is in front of you.',
    ].join('\n');
  },
};
