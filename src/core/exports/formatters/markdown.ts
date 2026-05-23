import type { AnalysisBundle, AccountSnapshot } from '@/core/exports/analyzers/analysisBundle';
import type { Transaction } from '@/core/domain/transaction';
import { generateTldr } from '@/core/exports/analyzers/tldr';
import { buildPrompts, type PromptIntent } from '@/core/exports/prompt-builders';
import { formatMoneyExport, formatDelta } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';
import { sparkline } from '@/core/ai/sparkline';
import { estimateTokens } from '@/core/ai/token-budget';
import { limits } from '@/core/config/limits';

export type ModelTarget = keyof typeof limits.tokenBudgets;

export type MarkdownOptions = {
  intent: PromptIntent;
  modelTarget: ModelTarget;
  /** When true, the formatter will collapse heavy sections to meet the soft budget. */
  collapseOnOverflow?: boolean;
};

/**
 * Build the canonical AI-ready markdown export.
 *
 * Section order matches docs/exports/AI_EXPORT_SPEC.md exactly:
 *   1. TL;DR
 *   2. Headline Metrics (with prior-period Δ)
 *   3. Accounts Snapshot
 *   4. Category Breakdown
 *   5. Top 10 Transactions
 *   6. Cashflow Timeline (with sparkline)
 *   7. Recurring Detected
 *   8. Anomalies (Phase 2 — placeholder)
 *   9. Behavioral Signals (Phase 3 — placeholder)
 *   10. Raw Transactions (collapsed on overflow first)
 *   11. Pre-built Prompts
 */
export function formatMarkdown(bundle: AnalysisBundle, options: MarkdownOptions): {
  content: string;
  tokenEstimate: number;
  collapsedSections: number[];
} {
  const opts: Required<MarkdownOptions> = {
    intent: options.intent,
    modelTarget: options.modelTarget,
    collapseOnOverflow: options.collapseOnOverflow ?? true,
  };

  const sectionBuilders: { num: number; build: () => string }[] = [
    { num: 1, build: () => section1TLDR(bundle) },
    { num: 2, build: () => section2Headline(bundle) },
    { num: 3, build: () => section3Accounts(bundle) },
    { num: 4, build: () => section4Categories(bundle) },
    { num: 5, build: () => section5TopTransactions(bundle) },
    { num: 6, build: () => section6Cashflow(bundle) },
    { num: 7, build: () => section7Recurring(bundle) },
    { num: 8, build: () => section8Anomalies(bundle) },
    { num: 9, build: () => section9Behavioral() },
    { num: 10, build: () => section10RawTransactions(bundle) },
    { num: 11, build: () => section11Prompts(bundle, opts.intent) },
  ];

  const sections = sectionBuilders.map((s) => s.build());
  const collapsedSections: number[] = [];

  const assemble = () => [header(bundle), metadataBlock(bundle, estimateTokens(sections.join('\n\n'))), ...sections].join('\n\n') + '\n';

  let body = assemble();
  const softLimit = limits.tokenBudgets[opts.modelTarget].soft;

  // Single-pass collapse order per AI_EXPORT_SPEC.md: section 10 → 5 → 6 → 4.
  // TL;DR, headline metrics, anomalies are never collapsed.
  if (opts.collapseOnOverflow) {
    const collapseOrder: { num: number; replacement: string }[] = [
      { num: 10, replacement: section10Collapsed(bundle) },
      { num: 5, replacement: section5Collapsed(bundle) },
      { num: 6, replacement: section6Collapsed(bundle) },
      { num: 4, replacement: section4Collapsed(bundle) },
    ];

    for (const c of collapseOrder) {
      if (estimateTokens(body) <= softLimit) break;
      const idx = sectionBuilders.findIndex((s) => s.num === c.num);
      if (idx === -1) continue;
      sections[idx] = c.replacement;
      collapsedSections.push(c.num);
      body = assemble();
    }
  }

  return { content: body, tokenEstimate: estimateTokens(body), collapsedSections };
}

// ---------- Section builders ----------

function header(bundle: AnalysisBundle): string {
  const rangeLabel = `${formatDateOnly(bundle.range.start)} → ${formatDateOnly(bundle.range.end)}`;
  return `# Burnrate Export · ${rangeLabel} · ${bundle.meta.generatedAt}`;
}

function metadataBlock(bundle: AnalysisBundle, tokenEstimate: number): string {
  return `> **Schema:** ${bundle.meta.schemaVersion}  ·  **Currency:** ${bundle.meta.currency}  ·  **Timezone:** ${bundle.meta.timezone}  ·  **Transactions:** ${bundle.meta.transactionCount}  ·  **Token estimate:** ~${tokenEstimate.toLocaleString('en-US')}`;
}

