/**
 * Burnrate error taxonomy. Mirrors docs/architecture/ERROR_HANDLING.md.
 *
 * Subclasses exist so callers (server actions, formatters) can distinguish domain
 * errors (validation, not-found, conflict) from infra errors (DB, network, sync).
 */

export class BurnrateError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = new.target.name;
  }
}

// Domain
export class ValidationError extends BurnrateError {}
export class UnauthorizedError extends BurnrateError {}
export class NotFoundError extends BurnrateError {}
export class ConflictError extends BurnrateError {}

// Infra
export class DatabaseError extends BurnrateError {}
export class NetworkError extends BurnrateError {}
export class SyncError extends BurnrateError {}

// Export
export class ExportError extends BurnrateError {}
export class TokenBudgetError extends BurnrateError {}
