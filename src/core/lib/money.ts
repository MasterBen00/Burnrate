import { EXPORT_LOCALE } from '@/core/config/constants';

/**
 * Money is stored as integer minor units (paisa for BDT, cents for USD).
 * Never float. Never locale-dependent at the storage layer.
 *
 * Display formatting is locale-aware for UI; export formatting is locked to EXPORT_LOCALE
 * because LLMs are calibrated on en-US number conventions.
 */

const MINOR_UNITS: Record<string, number> = {
  BDT: 100,
  USD: 100,
  EUR: 100,
  GBP: 100,
  INR: 100,
  JPY: 1, // no minor unit
};

const SYMBOL: Record<string, string> = {
  BDT: '৳',
  USD: '$',
  EUR: '€',
  GBP: '£',
  INR: '₹',
  JPY: '¥',
};

export function minorUnitDivisor(currency: string): number {
  return MINOR_UNITS[currency] ?? 100;
}

export function toMinorUnits(major: number, currency: string): number {
  return Math.round(major * minorUnitDivisor(currency));
}

export function toMajorUnits(minor: number, currency: string): number {
  return minor / minorUnitDivisor(currency);
}

/**
 * UI display — locale-aware.
 */
export function formatMoneyDisplay(minor: number, currency: string, locale = 'en-US'): string {
  const major = toMajorUnits(minor, currency);
  const noDecimals = currency === 'JPY' || currency === 'BDT';
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: noDecimals ? 0 : 2,
    maximumFractionDigits: noDecimals ? 0 : 2,
  });
  return formatter.format(major);
}

/**
 * Export-time formatting — deterministic, en-US.
 * Used by Markdown/JSON formatters so byte-equal output is guaranteed.
 */
export function formatMoneyExport(minor: number, currency: string): string {
  const major = toMajorUnits(minor, currency);
  const symbol = SYMBOL[currency] ?? currency + ' ';
  const number = new Intl.NumberFormat(EXPORT_LOCALE, {
    minimumFractionDigits: 0,
    maximumFractionDigits: currency === 'JPY' ? 0 : 0,
  }).format(major);
  return `${symbol}${number}`;
}

/**
 * Signed delta formatting (+৳200 / -৳450).
 */
export function formatDelta(minor: number, currency: string): string {
  const sign = minor >= 0 ? '+' : '-';
  return sign + formatMoneyExport(Math.abs(minor), currency);
}

export function sum(values: number[]): number {
  let total = 0;
  for (const v of values) total += v;
  return total;
}
