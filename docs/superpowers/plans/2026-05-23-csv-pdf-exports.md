# CSV & PDF Export Formatters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add `csv`, `pdf-report`, and `pdf-summary` export formats to the Burnrate export pipeline, wired through the existing `/exports` UI.

**Architecture:** Three new formatters plug into `RangeExporter`. `ExportArtifact` gains `mimeType: string`. `runRangeExporter` becomes `async` (required for `@react-pdf/renderer`'s `pdf().toBuffer()`). PDF bytes are base64-encoded in `content: string` so they cross the Next.js server-action JSON boundary. CSV is text and works with the existing field. UI hides AI-specific controls (model target, intent) for non-AI formats.

**Tech Stack:** `@react-pdf/renderer` (new install) · Vitest · existing `AnalysisBundle` pipeline · existing Zod/Drizzle stack.

**IMPORTANT:** Do NOT commit or push. User handles all git operations manually.

---

## File map

| File | Action |
|---|---|
| `next.config.ts` | modify — add `serverExternalPackages` |
| `src/core/exports/exporters/RangeExporter.ts` | modify — expand `ExportFormat`, add `mimeType` to `ExportArtifact`, make async, add csv/pdf cases |
| `src/core/exports/formatters/csv.ts` | **create** — pure sync CSV formatter |
| `src/core/exports/formatters/__tests__/csv.test.ts` | **create** — unit tests |
| `src/core/exports/pdf/styles.ts` | **create** — shared `StyleSheet` |
| `src/core/exports/pdf/ReportDocument.tsx` | **create** — full 11-section PDF |
| `src/core/exports/pdf/SummaryDocument.tsx` | **create** — 1–2 page summary card |
| `src/core/exports/formatters/pdf.tsx` | **create** — async dispatcher → `pdf().toBuffer()` |
| `src/features/exports/dto.ts` | modify — expand `ExportFormatSchema`, add `FORMAT_LABELS` |
| `src/features/exports/actions.ts` | modify — `await runRangeExporter(...)` |
| `src/features/exports/components/client/ExportForm.tsx` | modify — new format options, hide AI fields |
| `src/features/exports/components/client/ExportPreview.tsx` | modify — PDF download card, unified download |

---

## Task 1: Install dependency + expand types

**Files:**
- Modify: `next.config.ts`
- Modify: `src/core/exports/exporters/RangeExporter.ts`
- Modify: `src/features/exports/dto.ts`

- [ ] **Step 1: Install `@react-pdf/renderer`**

```bash
npm install @react-pdf/renderer
```

Expected: package added to `node_modules`, `package.json` updated.

- [ ] **Step 2: Add `serverExternalPackages` to `next.config.ts`**

`@react-pdf/renderer` contains native canvas bindings that must run outside the Next.js webpack bundle. Open `next.config.ts` and add the field:

```ts
import type { NextConfig } from 'next';
import withPWA from '@ducanh2912/next-pwa';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  typedRoutes: true,
  serverExternalPackages: ['@react-pdf/renderer'],
};

export default withPWA({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
  register: true,
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  workboxOptions: {
    disableDevLogs: true,
  },
})(nextConfig);
```

- [ ] **Step 3: Expand `ExportFormat` and `ExportArtifact` in `RangeExporter.ts`**

Replace the top of `src/core/exports/exporters/RangeExporter.ts` (lines 1–31):

```ts
import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { DateRange } from '@/core/lib/dates';
import { buildAnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { formatMarkdown, type ModelTarget } from '@/core/exports/formatters/markdown';
import { formatJson } from '@/core/exports/formatters/json';
import type { PromptIntent } from '@/core/ai/prompts';

export type ExportFormat = 'markdown' | 'json' | 'csv' | 'pdf-report' | 'pdf-summary';

export type ExportRequest = {
  range: DateRange;
  format: ExportFormat;
  modelTarget: ModelTarget;
  intent: PromptIntent;
  currency: string;
  timezone: string;
  generatedAt: string;
};

export type ExportArtifact = {
  content: string;        // text (md/json/csv) or base64-encoded bytes (pdf)
  mimeType: string;       // 'text/markdown' | 'application/json' | 'text/csv' | 'application/pdf'
  format: ExportFormat;
  range: DateRange;
  tokenEstimate: number;  // 0 for csv/pdf (not AI-bound)
  sourceHash: string;
  schemaVersion: '1.0.0';
  generatedAt: string;
  collapsedSections: number[];
};

export type ExporterInput = {
  request: ExportRequest;
  transactions: readonly Transaction[];
  accounts: readonly Account[];
  categories: readonly Category[];
};
```

- [ ] **Step 4: Expand `ExportFormatSchema` and add `FORMAT_LABELS` in `dto.ts`**

Replace `src/features/exports/dto.ts`:

```ts
import { z } from 'zod';
import { DateRangeSchema } from '@/core/lib/dates';
import { PeriodPresetSchema } from '@/features/dashboard/dto';

export const ExportFormatSchema = z.enum(['markdown', 'json', 'csv', 'pdf-report', 'pdf-summary']);
export type ExportFormat = z.infer<typeof ExportFormatSchema>;

export const ModelTargetSchema = z.enum(['claude-sonnet', 'claude-opus-1m', 'gpt-4o', 'gemini-1.5', 'generic']);
export type ModelTarget = z.infer<typeof ModelTargetSchema>;

export const PromptIntentSchema = z.enum(['general', 'survival-focus', 'savings-focus']);
export type PromptIntent = z.infer<typeof PromptIntentSchema>;

export const ExportRequestSchema = z.object({
  range: DateRangeSchema,
  format: ExportFormatSchema,
  modelTarget: ModelTargetSchema,
  intent: PromptIntentSchema,
});
export type ExportRequest = z.infer<typeof ExportRequestSchema>;

export const FORMAT_LABELS: Record<ExportFormat, string> = {
  markdown:      'Markdown',
  json:          'JSON',
  csv:           'CSV Spreadsheet',
  'pdf-report':  'PDF Full Report',
  'pdf-summary': 'PDF Summary Card',
};

export const MODEL_LABELS: Record<ModelTarget, string> = {
  'claude-sonnet': 'Claude Sonnet',
  'claude-opus-1m': 'Claude Opus (1M)',
  'gpt-4o': 'GPT-4o',
  'gemini-1.5': 'Gemini 1.5',
  generic: 'Generic',
};

export const INTENT_LABELS: Record<PromptIntent, string> = {
  general: 'General analysis',
  'survival-focus': 'Survival focus',
  'savings-focus': 'Savings focus',
};

export { PeriodPresetSchema };
```

- [ ] **Step 5: Verify TypeScript is happy**

```bash
npx tsc --noEmit
```

Expected: the new `ExportFormat` values appear in both files. Any existing code referencing the old type should still compile (the new values are additive). If there are exhaustiveness errors in the exporter switch, they'll be fixed in Task 7.

---

## Task 2: CSV formatter + tests

**Files:**
- Create: `src/core/exports/formatters/csv.ts`
- Create: `src/core/exports/formatters/__tests__/csv.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/core/exports/formatters/__tests__/csv.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { formatCsv } from '../csv';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import type { Transaction } from '@/core/domain/transaction';

const range = { start: '2026-05-01T00:00:00.000Z', end: '2026-05-31T23:59:59.999Z' };

function tx(overrides: Partial<Transaction> & Pick<Transaction, 'id' | 'occurredAt'>): Transaction {
  return {
    kind: 'expense',
    amount: 142000,
    currency: 'BDT',
    accountId: 'acc-cash',
    toAccountId: null,
    categoryId: 'cat-rent',
    paymentMethod: null,
    note: null,
    location: null,
    receiptRef: null,
    timezone: 'Asia/Dhaka',
    sourceRuleId: null,
    createdAt: '2026-05-01T00:00:00.000Z',
    updatedAt: '2026-05-01T00:00:00.000Z',
    syncStatus: 'synced',
    ...overrides,
  };
}

const BUNDLE: AnalysisBundle = {
  range,
  priorRange: null,
  current: {
    range,
    metrics: {
      dailyBurn: 0, monthlyBurn: 0, totalSpend: 0, income: 0,
      runwayMonths: null, savingsRate: null, discretionaryRatio: null, mandatoryRatio: null,
    },
    cashflow: { unit: 'week', points: [] },
    categoryBreakdown: [
      { categoryId: 'cat-rent', name: 'Rent', total: 142000, percentOfSpend: 1, nature: 'mandatory' },
    ],
    topTransactions: [],
    recent: [],
  },
  prior: null,
  accountsSnapshot: [
    { id: 'acc-cash', name: 'Cash', type: 'cash', currency: 'BDT', balance: 100000, deltaInRange: -142000 },
    { id: 'acc-bkash', name: 'bKash', type: 'bkash', currency: 'BDT', balance: 50000, deltaInRange: 142000 },
  ],
  rawTransactions: [
    tx({ id: 'tx-1', occurredAt: '2026-05-10T12:00:00.000Z' }),
    tx({ id: 'tx-2', occurredAt: '2026-05-20T12:00:00.000Z' }),
  ],
  meta: {
    currency: 'BDT',
    timezone: 'Asia/Dhaka',
    transactionCount: 2,
    schemaVersion: '1.0.0',
    generatedAt: '2026-05-31T00:00:00.000Z',
    sourceHash: 'abc123',
  },
};

describe('formatCsv', () => {
  it('starts with UTF-8 BOM for Excel compatibility', () => {
    const { content } = formatCsv(BUNDLE);
    expect(content.charCodeAt(0)).toBe(0xfeff);
  });

  it('renders headers in correct order', () => {
    const { content } = formatCsv(BUNDLE);
    const lines = content.replace(/^﻿/, '').split('\n');
    expect(lines[0]).toBe('Date,Kind,Amount,Currency,Category,Account,To Account,Note');
  });

  it('includes all raw transactions', () => {
    const { content } = formatCsv(BUNDLE);
    const lines = content.replace(/^﻿/, '').split('\n');
    expect(lines).toHaveLength(3); // header + 2 rows
  });

  it('sorts transactions by date descending', () => {
    const { content } = formatCsv(BUNDLE);
    const lines = content.replace(/^﻿/, '').split('\n');
    expect(lines[1]).toContain('2026-05-20');
    expect(lines[2]).toContain('2026-05-10');
  });

  it('formats amount as major units with 2 decimal places', () => {
    const { content } = formatCsv(BUNDLE);
    expect(content).toContain('1420.00');
  });

  it('resolves category name for expense rows', () => {
    const { content } = formatCsv(BUNDLE);
    expect(content).toContain('Rent');
  });

  it('resolves account name', () => {
    const { content } = formatCsv(BUNDLE);
    expect(content).toContain('Cash');
  });

  it('leaves Category empty and fills To Account for transfer rows', () => {
    const transferBundle: AnalysisBundle = {
      ...BUNDLE,
      rawTransactions: [
        tx({ id: 'tx-t1', occurredAt: '2026-05-15T00:00:00.000Z', kind: 'transfer', categoryId: null, toAccountId: 'acc-bkash' }),
      ],
    };
    const { content } = formatCsv(transferBundle);
    const dataLine = content.replace(/^﻿/, '').split('\n')[1];
    const cols = dataLine.split(',');
    expect(cols[4]).toBe(''); // Category empty
    expect(cols[6]).toBe('bKash'); // To Account filled
  });

  it('wraps values containing commas in double quotes (RFC 4180)', () => {
    const noteBundle: AnalysisBundle = {
      ...BUNDLE,
      rawTransactions: [
        tx({ id: 'tx-c1', occurredAt: '2026-05-05T00:00:00.000Z', note: 'coffee, tea' }),
      ],
    };
    const { content } = formatCsv(noteBundle);
    expect(content).toContain('"coffee, tea"');
  });

  it('is deterministic — same bundle produces byte-equal output', () => {
    expect(formatCsv(BUNDLE).content).toBe(formatCsv(BUNDLE).content);
  });

  it('returns tokenEstimate: 0', () => {
    expect(formatCsv(BUNDLE).tokenEstimate).toBe(0);
  });
});
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npx vitest run src/core/exports/formatters/__tests__/csv.test.ts
```

Expected: FAIL with "Cannot find module '../csv'".

- [ ] **Step 3: Implement `csv.ts`**

Create `src/core/exports/formatters/csv.ts`:

```ts
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { minorUnitDivisor } from '@/core/lib/money';

const BOM = '﻿';
const HEADERS = ['Date', 'Kind', 'Amount', 'Currency', 'Category', 'Account', 'To Account', 'Note'];

function csvCell(v: string): string {
  if (v.includes(',') || v.includes('"') || v.includes('\n')) {
    return '"' + v.replace(/"/g, '""') + '"';
  }
  return v;
}

export function formatCsv(bundle: AnalysisBundle): { content: string; tokenEstimate: 0 } {
  const categoryMap = new Map(
    bundle.current.categoryBreakdown.map((c) => [c.categoryId, c.name]),
  );
  const accountMap = new Map(bundle.accountsSnapshot.map((a) => [a.id, a.name]));

  const sorted = [...bundle.rawTransactions].sort((a, b) => {
    if (b.occurredAt !== a.occurredAt) return b.occurredAt < a.occurredAt ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  const rows: string[] = [HEADERS.map(csvCell).join(',')];

  for (const t of sorted) {
    const divisor = minorUnitDivisor(t.currency);
    const amount = (t.amount / divisor).toFixed(2);
    const category = t.kind === 'transfer' ? '' : (categoryMap.get(t.categoryId ?? '') ?? '');
    const account = accountMap.get(t.accountId) ?? '';
    const toAccount =
      t.kind === 'transfer' && t.toAccountId ? (accountMap.get(t.toAccountId) ?? '') : '';
    const note = t.note ?? '';
    rows.push(
      [t.occurredAt.slice(0, 10), t.kind, amount, t.currency, category, account, toAccount, note]
        .map(csvCell)
        .join(','),
    );
  }

  return { content: BOM + rows.join('\n'), tokenEstimate: 0 };
}
```

- [ ] **Step 4: Run tests — all should pass**

```bash
npx vitest run src/core/exports/formatters/__tests__/csv.test.ts
```

Expected: 10/10 PASS.

- [ ] **Step 5: Run full test suite to check for regressions**

```bash
npx vitest run
```

Expected: all prior tests still pass, 10 new tests added.

---

## Task 3: PDF shared styles

**Files:**
- Create: `src/core/exports/pdf/styles.ts`

No tests for styles — they're visual constants.

- [ ] **Step 1: Create `styles.ts`**

Create `src/core/exports/pdf/styles.ts`:

```ts
import { StyleSheet } from '@react-pdf/renderer';

export const colors = {
  primary: '#1a1a1a',
  muted: '#6b7280',
  border: '#e5e7eb',
  bg: '#f9fafb',
};

export const shared = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 8,
    color: colors.primary,
    padding: 40,
    lineHeight: 1.4,
  },
  h1: {
    fontSize: 18,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 2,
  },
  h2: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    marginBottom: 5,
    marginTop: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: 3,
  },
  paragraph: {
    marginBottom: 6,
    lineHeight: 1.6,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 3,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 3,
  },
  cell: {
    flex: 1,
    paddingHorizontal: 3,
    fontSize: 7.5,
  },
  cellBold: {
    flex: 1,
    paddingHorizontal: 3,
    fontSize: 7.5,
    fontFamily: 'Helvetica-Bold',
  },
  muted: {
    color: colors.muted,
  },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 40,
    right: 40,
    fontSize: 7,
    color: colors.muted,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
```

- [ ] **Step 2: Verify tsc passes**

```bash
npx tsc --noEmit
```

Expected: no errors from `styles.ts`.

---

## Task 4: PDF Report component (`ReportDocument.tsx`)

**Files:**
- Create: `src/core/exports/pdf/ReportDocument.tsx`

No automated tests — react-pdf rendering requires a browser-like environment. Visual correctness verified by generating a PDF in Task 10.

- [ ] **Step 1: Create `ReportDocument.tsx`**

Create `src/core/exports/pdf/ReportDocument.tsx`:

```tsx
import React from 'react';
import { Document, Page, View, Text } from '@react-pdf/renderer';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { shared, colors } from './styles';
import { formatMoneyExport, formatDelta, minorUnitDivisor } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';
import { generateTldr } from '@/core/exports/analyzers/tldr';

type Props = { bundle: AnalysisBundle };

// ---------- Reusable primitives ----------

function H2({ children }: { children: string }) {
  return <Text style={shared.h2}>{children}</Text>;
}

function TableHeaderRow({ cells, widths }: { cells: string[]; widths?: number[] }) {
  return (
    <View style={shared.tableHeaderRow}>
      {cells.map((c, i) => (
        <Text key={i} style={[shared.cellBold, widths ? { flex: widths[i] } : {}]}>
          {c}
        </Text>
      ))}
    </View>
  );
}

function TableRow({ cells, widths }: { cells: string[]; widths?: number[] }) {
  return (
    <View style={shared.tableRow}>
      {cells.map((c, i) => (
        <Text key={i} style={[shared.cell, widths ? { flex: widths[i] } : {}]}>
          {c}
        </Text>
      ))}
    </View>
  );
}

// ---------- Section helpers ----------

function pct(v: number | null): string {
  return v === null ? '—' : `${Math.round(v * 100)}%`;
}

function months(v: number | null): string {
  return v === null || !Number.isFinite(v) ? '∞' : v.toFixed(1) + ' mo';
}

function deltaPct(curr: number, prior: number | null): string {
  if (prior === null || prior === 0) return '—';
  const d = Math.round(((curr - prior) / Math.abs(prior)) * 100);
  return `${d > 0 ? '+' : ''}${d}%`;
}

function categoryName(id: string | null, bundle: AnalysisBundle): string {
  if (!id) return '—';
  return bundle.current.categoryBreakdown.find((c) => c.categoryId === id)?.name ?? '—';
}

function accountName(id: string | null, bundle: AnalysisBundle): string {
  if (!id) return '—';
  return bundle.accountsSnapshot.find((a) => a.id === id)?.name ?? '—';
}

// ---------- Section components ----------

function Cover({ bundle }: Props) {
  const rangeLabel = `${formatDateOnly(bundle.range.start)} → ${formatDateOnly(bundle.range.end)}`;
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={shared.h1}>Burnrate Export</Text>
      <Text style={{ fontSize: 11, marginTop: 3 }}>{rangeLabel}</Text>
      <Text style={[shared.muted, { fontSize: 7, marginTop: 4 }]}>
        {`Generated ${bundle.meta.generatedAt.slice(0, 19).replace('T', ' ')} UTC  ·  Schema ${bundle.meta.schemaVersion}  ·  Hash ${bundle.meta.sourceHash}  ·  ${bundle.meta.transactionCount} transactions`}
      </Text>
    </View>
  );
}

function TldrSection({ bundle }: Props) {
  return (
    <View>
      <H2>1. TL;DR</H2>
      <Text style={shared.paragraph}>{generateTldr(bundle)}</Text>
    </View>
  );
}

function HeadlineSection({ bundle }: Props) {
  const m = bundle.current.metrics;
  const p = bundle.prior?.metrics ?? null;
  const cur = bundle.meta.currency;
  const W = [2, 1, 1, 0.7];
  const rows: string[][] = [
    ['Daily burn (avg)', formatMoneyExport(m.dailyBurn, cur), p ? formatMoneyExport(p.dailyBurn, cur) : '—', deltaPct(m.dailyBurn, p?.dailyBurn ?? null)],
    ['Monthly burn', formatMoneyExport(m.monthlyBurn, cur), p ? formatMoneyExport(p.monthlyBurn, cur) : '—', deltaPct(m.monthlyBurn, p?.monthlyBurn ?? null)],
    ['Runway', months(m.runwayMonths), p ? months(p.runwayMonths) : '—', '—'],
    ['Savings rate', pct(m.savingsRate), p ? pct(p.savingsRate) : '—', '—'],
    ['Discretionary %', pct(m.discretionaryRatio), p ? pct(p.discretionaryRatio) : '—', '—'],
    ['Mandatory %', pct(m.mandatoryRatio), p ? pct(p.mandatoryRatio) : '—', '—'],
  ];
  return (
    <View>
      <H2>2. Headline Metrics</H2>
      <TableHeaderRow cells={['Metric', 'This Period', 'Prior Period', 'Δ']} widths={W} />
      {rows.map((r, i) => <TableRow key={i} cells={r} widths={W} />)}
    </View>
  );
}

function AccountsSection({ bundle }: Props) {
  return (
    <View>
      <H2>3. Accounts Snapshot</H2>
      {bundle.accountsSnapshot.length === 0 ? (
        <Text style={shared.muted}>No active accounts.</Text>
      ) : (
        <>
          <TableHeaderRow cells={['Account', 'Type', 'Balance', 'Δ This Period']} />
          {bundle.accountsSnapshot.map((a) => (
            <TableRow
              key={a.id}
              cells={[a.name, a.type, formatMoneyExport(a.balance, a.currency), formatDelta(a.deltaInRange, a.currency)]}
            />
          ))}
        </>
      )}
    </View>
  );
}

function CategoriesSection({ bundle }: Props) {
  const items = bundle.current.categoryBreakdown.slice(0, 10);
  return (
    <View>
      <H2>4. Category Breakdown (top 10)</H2>
      {items.length === 0 ? (
        <Text style={shared.muted}>No spend in this period.</Text>
      ) : (
        <>
          <TableHeaderRow cells={['Category', 'Spend', '%', 'Nature']} widths={[2, 1, 0.6, 1]} />
          {items.map((c) => (
            <TableRow
              key={c.categoryId}
              cells={[
                c.name,
                formatMoneyExport(c.total, bundle.meta.currency),
                `${Math.round(c.percentOfSpend * 100)}%`,
                c.nature,
              ]}
              widths={[2, 1, 0.6, 1]}
            />
          ))}
        </>
      )}
    </View>
  );
}

function TopTransactionsSection({ bundle }: Props) {
  const items = bundle.current.topTransactions.slice(0, 10);
  const W = [0.9, 1, 1.2, 1, 1.5];
  return (
    <View>
      <H2>5. Top 10 Transactions</H2>
      {items.length === 0 ? (
        <Text style={shared.muted}>No transactions in this period.</Text>
      ) : (
        <>
          <TableHeaderRow cells={['Date', 'Amount', 'Category', 'Account', 'Note']} widths={W} />
          {items.map((t) => (
            <TableRow
              key={t.id}
              cells={[
                formatDateOnly(t.occurredAt),
                formatMoneyExport(t.amount, t.currency),
                categoryName(t.categoryId, bundle),
                accountName(t.accountId, bundle),
                t.note ?? '',
              ]}
              widths={W}
            />
          ))}
        </>
      )}
    </View>
  );
}

function CashflowSection({ bundle }: Props) {
  const { unit, points } = bundle.current.cashflow;
  const W = [1.2, 1, 1, 1, 1.2];
  const label = unit === 'day' ? 'Date' : unit === 'week' ? 'Week start' : 'Month';
  return (
    <View>
      <H2>{`6. Cashflow Timeline (${unit})`}</H2>
      {points.length === 0 ? (
        <Text style={shared.muted}>No activity in this period.</Text>
      ) : (
        <>
          <TableHeaderRow cells={[label, 'In', 'Out', 'Net', 'Cumulative']} widths={W} />
          {points.map((p, i) => (
            <TableRow
              key={i}
              cells={[
                p.date,
                p.in.toLocaleString('en-US'),
                p.out.toLocaleString('en-US'),
                p.net.toLocaleString('en-US'),
                p.cumulative.toLocaleString('en-US'),
              ]}
              widths={W}
            />
          ))}
        </>
      )}
    </View>
  );
}

function PlaceholderSection({ num, title }: { num: number; title: string }) {
  return (
    <View>
      <H2>{`${num}. ${title}`}</H2>
      <Text style={shared.muted}>No findings in this period. (Phase 2)</Text>
    </View>
  );
}

function RawTransactionsSection({ bundle }: Props) {
  const W = [0.9, 0.7, 1, 0.6, 1, 1, 1.5];
  return (
    <View>
      <H2>10. Raw Transactions</H2>
      {bundle.rawTransactions.length === 0 ? (
        <Text style={shared.muted}>No transactions in this period.</Text>
      ) : (
        <>
          <TableHeaderRow cells={['Date', 'Kind', 'Amount', 'Currency', 'Category', 'Account', 'Note']} widths={W} />
          {bundle.rawTransactions.map((t) => (
            <TableRow
              key={t.id}
              cells={[
                formatDateOnly(t.occurredAt),
                t.kind,
                (t.amount / minorUnitDivisor(t.currency)).toFixed(2),
                t.currency,
                categoryName(t.categoryId, bundle),
                accountName(t.accountId, bundle),
                t.note ?? '',
              ]}
              widths={W}
            />
          ))}
        </>
      )}
    </View>
  );
}

function PageFooter({ bundle }: Props) {
  return (
    <View style={shared.footer} fixed>
      <Text>{`Burnrate Export · ${formatDateOnly(bundle.range.start)} → ${formatDateOnly(bundle.range.end)}`}</Text>
      <Text render={({ pageNumber, totalPages }: { pageNumber: number; totalPages: number }) =>
        `Page ${pageNumber} / ${totalPages}`
      } />
    </View>
  );
}

// ---------- Root document ----------

export function ReportDocument({ bundle }: Props) {
  return (
    <Document
      title={`Burnrate Export ${formatDateOnly(bundle.range.start)} → ${formatDateOnly(bundle.range.end)}`}
      author="Burnrate"
    >
      <Page size="A4" style={shared.page}>
        <PageFooter bundle={bundle} />
        <Cover bundle={bundle} />
        <TldrSection bundle={bundle} />
        <HeadlineSection bundle={bundle} />
        <AccountsSection bundle={bundle} />
        <CategoriesSection bundle={bundle} />
        <TopTransactionsSection bundle={bundle} />
        <CashflowSection bundle={bundle} />
        <PlaceholderSection num={7} title="Recurring Detected" />
        <PlaceholderSection num={8} title="Anomalies" />
        <PlaceholderSection num={9} title="Behavioral Signals" />
        <RawTransactionsSection bundle={bundle} />
      </Page>
    </Document>
  );
}
```

- [ ] **Step 2: Verify tsc**

```bash
npx tsc --noEmit
```

Expected: no errors. If `@react-pdf/renderer` has type complaints, add `// @ts-expect-error` only as a last resort (prefer fixing types).

---

## Task 5: PDF Summary component (`SummaryDocument.tsx`)

**Files:**
- Create: `src/core/exports/pdf/SummaryDocument.tsx`

- [ ] **Step 1: Create `SummaryDocument.tsx`**

Create `src/core/exports/pdf/SummaryDocument.tsx`:

```tsx
import React from 'react';
import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { shared, colors } from './styles';
import { formatMoneyExport, formatDelta, minorUnitDivisor } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';
import { generateTldr } from '@/core/exports/analyzers/tldr';

type Props = { bundle: AnalysisBundle };

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    paddingBottom: 8,
    marginBottom: 14,
  },
  subtitle: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 2,
  },
  metricsGrid: {
    flexDirection: 'row',
    marginBottom: 14,
    gap: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 4,
    padding: 8,
  },
  metricLabel: {
    fontSize: 7,
    color: colors.muted,
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 13,
    fontFamily: 'Helvetica-Bold',
  },
});

function categoryName(id: string | null, bundle: AnalysisBundle): string {
  if (!id) return '—';
  return bundle.current.categoryBreakdown.find((c) => c.categoryId === id)?.name ?? '—';
}

function accountName(id: string | null, bundle: AnalysisBundle): string {
  if (!id) return '—';
  return bundle.accountsSnapshot.find((a) => a.id === id)?.name ?? '—';
}

function TableHeaderRow({ cells }: { cells: string[] }) {
  return (
    <View style={shared.tableHeaderRow}>
      {cells.map((c, i) => <Text key={i} style={shared.cellBold}>{c}</Text>)}
    </View>
  );
}

function TableRow({ cells }: { cells: string[] }) {
  return (
    <View style={shared.tableRow}>
      {cells.map((c, i) => <Text key={i} style={shared.cell}>{c}</Text>)}
    </View>
  );
}

export function SummaryDocument({ bundle }: Props) {
  const m = bundle.current.metrics;
  const cur = bundle.meta.currency;
  const rangeLabel = `${formatDateOnly(bundle.range.start)} → ${formatDateOnly(bundle.range.end)}`;
  const runway = m.runwayMonths === null || !Number.isFinite(m.runwayMonths)
    ? '∞'
    : `${m.runwayMonths.toFixed(1)} mo`;
  const savingsRateStr = m.savingsRate === null ? '—' : `${Math.round(m.savingsRate * 100)}%`;

  const topCategories = bundle.current.categoryBreakdown.slice(0, 5);
  const topTransactions = bundle.current.topTransactions.slice(0, 5);

  return (
    <Document title={`Burnrate Summary ${rangeLabel}`} author="Burnrate">
      <Page size="A4" style={shared.page}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={shared.h1}>Burnrate Monthly Summary</Text>
          <Text style={styles.subtitle}>{rangeLabel}</Text>
          <Text style={[styles.subtitle, { fontSize: 7, marginTop: 2 }]}>
            {`Generated ${bundle.meta.generatedAt.slice(0, 10)}`}
          </Text>
        </View>

        {/* TL;DR */}
        <Text style={[shared.h2, { marginTop: 0 }]}>TL;DR</Text>
        <Text style={[shared.paragraph, { fontSize: 9 }]}>{generateTldr(bundle)}</Text>

        {/* Key Metrics grid */}
        <Text style={shared.h2}>Key Metrics</Text>
        <View style={styles.metricsGrid}>
          {[
            { label: 'Daily Burn', value: formatMoneyExport(m.dailyBurn, cur) },
            { label: 'Monthly Burn', value: formatMoneyExport(m.monthlyBurn, cur) },
            { label: 'Savings Rate', value: savingsRateStr },
            { label: 'Runway', value: runway },
          ].map((item) => (
            <View key={item.label} style={styles.metricCard}>
              <Text style={styles.metricLabel}>{item.label}</Text>
              <Text style={styles.metricValue}>{item.value}</Text>
            </View>
          ))}
        </View>

        {/* Top 5 Categories */}
        <Text style={shared.h2}>Top 5 Categories</Text>
        {topCategories.length === 0 ? (
          <Text style={shared.muted}>No spend in this period.</Text>
        ) : (
          <>
            <TableHeaderRow cells={['Category', 'Spend', '%', 'Nature']} />
            {topCategories.map((c) => (
              <TableRow
                key={c.categoryId}
                cells={[
                  c.name,
                  formatMoneyExport(c.total, cur),
                  `${Math.round(c.percentOfSpend * 100)}%`,
                  c.nature,
                ]}
              />
            ))}
          </>
        )}

        {/* Top 5 Transactions */}
        <Text style={shared.h2}>Top 5 Transactions</Text>
        {topTransactions.length === 0 ? (
          <Text style={shared.muted}>No transactions in this period.</Text>
        ) : (
          <>
            <TableHeaderRow cells={['Date', 'Amount', 'Category', 'Account', 'Note']} />
            {topTransactions.map((t) => (
              <TableRow
                key={t.id}
                cells={[
                  formatDateOnly(t.occurredAt),
                  formatMoneyExport(t.amount, t.currency),
                  categoryName(t.categoryId, bundle),
                  accountName(t.accountId, bundle),
                  t.note ?? '',
                ]}
              />
            ))}
          </>
        )}

        {/* Footer */}
        <View style={[shared.footer]} fixed>
          <Text>{`Hash: ${bundle.meta.sourceHash}  ·  Schema: ${bundle.meta.schemaVersion}`}</Text>
          <Text render={({ pageNumber, totalPages }: { pageNumber: number; totalPages: number }) =>
            `Page ${pageNumber} / ${totalPages}`
          } />
        </View>
      </Page>
    </Document>
  );
}
```

- [ ] **Step 2: Verify tsc**

```bash
npx tsc --noEmit
```

Expected: no errors.

---

## Task 6: PDF formatter dispatcher (`pdf.tsx`)

**Files:**
- Create: `src/core/exports/formatters/pdf.tsx`

- [ ] **Step 1: Create `pdf.tsx`**

Create `src/core/exports/formatters/pdf.tsx`:

```tsx
import React from 'react';
import { pdf } from '@react-pdf/renderer';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { ReportDocument } from '@/core/exports/pdf/ReportDocument';
import { SummaryDocument } from '@/core/exports/pdf/SummaryDocument';

export async function formatPdf(
  bundle: AnalysisBundle,
  variant: 'report' | 'summary',
): Promise<{ content: string; tokenEstimate: 0 }> {
  const DocComponent = variant === 'report' ? ReportDocument : SummaryDocument;
  const buffer = await pdf(<DocComponent bundle={bundle} />).toBuffer();
  return { content: buffer.toString('base64'), tokenEstimate: 0 };
}
```

- [ ] **Step 2: Verify tsc**

```bash
npx tsc --noEmit
```

Expected: no errors.

---

## Task 7: Wire csv/pdf into `RangeExporter.ts`

**Files:**
- Modify: `src/core/exports/exporters/RangeExporter.ts`

- [ ] **Step 1: Replace `runRangeExporter` with the async version**

Replace the entire `runRangeExporter` function (everything from the JSDoc comment to the end of the file) with:

```ts
import { formatCsv } from '@/core/exports/formatters/csv';
import { formatPdf } from '@/core/exports/formatters/pdf';
```

Add these two imports at the top of the file (after the existing imports).

Then replace the function:

```ts
/**
 * Pure orchestrator: loaded data + request → ExportArtifact.
 *
 * Per BOUNDARY_RULES.md, this module cannot touch the DB. The caller (a server
 * action in features/exports/) does I/O, then hands typed data to this function.
 */
export async function runRangeExporter(input: ExporterInput): Promise<ExportArtifact> {
  const bundle = buildAnalysisBundle({
    transactions: input.transactions,
    accounts: input.accounts,
    categories: input.categories,
    range: input.request.range,
    generatedAt: input.request.generatedAt,
    currency: input.request.currency,
    timezone: input.request.timezone,
  });

  if (input.request.format === 'markdown') {
    const md = formatMarkdown(bundle, { intent: input.request.intent, modelTarget: input.request.modelTarget });
    return {
      content: md.content,
      mimeType: 'text/markdown',
      format: 'markdown',
      range: bundle.range,
      tokenEstimate: md.tokenEstimate,
      sourceHash: bundle.meta.sourceHash,
      schemaVersion: bundle.meta.schemaVersion,
      generatedAt: bundle.meta.generatedAt,
      collapsedSections: md.collapsedSections,
    };
  }

  if (input.request.format === 'json') {
    const j = formatJson(bundle, { intent: input.request.intent });
    return {
      content: j.content,
      mimeType: 'application/json',
      format: 'json',
      range: bundle.range,
      tokenEstimate: j.tokenEstimate,
      sourceHash: bundle.meta.sourceHash,
      schemaVersion: bundle.meta.schemaVersion,
      generatedAt: bundle.meta.generatedAt,
      collapsedSections: [],
    };
  }

  if (input.request.format === 'csv') {
    const csv = formatCsv(bundle);
    return {
      content: csv.content,
      mimeType: 'text/csv',
      format: 'csv',
      range: bundle.range,
      tokenEstimate: 0,
      sourceHash: bundle.meta.sourceHash,
      schemaVersion: bundle.meta.schemaVersion,
      generatedAt: bundle.meta.generatedAt,
      collapsedSections: [],
    };
  }

  // pdf-report or pdf-summary
  const variant = input.request.format === 'pdf-report' ? 'report' : 'summary';
  const p = await formatPdf(bundle, variant);
  return {
    content: p.content,
    mimeType: 'application/pdf',
    format: input.request.format,
    range: bundle.range,
    tokenEstimate: 0,
    sourceHash: bundle.meta.sourceHash,
    schemaVersion: bundle.meta.schemaVersion,
    generatedAt: bundle.meta.generatedAt,
    collapsedSections: [],
  };
}
```

- [ ] **Step 2: Update `actions.ts` to await the async exporter**

In `src/features/exports/actions.ts`, the `return runRangeExporter(...)` line needs `await`:

```ts
return await runRangeExporter({
  request: {
    range: request.range,
    format: request.format,
    modelTarget: request.modelTarget,
    intent: request.intent,
    currency,
    timezone: DEFAULT_TIMEZONE,
    generatedAt: nowIso(),
  },
  transactions: tx,
  accounts: acct,
  categories: cat,
});
```

- [ ] **Step 3: Verify tsc and tests**

```bash
npx tsc --noEmit && npx vitest run
```

Expected: tsc clean, all tests still passing.

---

## Task 8: Update `ExportForm.tsx` — new format options + hide AI fields

**Files:**
- Modify: `src/features/exports/components/client/ExportForm.tsx`

- [ ] **Step 1: Update the format selector and add `isAiFormat` guard**

Replace `src/features/exports/components/client/ExportForm.tsx`:

```tsx
'use client';

import { useMemo, useState, useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { generateExport } from '@/features/exports/actions';
import {
  FORMAT_LABELS,
  INTENT_LABELS,
  MODEL_LABELS,
  type ExportFormat,
  type ModelTarget,
  type PromptIntent,
} from '@/features/exports/dto';
import { resolvePeriod, type PeriodPreset } from '@/core/lib/periods';
import { endOfDayIso, startOfDayIso } from '@/core/lib/dates';
import type { ExportArtifact } from '@/core/exports/exporters/RangeExporter';

const PRESETS: { id: PeriodPreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'this-week', label: 'Week' },
  { id: 'this-month', label: 'Month' },
  { id: 'last-30', label: 'Last 30' },
  { id: 'custom', label: 'Custom' },
];

type Props = {
  onArtifact: (artifact: ExportArtifact | null) => void;
};

export function ExportForm({ onArtifact }: Props) {
  const [isPending, startTransition] = useTransition();
  const [preset, setPreset] = useState<PeriodPreset>('this-month');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [format, setFormat] = useState<ExportFormat>('markdown');
  const [model, setModel] = useState<ModelTarget>('claude-sonnet');
  const [intent, setIntent] = useState<PromptIntent>('general');
  const [error, setError] = useState<string | null>(null);

  const isAiFormat = format === 'markdown' || format === 'json';

  const rangeLabel = useMemo(() => {
    if (preset !== 'custom') return PRESETS.find((p) => p.id === preset)!.label;
    if (!customFrom || !customTo) return 'Custom · pick dates';
    return `${customFrom} → ${customTo}`;
  }, [preset, customFrom, customTo]);

  const submit = () => {
    setError(null);
    onArtifact(null);
    let range: { start: string; end: string };
    try {
      if (preset === 'custom') {
        if (!customFrom || !customTo) throw new Error('Pick both dates for a custom range.');
        range = {
          start: startOfDayIso(new Date(customFrom + 'T00:00:00Z').toISOString()),
          end: endOfDayIso(new Date(customTo + 'T00:00:00Z').toISOString()),
        };
      } else {
        range = resolvePeriod(preset);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Invalid range');
      return;
    }

    startTransition(async () => {
      try {
        const artifact = await generateExport({ range, format, modelTarget: model, intent });
        onArtifact(artifact);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to generate export');
      }
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <Label className="mb-1.5 block">Period</Label>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <Button
              key={p.id}
              type="button"
              size="sm"
              variant={preset === p.id ? 'default' : 'outline'}
              disabled={isPending}
              onClick={() => setPreset(p.id)}
            >
              {p.label}
            </Button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div className="space-y-1">
              <Label htmlFor="from" className="text-xs">From</Label>
              <Input id="from" type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="to" className="text-xs">To</Label>
              <Input id="to" type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
            </div>
          </div>
        )}
        <p className="mt-2 text-xs text-muted-foreground">Range: {rangeLabel}</p>
      </div>

      <div className={`grid grid-cols-1 gap-3 ${isAiFormat ? 'sm:grid-cols-3' : 'sm:grid-cols-1 max-w-xs'}`}>
        <div className="space-y-1.5">
          <Label htmlFor="format">Format</Label>
          <Select id="format" value={format} onChange={(e) => setFormat(e.target.value as ExportFormat)}>
            {Object.entries(FORMAT_LABELS).map(([id, label]) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </Select>
        </div>
        {isAiFormat && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="model">Target model</Label>
              <Select id="model" value={model} onChange={(e) => setModel(e.target.value as ModelTarget)}>
                {Object.entries(MODEL_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="intent">Intent</Label>
              <Select id="intent" value={intent} onChange={(e) => setIntent(e.target.value as PromptIntent)}>
                {Object.entries(INTENT_LABELS).map(([id, label]) => (
                  <option key={id} value={id}>{label}</option>
                ))}
              </Select>
            </div>
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button type="button" disabled={isPending} onClick={submit} className="min-w-32">
          {isPending ? 'Generating…' : 'Generate'}
        </Button>
        {error && <span className="text-xs text-danger">{error}</span>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify tsc**

```bash
npx tsc --noEmit
```

Expected: no errors.

---

## Task 9: Update `ExportPreview.tsx` — PDF card + unified download

**Files:**
- Modify: `src/features/exports/components/client/ExportPreview.tsx`

- [ ] **Step 1: Replace `ExportPreview.tsx`**

Replace `src/features/exports/components/client/ExportPreview.tsx`:

```tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { ExportArtifact } from '@/core/exports/exporters/RangeExporter';

const EXT_MAP: Record<string, string> = {
  'text/markdown': 'md',
  'application/json': 'json',
  'text/csv': 'csv',
  'application/pdf': 'pdf',
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ExportPreview({ artifact }: { artifact: ExportArtifact | null }) {
  const [copied, setCopied] = useState(false);

  if (!artifact) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">Generate an export to see the preview here.</p>
      </div>
    );
  }

  const isPdf = artifact.mimeType === 'application/pdf';
  const rangeSuffix = `${artifact.range.start.slice(0, 10)}-to-${artifact.range.end.slice(0, 10)}`;
  const pdfSuffix = artifact.format === 'pdf-summary' ? 'summary' : 'report';
  const filename = isPdf
    ? `burnrate-${rangeSuffix}-${pdfSuffix}.pdf`
    : `burnrate-${rangeSuffix}.${EXT_MAP[artifact.mimeType] ?? 'txt'}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(artifact.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* unsupported (older Safari) */
    }
  };

  const download = () => {
    if (isPdf) {
      const bytes = Uint8Array.from(atob(artifact.content), (c) => c.charCodeAt(0));
      downloadBlob(new Blob([bytes], { type: 'application/pdf' }), filename);
    } else {
      downloadBlob(new Blob([artifact.content], { type: artifact.mimeType }), filename);
    }
  };

  if (isPdf) {
    const approxKb = Math.round((artifact.content.length * 0.75) / 1024);
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            schema {artifact.schemaVersion} · source {artifact.sourceHash}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-muted p-8 text-center space-y-4">
          <p className="text-sm font-medium">
            PDF generated · {approxKb} KB
          </p>
          <p className="text-xs text-muted-foreground">{filename}</p>
          <Button type="button" size="sm" onClick={download}>
            Download PDF
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {artifact.tokenEstimate > 0 && (
            <>{`~${artifact.tokenEstimate.toLocaleString('en-US')} tokens · `}</>
          )}
          {`schema ${artifact.schemaVersion} · source ${artifact.sourceHash}`}
          {artifact.collapsedSections.length > 0 && (
            <span className="text-warning">{` · collapsed §${artifact.collapsedSections.join(', §')}`}</span>
          )}
        </p>
        <div className="flex gap-2">
          <Button type="button" size="sm" variant="outline" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </Button>
          <Button type="button" size="sm" onClick={download}>
            Download
          </Button>
        </div>
      </div>
      <pre className="max-h-[60vh] overflow-auto rounded-lg border border-border bg-muted p-4 text-xs leading-relaxed">
        <code>{artifact.content}</code>
      </pre>
    </div>
  );
}
```

- [ ] **Step 2: Verify tsc**

```bash
npx tsc --noEmit
```

Expected: no errors.

---

## Task 10: Build verification

**Files:** none (read-only verification)

- [ ] **Step 1: Run the full test suite**

```bash
npx vitest run
```

Expected: all tests pass (57 total: 47 existing + 10 new CSV tests).

- [ ] **Step 2: Type-check**

```bash
npx tsc --noEmit
```

Expected: 0 errors.

- [ ] **Step 3: Production build**

```bash
npm run build
```

Expected: build succeeds with no errors. Check the output for `@react-pdf/renderer` being listed under server-external packages.

If build fails with a react-pdf bundling error such as "Module not found: Can't resolve 'canvas'", this means the `serverExternalPackages` setting in Task 1 Step 2 wasn't applied correctly. Verify `next.config.ts` has `serverExternalPackages: ['@react-pdf/renderer']`.

- [ ] **Step 4: Manual smoke test — generate a CSV**

Start the dev server with `npm run dev`, open `/exports`, select "CSV Spreadsheet", generate for "Month", click Download. Open the `.csv` in a spreadsheet app and verify:
- BOM is present (Excel opens without encoding dialog)
- Headers are correct
- Transactions appear sorted date descending
- Amounts are in major units (e.g., 1420.00, not 142000)

- [ ] **Step 5: Manual smoke test — generate a PDF Report**

In `/exports`, select "PDF Full Report", generate for "Month", click "Download PDF". Open the PDF and verify:
- All 11 sections appear
- Page numbers show in footer
- Tables are readable

- [ ] **Step 6: Manual smoke test — generate a PDF Summary**

Select "PDF Summary Card", generate, download. Verify:
- 1–2 pages
- Key metrics grid shows 4 cells
- Top 5 categories and transactions are visible

- [ ] **Step 7: Verify AI format selectors hide correctly**

Switch to "CSV Spreadsheet" in the format selector — confirm "Target model" and "Intent" dropdowns disappear. Switch back to "Markdown" — confirm they reappear.
