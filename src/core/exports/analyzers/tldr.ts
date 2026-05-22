import type { AnalysisBundle } from './analysisBundle';
import { formatMoneyExport } from '@/core/lib/money';

/**
 * Deterministic, rule-based TL;DR paragraph generator. No LLM, ever.
 * Keeps the export's opening summary truthful by construction — it can only
 * cite numbers the analyzer already computed.
 */
export function generateTldr(bundle: AnalysisBundle): string {
  const { current, prior, meta } = bundle;
  const m = current.metrics;

  if (meta.transactionCount === 0) {
    return 'No transactions in this period.';
  }

  const net = m.income - m.totalSpend;
  const netDir = net >= 0 ? 'positive' : 'negative';
  const netAbs = Math.abs(net);

  let burnLine: string;
  if (prior) {
    const pm = prior.metrics;
    const pct = pm.monthlyBurn === 0 ? null : Math.round(((m.monthlyBurn - pm.monthlyBurn) / pm.monthlyBurn) * 100);
    if (pct === null) {
      burnLine = `Monthly burn ${formatMoneyExport(m.monthlyBurn, meta.currency)}.`;
    } else if (pct === 0) {
      burnLine = `Monthly burn ${formatMoneyExport(m.monthlyBurn, meta.currency)}, flat vs prior period.`;
    } else {
      const sign = pct > 0 ? '+' : '';
      burnLine = `Monthly burn ${formatMoneyExport(m.monthlyBurn, meta.currency)} (${sign}${pct}% vs prior period).`;
    }
  } else {
    burnLine = `Monthly burn ${formatMoneyExport(m.monthlyBurn, meta.currency)}.`;
  }

  let runwayLine: string;
  if (m.runwayMonths === null || !Number.isFinite(m.runwayMonths)) {
    runwayLine = 'Runway is indefinite at the current pace.';
  } else if (m.runwayMonths < 2) {
    runwayLine = `Runway is ${m.runwayMonths.toFixed(1)} months — critical.`;
  } else if (m.runwayMonths < 4) {
    runwayLine = `Runway is ${m.runwayMonths.toFixed(1)} months — tight.`;
  } else if (m.runwayMonths < 8) {
    runwayLine = `Runway is ${m.runwayMonths.toFixed(1)} months — healthy.`;
  } else {
    runwayLine = `Runway is ${m.runwayMonths.toFixed(1)} months — comfortable.`;
  }

  let discretionaryLine = '';
  if (m.discretionaryRatio !== null) {
    const pct = Math.round(m.discretionaryRatio * 100);
    if (m.discretionaryRatio >= 0.45) discretionaryLine = ` Discretionary share is ${pct}% — elevated.`;
    else if (m.discretionaryRatio <= 0.2) discretionaryLine = ` Discretionary share is a lean ${pct}%.`;
    else discretionaryLine = ` Discretionary share sits at ${pct}%.`;
  }

  return [
    `Net cashflow for the period is ${netDir} ${formatMoneyExport(netAbs, meta.currency)}.`,
    burnLine,
    `${runwayLine}${discretionaryLine}`,
  ].join(' ');
}
