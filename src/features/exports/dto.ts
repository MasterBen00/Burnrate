import { z } from 'zod';
import { DateRangeSchema } from '@/core/lib/dates';
import { PeriodPresetSchema } from '@/features/dashboard/dto';

export const ExportFormatSchema = z.enum([
  'markdown',
  'weekly-digest',
  'json',
  'csv',
  'pdf-report',
  'pdf-summary',
]);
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
  markdown:        'Markdown (full AI-ready)',
  'weekly-digest': 'Weekly digest (markdown)',
  json:            'JSON',
  csv:             'CSV Spreadsheet',
  'pdf-report':    'PDF Full Report',
  'pdf-summary':   'PDF Summary Card',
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
