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

export const ModelTargetSchema = z.enum([
  // Anthropic
  'claude-sonnet-4',
  'claude-opus-4',
  // OpenAI
  'gpt-5',
  'gpt-5-mini',
  // Google
  'gemini-2.5-pro',
  'gemini-2.5-flash',
  // Open weights / open source
  'llama-4',
  'deepseek-v3',
  'qwen3',
  'mistral-large-2',
  // Fallback
  'generic',
]);
export type ModelTarget = z.infer<typeof ModelTargetSchema>;

export const PromptIntentSchema = z.enum([
  'general',
  'survival-focus',
  'savings-focus',
  'subscription-audit',
  'month-comparison',
]);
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
  'claude-sonnet-4':  'Claude Sonnet 4.6',
  'claude-opus-4':    'Claude Opus 4.7 (1M)',
  'gpt-5':            'GPT-5',
  'gpt-5-mini':       'GPT-5 mini',
  'gemini-2.5-pro':   'Gemini 2.5 Pro',
  'gemini-2.5-flash': 'Gemini 2.5 Flash',
  'llama-4':          'Llama 4 (Maverick)',
  'deepseek-v3':      'DeepSeek V3',
  'qwen3':            'Qwen3',
  'mistral-large-2':  'Mistral Large 2',
  generic:            'Generic / other',
};

export const MODEL_GROUPS: { label: string; ids: ModelTarget[] }[] = [
  { label: 'Anthropic',         ids: ['claude-sonnet-4', 'claude-opus-4'] },
  { label: 'OpenAI',            ids: ['gpt-5', 'gpt-5-mini'] },
  { label: 'Google',            ids: ['gemini-2.5-pro', 'gemini-2.5-flash'] },
  { label: 'Open weights',      ids: ['llama-4', 'deepseek-v3', 'qwen3', 'mistral-large-2'] },
  { label: 'Other',             ids: ['generic'] },
];

export const INTENT_LABELS: Record<PromptIntent, string> = {
  general:              'General analysis',
  'survival-focus':     'Survival focus',
  'savings-focus':      'Savings focus',
  'subscription-audit': 'Subscription audit',
  'month-comparison':   'Month-over-month',
};

export { PeriodPresetSchema };
