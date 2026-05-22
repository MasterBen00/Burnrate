/**
 * App-wide constants. Hard-coded defaults that don't change at runtime.
 */
export const APP_NAME = 'Burnrate';
export const APP_VERSION = '0.1.0';
export const EXPORT_SCHEMA_VERSION = '1.0.0';

export const DEFAULT_CURRENCY = 'BDT';
export const DEFAULT_TIMEZONE = 'Asia/Dhaka';

export const ACCOUNT_TYPES = [
  'cash',
  'bank',
  'card',
  'savings',
  'emergency',
  'bkash',
  'nagad',
  'digital_wallet',
] as const;

export const TRANSACTION_KINDS = [
  'expense',
  'income',
  'transfer',
  'recurring_instance',
  'installment_payment',
  'debt_payment',
] as const;

export const CATEGORY_NATURES = ['mandatory', 'discretionary', 'income', 'transfer'] as const;

export const LIQUID_ACCOUNT_TYPES = ['cash', 'bank', 'card', 'bkash', 'nagad', 'digital_wallet'] as const;

// Locale used for number formatting in exports (LLMs are calibrated on en-US).
export const EXPORT_LOCALE = 'en-US';
