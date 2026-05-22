import { renderPrompt, type PromptIntent, type PromptSlots, type PromptSnippet } from '@/core/ai/prompts';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { formatMoneyExport, formatDelta } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';

export type { PromptIntent, PromptSnippet };

/**
 * Build slots from the analysis bundle. Pure, deterministic.
 */
function slotsFromBundle(bundle: AnalysisBundle): PromptSlots {
  const m = bundle.current.metrics;
  const net = m.income - m.totalSpend;
  const topCats = bundle.current.categoryBreakdown
    .slice(0, 3)
    .map((c) => `${c.name} ${Math.round(c.percentOfSpend * 100)}%`)
    .join(', ');

  const range_label = `${formatDateOnly(bundle.range.start)} → ${formatDateOnly(bundle.range.end)}`;
  const net_flow_label = `${formatDelta(net, bundle.meta.currency)} (${formatMoneyExport(m.totalSpend, bundle.meta.currency)} out, ${formatMoneyExport(m.income, bundle.meta.currency)} in)`;
  const runway_label =
    m.runwayMonths === null || !Number.isFinite(m.runwayMonths)
      ? 'indefinite (no detected burn)'
      : `${m.runwayMonths.toFixed(1)} months`;

  return {
    range_label,
    net_flow_label,
    runway_label,
    top_categories: topCats || 'none',
    anomaly_count: 0, // Phase 2: real count from AnomalyDetector
  };
}

/**
 * Build the prompt list for an export. The chosen intent appears first; the other two
 * are included as alternates so the user can pick whichever framing fits them.
 */
export function buildPrompts(bundle: AnalysisBundle, intent: PromptIntent): PromptSnippet[] {
  const slots = slotsFromBundle(bundle);
  const order: PromptIntent[] = [intent, ...(['general', 'survival-focus', 'savings-focus'] as PromptIntent[]).filter((i) => i !== intent)];
  return order.map((i) => renderPrompt(i, slots));
}
