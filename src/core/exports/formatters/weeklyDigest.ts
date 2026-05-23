import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import type { Transaction } from '@/core/domain/transaction';
import type { CategoryBreakdownItem } from '@/core/analytics/metrics/categoryBreakdown';
import type { DashboardMetrics } from '@/core/analytics/pipelines/dashboardPipeline';
import { formatMoneyExport } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';
import { sparkline } from '@/core/ai/sparkline';
import { estimateTokens } from '@/core/ai/token-budget';

/**
 * Compact weekly digest formatter — designed for the user to paste into their
 * AI of choice for a "what happened this week?" review. Smaller than the full
 * markdown export; comparison-first.
 */
export function formatWeeklyDigest(bundle: AnalysisBundle): {
  content: string;
  tokenEstimate: number;
} {
  const sections = [
    header(bundle),
    tldr(bundle),
    runwaySection(bundle),
    spendByCategory(bundle),
    anomalies(bundle),
    recurringSection(bundle),
    cashflowMini(bundle),
    askAi(bundle),
  ];
  const content = sections.filter(Boolean).join('\n\n') + '\n';
  return { content, tokenEstimate: estimateTokens(content) };
}

function header(bundle: AnalysisBundle): string {
  const range = `${formatDateOnly(bundle.range.start)} → ${formatDateOnly(bundle.range.end)}`;
  return `# Burnrate weekly digest · ${range}\n\n> Currency: ${bundle.meta.currency} · Transactions: ${bundle.meta.transactionCount}`;
}

function tldr(bundle: AnalysisBundle): string {
  const m = bundle.current.metrics;
  const p = bundle.prior?.metrics ?? null;
  const cur = bundle.meta.currency;

  const lines: string[] = ['## TL;DR', ''];
  const spendDelta = p ? deltaSignedPct(m.totalSpend, p.totalSpend) : null;
  const burnDelta = p ? deltaSignedPct(m.dailyBurn, p.dailyBurn) : null;

  if (m.totalSpend === 0 && m.income === 0) {
    lines.push('- No activity logged this week.');
    return lines.join('\n');
  }

  lines.push(`- Total spend: **${formatMoneyExport(m.totalSpend, cur)}**${spendDelta ? ` (${spendDelta} vs prior week)` : ''}.`);
  lines.push(`- Daily burn average: **${formatMoneyExport(m.dailyBurn, cur)}**${burnDelta ? ` (${burnDelta} vs prior week)` : ''}.`);
  if (m.income > 0) {
    lines.push(`- Income recorded: **${formatMoneyExport(m.income, cur)}**.`);
  }
  return lines.join('\n');
}

function runwaySection(bundle: AnalysisBundle): string {
  const m = bundle.current.metrics;
  const p = bundle.prior?.metrics ?? null;

  const curDays = monthsToDaysLabel(m.runwayMonths);
  const priorDays = p ? monthsToDaysLabel(p.runwayMonths) : '—';
  const change = runwayChange(m.runwayMonths, p?.runwayMonths ?? null);

  return ['## Runway', '', `- Current: **${curDays}**`, `- Prior week: ${priorDays}`, `- Change: ${change}`].join('\n');
}

function spendByCategory(bundle: AnalysisBundle): string {
  const cur = bundle.current.categoryBreakdown.slice(0, 5);
  if (cur.length === 0) return '## Spend by category\n\n_No spend this week._';
  const priorByCategory = new Map<string, CategoryBreakdownItem>(
    (bundle.prior?.categoryBreakdown ?? []).map((c) => [c.categoryId ?? c.name, c]),
  );
  const rows = cur.map((c) => {
    const key = c.categoryId ?? c.name;
    const prior = priorByCategory.get(key)?.total ?? null;
    const delta = prior !== null ? deltaSignedPct(c.total, prior) : '—';
    return `| ${escapeCell(c.name)} | ${formatMoneyExport(c.total, bundle.meta.currency)} | ${Math.round(c.percentOfSpend * 100)}% | ${delta} |`;
  });
  return [
    '## Spend by category (top 5)',
    '',
    '| Category | This week | Share | Δ vs prior |',
    '|---|---:|---:|---:|',
    ...rows,
  ].join('\n');
}

