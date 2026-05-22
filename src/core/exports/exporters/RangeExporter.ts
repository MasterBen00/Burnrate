import type { Transaction } from '@/core/domain/transaction';
import type { Account } from '@/core/domain/account';
import type { Category } from '@/core/domain/category';
import type { DateRange } from '@/core/lib/dates';
import { buildAnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { formatMarkdown, type ModelTarget } from '@/core/exports/formatters/markdown';
import { formatJson } from '@/core/exports/formatters/json';
import type { PromptIntent } from '@/core/ai/prompts';

export type ExportFormat = 'markdown' | 'json';

export type ExportRequest = {
  range: DateRange;
  format: ExportFormat;
  modelTarget: ModelTarget;
  intent: PromptIntent;
  currency: string;
  timezone: string;
  generatedAt: string; // injected by the caller for determinism
};

export type ExportArtifact = {
  content: string;
  format: ExportFormat;
  range: DateRange;
  tokenEstimate: number;
  sourceHash: string;
  schemaVersion: '1.0.0';
  generatedAt: string;
  collapsedSections: number[]; // markdown only; empty for JSON
};

export type ExporterInput = {
  request: ExportRequest;
  transactions: readonly Transaction[];
  accounts: readonly Account[];
  categories: readonly Category[];
};

/**
 * Pure orchestrator: loaded data + request → ExportArtifact.
 *
 * Per BOUNDARY_RULES.md, this module cannot touch the DB. The caller (a server
 * action in features/exports/) does I/O, then hands typed data to this function.
 */
export function runRangeExporter(input: ExporterInput): ExportArtifact {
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
      format: 'markdown',
      range: bundle.range,
      tokenEstimate: md.tokenEstimate,
      sourceHash: bundle.meta.sourceHash,
      schemaVersion: bundle.meta.schemaVersion,
      generatedAt: bundle.meta.generatedAt,
      collapsedSections: md.collapsedSections,
    };
  }

  // json
  const j = formatJson(bundle, { intent: input.request.intent });
  return {
    content: j.content,
    format: 'json',
    range: bundle.range,
    tokenEstimate: j.tokenEstimate,
    sourceHash: bundle.meta.sourceHash,
    schemaVersion: bundle.meta.schemaVersion,
    generatedAt: bundle.meta.generatedAt,
    collapsedSections: [],
  };
}
