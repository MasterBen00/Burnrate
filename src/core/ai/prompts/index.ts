/**
 * Prompt template registry. Each template is a small TS module that renders to
 * a final string given a slot bundle. Versioned by an integer that bumps on
 * material changes (mirrors PROMPT_TEMPLATES.md).
 *
 * Templates are TS strings rather than `.md` files to avoid coupling to a custom
 * file loader; the spec's "templates live as markdown files" convention can be
 * adopted later if there's a real authoring need.
 */

export type PromptIntent =
  | 'general'
  | 'survival-focus'
  | 'savings-focus'
  | 'subscription-audit'
  | 'month-comparison';

export type PromptSlots = {
  range_label: string;
  net_flow_label: string;
  runway_label: string;
  top_categories: string;
  anomaly_count: number;
};

export type PromptSnippet = {
  id: PromptIntent | string;
  title: string;
  body: string;
  version: number;
};

import { generalAnalysisTemplate } from './general-analysis';
import { survivalFocusTemplate } from './survival-focus';
import { savingsFocusTemplate } from './savings-focus';
import { subscriptionAuditTemplate } from './subscription-audit';
import { monthComparisonTemplate } from './month-comparison';

export const PROMPT_TEMPLATES = {
  general:              generalAnalysisTemplate,
  'survival-focus':     survivalFocusTemplate,
  'savings-focus':      savingsFocusTemplate,
  'subscription-audit': subscriptionAuditTemplate,
  'month-comparison':   monthComparisonTemplate,
} as const;

export function renderPrompt(intent: PromptIntent, slots: PromptSlots): PromptSnippet {
  const tmpl = PROMPT_TEMPLATES[intent];
  return {
    id: tmpl.id,
    title: tmpl.title,
    body: tmpl.render(slots),
    version: tmpl.version,
  };
}