function anomalies(bundle: AnalysisBundle): string {
  const top = bundle.current.topTransactions.slice(0, 5);
  if (top.length === 0) return '';

  const max = top[0]?.amount ?? 0;
  const avg = top.reduce((s, t) => s + t.amount, 0) / top.length;
  const flagged = top.filter((t) => t.amount >= avg * 1.5 || t.amount === max);
  if (flagged.length === 0) return '';

  return [
    '## Notable transactions',
    '',
    '| Date | Amount | Category | Note |',
    '|---|---:|---|---|',
    ...flagged.slice(0, 5).map((t) => txRow(t, bundle)),
  ].join('\n');
}

function recurringSection(bundle: AnalysisBundle): string {
  const fired = bundle.recurring.filter((r) => r.hits > 0);
  if (fired.length === 0) return '';
  return [
    '## Recurring activity this week',
    '',
    ...fired.map(
      (r) =>
        `- **${r.label}** · ${r.cadence} · ${r.hits} fire(s) · ${formatMoneyExport(r.periodTotal, r.currency)}`,
    ),
  ].join('\n');
}

function cashflowMini(bundle: AnalysisBundle): string {
  const points = bundle.current.cashflow.points;
  if (points.length === 0) return '';
  return [
    '## Daily net flow',
    '',
    '```',
    sparkline(points.map((p) => p.net)),
    '```',
    `(min ${formatMoneyExport(Math.min(...points.map((p) => p.net)), bundle.meta.currency)}, max ${formatMoneyExport(Math.max(...points.map((p) => p.net)), bundle.meta.currency)})`,
  ].join('\n');
}

function askAi(bundle: AnalysisBundle): string {
  const cur = bundle.meta.currency;
  const m = bundle.current.metrics;
  return [
    '## Ask your AI',
    '',
    '> Paste this digest plus the prompt below into Claude, GPT, or your model of choice.',
    '',
    '```',
    `Here is my weekly Burnrate digest (currency: ${cur}).`,
    `My total spend was ${formatMoneyExport(m.totalSpend, cur)} and daily burn averaged ${formatMoneyExport(m.dailyBurn, cur)}.`,
    'Tell me:',
    '1) Where did I overspend vs prior week and is it sustainable for my runway?',
    '2) Three concrete cuts I could make next week without lifestyle pain.',
    '3) One question I should ask myself before next Friday.',
    '```',
  ].join('\n');
}

// ---------- helpers ----------

function txRow(t: Transaction, bundle: AnalysisBundle): string {
  const category =
    t.categoryId !== null
      ? bundle.current.categoryBreakdown.find((c) => c.categoryId === t.categoryId)?.name ?? '—'
      : '—';
  const note = (t.note ?? '').replace(/\|/g, '\\|').slice(0, 60);
  return `| ${formatDateOnly(t.occurredAt)} | ${formatMoneyExport(t.amount, t.currency)} | ${escapeCell(category)} | ${note} |`;
}

function escapeCell(s: string): string {
  return s.replace(/\|/g, '\\|');
}

function deltaSignedPct(curr: number, prior: number): string {
  if (prior === 0) return curr === 0 ? '0%' : 'new';
  const pct = Math.round(((curr - prior) / Math.abs(prior)) * 100);
  return `${pct > 0 ? '+' : ''}${pct}%`;
}

function monthsToDaysLabel(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '∞ (no burn)';
  const days = Math.max(0, Math.round(v * 30));
  return `${days} days`;
}

function runwayChange(curr: number | null, prior: number | null): string {
  if (curr === null || !Number.isFinite(curr) || prior === null || !Number.isFinite(prior)) return '—';
  const curDays = Math.round(curr * 30);
  const priorDays = Math.round(prior * 30);
  const diff = curDays - priorDays;
  if (diff === 0) return 'unchanged';
  return `${diff > 0 ? '+' : ''}${diff} days`;
}