function section1TLDR(bundle: AnalysisBundle): string {
  return `## 1. TL;DR\n\n${generateTldr(bundle)}`;
}

function section2Headline(bundle: AnalysisBundle): string {
  const m = bundle.current.metrics;
  const p = bundle.prior?.metrics ?? null;
  const cur = bundle.meta.currency;

  const rows: [string, string, string, string][] = [
    ['Daily burn (avg)', formatMoneyExport(m.dailyBurn, cur), p ? formatMoneyExport(p.dailyBurn, cur) : '—', deltaPct(m.dailyBurn, p?.dailyBurn)],
    ['Monthly burn', formatMoneyExport(m.monthlyBurn, cur), p ? formatMoneyExport(p.monthlyBurn, cur) : '—', deltaPct(m.monthlyBurn, p?.monthlyBurn)],
    ['Runway (months)', months(m.runwayMonths), p ? months(p.runwayMonths) : '—', deltaPctNullable(m.runwayMonths, p?.runwayMonths ?? null)],
    ['Savings rate', pct(m.savingsRate), p ? pct(p.savingsRate) : '—', deltaPp(m.savingsRate, p?.savingsRate ?? null)],
    ['Discretionary %', pct(m.discretionaryRatio), p ? pct(p.discretionaryRatio) : '—', deltaPp(m.discretionaryRatio, p?.discretionaryRatio ?? null)],
    ['Mandatory %', pct(m.mandatoryRatio), p ? pct(p.mandatoryRatio) : '—', deltaPp(m.mandatoryRatio, p?.mandatoryRatio ?? null)],
    ['Recurring % of spend', pct(m.recurringRatio), p ? pct(p.recurringRatio) : '—', deltaPp(m.recurringRatio, p?.recurringRatio ?? null)],
  ];

  return [
    '## 2. Headline Metrics',
    '',
    '| Metric | This Period | Prior Period | Δ |',
    '|---|---:|---:|---:|',
    ...rows.map((r) => `| ${r[0]} | ${r[1]} | ${r[2]} | ${r[3]} |`),
  ].join('\n');
}

function section3Accounts(bundle: AnalysisBundle): string {
  if (bundle.accountsSnapshot.length === 0) {
    return '## 3. Accounts Snapshot\n\n_No active accounts._';
  }
  const rows = bundle.accountsSnapshot.map(
    (a: AccountSnapshot) =>
      `| ${a.name} | ${a.type} | ${formatMoneyExport(a.balance, a.currency)} | ${formatDelta(a.deltaInRange, a.currency)} |`,
  );
  return [
    '## 3. Accounts Snapshot',
    '',
    '| Account | Type | Balance | Δ this period |',
    '|---|---|---:|---:|',
    ...rows,
  ].join('\n');
}

function section4Categories(bundle: AnalysisBundle): string {
  const items = bundle.current.categoryBreakdown.slice(0, 10);
  if (items.length === 0) {
    return '## 4. Category Breakdown\n\n_No spend in this period._';
  }
  return [
    '## 4. Category Breakdown (top 10)',
    '',
    '| Category | Spend | % | Nature |',
    '|---|---:|---:|---|',
    ...items.map(
      (c) =>
        `| ${c.name} | ${formatMoneyExport(c.total, bundle.meta.currency)} | ${Math.round(c.percentOfSpend * 100)}% | ${c.nature} |`,
    ),
  ].join('\n');
}

function section4Collapsed(bundle: AnalysisBundle): string {
  const items = bundle.current.categoryBreakdown.slice(0, 5);
  return [
    '## 4. Category Breakdown (top 5 — collapsed)',
    '',
    '> Section truncated for token budget. See JSON export for the full list.',
    '',
    '| Category | Spend | % | Nature |',
    '|---|---:|---:|---|',
    ...items.map(
      (c) =>
        `| ${c.name} | ${formatMoneyExport(c.total, bundle.meta.currency)} | ${Math.round(c.percentOfSpend * 100)}% | ${c.nature} |`,
    ),
  ].join('\n');
}

function section5TopTransactions(bundle: AnalysisBundle): string {
  const items = bundle.current.topTransactions;
  if (items.length === 0) {
    return '## 5. Top 10 Transactions\n\n_No transactions in this period._';
  }
  return [
    '## 5. Top 10 Transactions',
    '',
    '| Date | Amount | Category | Account | Note |',
    '|---|---:|---|---|---|',
    ...items.map((t) => txRow(t, bundle)),
  ].join('\n');
}

