import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseStatement, classifyStatement } from './statement';

describe('bank statement import', () => {
  it('accepts the downloadable example with the default column mapping', () => {
    const csv = readFileSync(new URL('../../../public/statement-sample.csv', import.meta.url), 'utf8');
    const rows = classifyStatement(parseStatement(csv), {
      accountId: 'checking', date: 0, amount: 1, note: 2, negativeIsExpense: true, dateFormat: 'ymd',
    }, []);
    expect(rows.map((row) => [row.status, row.amount, row.kind, row.note])).toEqual([
      ['ready', 4200, 'expense', 'Groceries, fruit and vegetables'],
      ['ready', 12500, 'income', 'Sample refund'],
    ]);
  });

  it('maps quoted descriptions, signed decimal amounts and validates dates', () => {
    const csv = '\uFEFFDescription,Posted,Net\r\n"Cafe, downtown",2026-02-28,"(1,234.50)"\r\nRefund,2026-03-01,25.08\r\nInvalid,2026-02-30,5';
    const rows = classifyStatement(parseStatement(csv), {
      accountId: 'checking', date: 1, amount: 2, note: 0, negativeIsExpense: true, dateFormat: 'ymd',
    }, []);
    expect(rows.map((r) => [r.status, r.amount, r.kind, r.note])).toEqual([
      ['ready', 123450, 'expense', 'Cafe, downtown'],
      ['ready', 2508, 'income', 'Refund'],
      ['invalid', undefined, undefined, undefined],
    ]);
  });

  it('distinguishes existing duplicates from repeated rows and only counts exact matches', () => {
    const rows = classifyStatement(parseStatement('Date,Amount,Note\n2026-01-01,-2,Store\n2026-01-01,-3,Store\n2026-01-01,-3,Store'), {
      accountId: 'checking', date: 0, amount: 1, note: 2, negativeIsExpense: true, dateFormat: 'ymd',
    }, [{ amount: 200, kind: 'expense', note: 'store', occurredAt: '2026-01-01T12:00:00.000Z' }]);
    expect(rows.map((row) => row.status)).toEqual(['duplicate', 'ready', 'duplicate']);
  });
});
