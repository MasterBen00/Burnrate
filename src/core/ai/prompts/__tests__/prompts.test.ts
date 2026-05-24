import { describe, expect, it } from 'vitest';
import { PROMPT_TEMPLATES, renderPrompt, type PromptIntent, type PromptSlots } from '../index';

const slots: PromptSlots = {
  range_label: '2026-05-01 → 2026-05-31',
  net_flow_label: '-12,400 BDT',
  runway_label: '47 days',
  top_categories: 'Food, Transport, Rent',
  anomaly_count: 0,
};

const allIntents: PromptIntent[] = [
  'general',
  'survival-focus',
  'savings-focus',
  'subscription-audit',
  'month-comparison',
];

describe('prompt templates registry', () => {
  it('registers a template for every PromptIntent', () => {
    for (const intent of allIntents) {
      expect(PROMPT_TEMPLATES[intent], `missing template for ${intent}`).toBeDefined();
    }
  });

  it('each template has a positive integer version', () => {
    for (const intent of allIntents) {
      const tmpl = PROMPT_TEMPLATES[intent];
      expect(Number.isInteger(tmpl.version)).toBe(true);
      expect(tmpl.version).toBeGreaterThanOrEqual(1);
    }
  });

  it('render is deterministic given identical slots', () => {
    for (const intent of allIntents) {
      const a = renderPrompt(intent, slots).body;
      const b = renderPrompt(intent, slots).body;
      expect(a).toBe(b);
    }
  });
});

describe('prompt templates content rules', () => {
  it.each(allIntents)('%s embeds the slot values', (intent) => {
    const body = renderPrompt(intent, slots).body;
    expect(body).toContain(slots.range_label);
    if (intent !== 'subscription-audit') {
      expect(body).toContain(slots.runway_label);
    }
    expect(body).toContain(slots.top_categories);
  });

  it.each(allIntents)('%s includes a grounding rule against invention', (intent) => {
    const body = renderPrompt(intent, slots).body.toLowerCase();
    expect(body).toMatch(/do not invent|not in the export|do not.*figures/);
  });

  it.each(allIntents)('%s ends with a "Reply in this shape" output schema', (intent) => {
    const body = renderPrompt(intent, slots).body;
    expect(body).toMatch(/Reply in this shape:/);
  });

  it.each(allIntents)('%s references at least one export section by number', (intent) => {
    const body = renderPrompt(intent, slots).body;
    expect(body).toMatch(/section\s*\d/i);
  });
});

describe('rewritten templates bump version', () => {
  it('general-analysis is at version 2', () => {
    expect(PROMPT_TEMPLATES['general'].version).toBe(2);
  });
  it('survival-focus is at version 2', () => {
    expect(PROMPT_TEMPLATES['survival-focus'].version).toBe(2);
  });
  it('savings-focus is at version 2', () => {
    expect(PROMPT_TEMPLATES['savings-focus'].version).toBe(2);
  });
});

describe('new intents', () => {
  it('subscription-audit calls out recurring section 7', () => {
    const body = renderPrompt('subscription-audit', slots).body;
    expect(body).toMatch(/section 7/i);
  });

  it('month-comparison handles missing prior-period gracefully', () => {
    const body = renderPrompt('month-comparison', slots).body.toLowerCase();
    expect(body).toMatch(/prior|prior-period|prior period/);
    expect(body).toMatch(/say so|do not invent|stop/);
  });
});