function section5Collapsed(bundle: AnalysisBundle): string {
  return [
    '## 5. Top 10 Transactions',
    '',
    `> ${bundle.current.topTransactions.length} transaction(s). Section collapsed for token budget; see JSON export for full detail.`,
  ].join('\n');
}

function section6Cashflow(bundle: AnalysisBundle): string {
  const { unit, points } = bundle.current.cashflow;
  if (points.length === 0) {
    return '## 6. Cashflow Timeline\n\n_No activity in this period._';
  }
  const lines = ['## 6. Cashflow Timeline (' + unit + ')', '', '```'];
  const header = unit === 'day' ? 'Date' : unit === 'week' ? 'Week start' : 'Month';
  lines.push(`${header.padEnd(12)} ${pad('In', 10)} ${pad('Out', 10)} ${pad('Net', 10)} ${pad('Cumulative', 12)}`);
  for (const p of points) {
    lines.push(
      `${p.date.padEnd(12)} ${pad(intStr(p.in), 10)} ${pad(intStr(p.out), 10)} ${pad(intStr(p.net), 10)} ${pad(intStr(p.cumulative), 12)}`,
    );
  }
  lines.push('```');
  lines.push('');
  lines.push('Sparkline (net):');
  lines.push('');
  lines.push('```');
  lines.push(sparkline(points.map((p) => p.net)));
  lines.push('```');
  return lines.join('\n');
}

function section6Collapsed(bundle: AnalysisBundle): string {
  const { unit, points } = bundle.current.cashflow;
  return [
    `## 6. Cashflow Timeline (${unit})`,
    '',
    `> Section collapsed for token budget. ${points.length} ${unit} point(s); see JSON for detail.`,
    '',
    '```',
    sparkline(points.map((p) => p.net)),
    '```',
  ].join('\n');
}

function section7Recurring(bundle: AnalysisBundle): string {
  if (bundle.recurring.length === 0) {
    return '## 7. Recurring Detected\n\n_No active recurring rules in this period._';
  }

  const rows = bundle.recurring.map((rule) =>
    [
      rule.label.replace(/\|/g, '\\|'),
      rule.cadence,
      recurringDay(rule.dayOfMonth, rule.dayOfWeek, rule.cadence),
      formatMoneyExport(rule.amount, rule.currency),
      formatMoneyExport(rule.monthlyEquivalent, rule.currency),
      String(rule.hits),
      formatMoneyExport(rule.periodTotal, rule.currency),
      formatDelta(rule.variance, rule.currency),
    ].join(' | '),
  );
  const activeCount = bundle.recurring.filter((rule) => rule.pausedAt === null).length;
  const monthlyExpected = bundle.recurring
    .filter((rule) => rule.pausedAt === null)
    .reduce((sum, rule) => sum + rule.monthlyEquivalent, 0);
  const actual = bundle.recurring.reduce((sum, rule) => sum + rule.periodTotal, 0);
  const variance = bundle.recurring.reduce((sum, rule) => sum + rule.variance, 0);

  return [
    '## 7. Recurring Detected',
    '',
    '| Label | Cadence | Day | Amount | Monthly equiv | Hits | Period total | Variance |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
    ...rows.map((row) => `| ${row} |`),
    '',
    `> ${activeCount} active rule(s) · ${formatMoneyExport(monthlyExpected, bundle.meta.currency)} / month expected · ${formatMoneyExport(actual, bundle.meta.currency)} actual this period (${formatDelta(variance, bundle.meta.currency)}).`,
  ].join('\n');
}
function section8Anomalies(bundle: AnalysisBundle): string {
  if (bundle.anomalies.length === 0) {
    return '## 8. Anomalies\n\n_No anomalies detected._';
  }
  const rows = bundle.anomalies.map((a) => {
    const dateOnly = formatDateOnly(a.date);
    const amt = formatMoneyExport(a.amount, a.currency);
    const cat = a.category ?? 'uncategorized';
    const note = a.note ? a.note.replace(/\|/g, '/') : '—';
    const tag = a.reason === 'spike' ? 'spike' : 'unfamiliar';
    return `| ${dateOnly} | ${tag} | ${amt} | ${cat} | ${note} | ${a.detail} |`;
  });
  return [
    '## 8. Anomalies',
    '',
    '| Date | Type | Amount | Category | Note | Detail |',
    '|---|---|---:|---|---|---|',
    ...rows,
  ].join('\n');
}
function section9Behavioral(): string {
  return '## 9. Behavioral Signals\n\n_No findings in this period._ _(MVP — behavioral analyzers ship Phase 3.)_';
}

