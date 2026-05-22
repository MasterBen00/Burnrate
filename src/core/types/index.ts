/**
 * Branded IDs. Compile-time-only — at runtime these are plain strings.
 * Using them on function signatures prevents accidentally passing an account ID
 * where a transaction ID was expected.
 */
export type TransactionId = string & { readonly __brand: 'TransactionId' };
export type AccountId = string & { readonly __brand: 'AccountId' };
export type CategoryId = string & { readonly __brand: 'CategoryId' };
export type TagId = string & { readonly __brand: 'TagId' };
export type RecurringRuleId = string & { readonly __brand: 'RecurringRuleId' };

export type ISOString = string & { readonly __brand: 'ISOString' };

/**
 * Common shapes used across features.
 */
export type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

/**
 * Pagination contract (reserved for Phase 2+; MVP queries are bounded by date range).
 */
export type Cursor = string & { readonly __brand: 'Cursor' };
export type Page<T> = { items: T[]; nextCursor: Cursor | null };

/**
 * Export contract shape (mirrors docs/exports/JSON_SCHEMA.md at type level).
 * Full Zod definition lives in core/exports/exporters when the pipeline is implemented.
 */
export type ExportArtifact = {
  content: string;
  format: 'markdown' | 'json' | 'csv' | 'pdf';
  range: { start: ISOString; end: ISOString };
  tokenEstimate: number;
  sourceHash: string;
  schemaVersion: string;
  generatedAt: ISOString;
};
