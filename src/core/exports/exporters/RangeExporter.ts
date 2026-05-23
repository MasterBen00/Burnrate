import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { RecurringRule } from '@/core/domain/recurringRule';
import type { DateRange } from '@/core/lib/dates';
import { buildAnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { formatMarkdown, type ModelTarget } from '@/core/exports/formatters/markdown';
import { formatWeeklyDigest } from '@/core/exports/formatters/weeklyDigest';
import { formatJson } from '@/core/exports/formatters/json';
import { formatCsv } from '@/core/exports/formatters/csv';
import type { PromptIntent } from '@/core/ai/prompts';

export type ExportFormat = 'markdown' | 'weekly-digest' | 'json' | 'csv' | 'pdf-report' | 'pdf-summary';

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
  content: string;
  mimeType: 'text/markdown' | 'application/json' | 'text/csv' | 'application/pdf';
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
  recurringRules?: readonly RecurringRule[];
  tagsByTransactionId?: Record<string, string[]>;
};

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
    recurringRules: input.recurringRules ?? [],
    range: input.request.range,
    generatedAt: input.request.generatedAt,
    currency: input.request.currency,
    timezone: input.request.timezone,
    tagsByTransactionId: input.tagsByTransactionId,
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

  if (input.request.format === 'weekly-digest') {
    const d = formatWeeklyDigest(bundle);
    return {
      content: d.content,
      mimeType: 'text/markdown',
      format: 'weekly-digest',
      range: bundle.range,
      tokenEstimate: d.tokenEstimate,
      sourceHash: bundle.meta.sourceHash,
      schemaVersion: bundle.meta.schemaVersion,
      generatedAt: bundle.meta.generatedAt,
      collapsedSections: [],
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
      tokenEstimate: csv.tokenEstimate,
      sourceHash: bundle.meta.sourceHash,
      schemaVersion: bundle.meta.schemaVersion,
      generatedAt: bundle.meta.generatedAt,
      collapsedSections: [],
    };
  }

  const variant = input.request.format === 'pdf-report' ? 'report' : 'summary';
  const { formatPdf } = await import('@/core/exports/formatters/pdf');
  const p = await formatPdf(bundle, variant);
  return {
    content: p.content,
    mimeType: 'application/pdf',
    format: input.request.format,
    range: bundle.range,
    tokenEstimate: p.tokenEstimate,
    sourceHash: bundle.meta.sourceHash,
    schemaVersion: bundle.meta.schemaVersion,
    generatedAt: bundle.meta.generatedAt,
    collapsedSections: [],
  };
}