function section10RawTransactions(bundle: AnalysisBundle): string {
  if (bundle.rawTransactions.length === 0) {
    return '## 10. Raw Transactions\n\n_No transactions in this period._';
  }
  const lines = [
    '## 10. Raw Transactions',
    '',
    '```',
    'date|time|amount|currency|kind|category|account|note|tags',
    ...bundle.rawTransactions.map((t) => rawRow(t, bundle)),
    '```',
  ];
  return lines.join('\n');
}

function section10Collapsed(bundle: AnalysisBundle): string {
  return [
    '## 10. Raw Transactions',
    '',
    `> Section collapsed for token budget. ${bundle.rawTransactions.length} transaction(s) in range. Switch to a higher-context model or download the JSON export to see all rows.`,
  ].join('\n');
}

function section11Prompts(bundle: AnalysisBundle, intent: PromptIntent): string {
  const prompts = buildPrompts(bundle, intent);
  const lines = ['## 11. Pre-built Prompts', ''];
  for (const p of prompts) {
    lines.push(`> **${p.title}**`);
    for (const ln of p.body.split('\n')) lines.push(`> ${ln}`);
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

// ---------- Row helpers ----------

function tagsSuffix(bundle: AnalysisBundle, txId: string): string {
  const tags = bundle.tagsByTransactionId[txId] ?? [];
  if (tags.length === 0) return '';
  return ' ' + tags.map((t) => `#${t.replace(/\s+/g, '_')}`).join(' ');
}

function txRow(t: Transaction, bundle: AnalysisBundle): string {
  const note = (t.note ?? '').replace(/\|/g, '\\|');
  const tagPart = tagsSuffix(bundle, t.id);
  const noteCell = (note + tagPart).trim() || '—';
  return `| ${formatDateOnly(t.occurredAt)} | ${formatMoneyExport(t.amount, t.currency)} | ${nameFor(t.categoryId, bundle, 'categories')} | ${nameFor(t.accountId, bundle, 'accounts')} | ${noteCell} |`;
}

function rawRow(t: Transaction, bundle: AnalysisBundle): string {
  const date = t.occurredAt.slice(0, 10);
  const time = t.occurredAt.slice(11, 16);
  const category = nameFor(t.categoryId, bundle, 'categories');
  const account = nameFor(t.accountId, bundle, 'accounts');
  const note = (t.note ?? '').replace(/[|\n]/g, ' ');
  const tags = (bundle.tagsByTransactionId[t.id] ?? []).join(',');
  return `${date}|${time}|${t.amount}|${t.currency}|${t.kind}|${category}|${account}|${note}|${tags}`;
}

function nameFor(id: string | null, bundle: AnalysisBundle, kind: 'categories' | 'accounts'): string {
  if (!id) return '—';
  if (kind === 'accounts') {
    return bundle.accountsSnapshot.find((a) => a.id === id)?.name ?? '—';
  }
  return bundle.current.categoryBreakdown.find((c) => c.categoryId === id)?.name ?? '—';
}

// ---------- Number helpers (deterministic, en-US) ----------

function pct(v: number | null): string {
  if (v === null) return '—';
  return `${Math.round(v * 100)}%`;
}

function months(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '∞';
  return v.toFixed(1);
}

function intStr(n: number): string {
  return n.toLocaleString('en-US');
}

function pad(s: string, n: number): string {
  return s.length >= n ? s : s + ' '.repeat(n - s.length);
}

function recurringDay(dayOfMonth: number | null, dayOfWeek: number | null, cadence: string): string {
  if (cadence === 'weekly' && dayOfWeek !== null) {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek] ?? '—';
  }
  if ((cadence === 'monthly' || cadence === 'yearly') && dayOfMonth !== null) {
    return String(dayOfMonth);
  }
  return '—';
}

function deltaPct(curr: number, prior?: number | null): string {
  if (prior === undefined || prior === null) return '—';
  if (prior === 0) return curr === 0 ? '0%' : '—';
  const pct = Math.round(((curr - prior) / Math.abs(prior)) * 100);
  return `${pct > 0 ? '+' : ''}${pct}%`;
}

function deltaPctNullable(curr: number | null, prior: number | null): string {
  if (curr === null || prior === null) return '—';
  return deltaPct(curr, prior);
}

function deltaPp(curr: number | null, prior: number | null): string {
  if (curr === null || prior === null) return '—';
  const pp = Math.round((curr - prior) * 100);
  return `${pp > 0 ? '+' : ''}${pp}pp`;
}
