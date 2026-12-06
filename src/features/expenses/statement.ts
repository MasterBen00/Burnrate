import type { StatementMapping } from './dto';

export const MAX_STATEMENT_BYTES = 256 * 1024;
export const MAX_STATEMENT_ROWS = 2000;

export function parseStatement(csv: string) {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let quote: 'inside' | 'closed' | null = null;
  const text = csv.replace(/^\uFEFF/, '');

  function endField() {
    record.push(field.trim());
    field = '';
    quote = null;
  }

  function endRecord() {
    endField();
    if (record.some(Boolean) || records.length > 0) records.push(record);
    record = [];
    if (records.length > MAX_STATEMENT_ROWS + 1) throw new Error('Use a CSV with at most 2,000 transactions.');
  }

  for (let i = 0; i < text.length; i++) {
    const char = text.charAt(i);
    if (quote === 'inside') {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quote = 'closed';
      } else {
        field += char;
      }
    } else if (char === ',') {
      endField();
    } else if (char === '\n' || char === '\r') {
      endRecord();
      if (char === '\r' && text[i + 1] === '\n') i++;
    } else if (char === '"' && quote === null && !field.trim()) {
      field = '';
      quote = 'inside';
    } else if (quote === 'closed' ? char.trim() !== '' : char === '"') {
      throw new Error('The CSV contains a misplaced quotation mark.');
    } else if (quote !== 'closed') {
      field += char;
    }
  }

  if (quote === 'inside') throw new Error('The CSV contains an unclosed quotation mark.');
  if (quote === 'closed' || record.length || field.trim()) endRecord();
  const [headers, ...rows] = records;
  if (!headers || headers.length < 2 || headers.length > 100) {
    throw new Error('Use a comma-separated CSV with a header row and 2 to 100 columns.');
  }
  if (!rows.some((row) => row.some(Boolean))) throw new Error('The CSV contains no transactions.');
  return { headers, rows };
}

function dateFromCell(value: string, format: StatementMapping['dateFormat']): string | null {
  const parts = value.split(/[-/.]/);
  if (parts.length !== 3) return null;
  const [year = '', month = '', day = ''] =
    format === 'ymd' ? parts : format === 'dmy' ? [parts[2], parts[1], parts[0]] : [parts[2], parts[0], parts[1]];
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month) || !/^\d{1,2}$/.test(day)) return null;
  const iso = [year, month.padStart(2, '0'), day.padStart(2, '0')].join('-');
  const instant = new Date(iso);
  return Number.isFinite(+instant) && instant.toISOString().slice(0, 10) === iso ? iso : null;
}

function amountFromCell(value: string): number | null {
  const parentheses = /^\(.+\)$/.test(value);
  const normalized = parentheses ? '-' + value.slice(1, -1).trim() : value;
  if (!/^[+-]?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(normalized)) return null;
  const [whole, fraction = ''] = normalized.replace(/[,+-]/g, '').split('.');
  const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(minor)) return null;
  return normalized.startsWith('-') ? -minor : minor;
}

type Candidate = {
  amount: number;
  kind: 'expense' | 'income';
  note: string | null;
  occurredAt: string;
};

type ExistingTransaction = Pick<Candidate, 'amount' | 'note' | 'occurredAt'> & { kind: string };
type StatementRow =
  | ({ record: number; status: 'invalid'; reason: string } & { [K in keyof Candidate]?: undefined })
  | ({ record: number; status: 'ready' | 'duplicate'; reason?: string } & Candidate);

function fingerprint(row: ExistingTransaction) {
  const note = row.note?.trim().replace(/\s+/g, ' ').toLowerCase() ?? '';
  return JSON.stringify([row.occurredAt.slice(0, 10), row.kind, row.amount, note]);
}

export function classifyStatement(
  statement: ReturnType<typeof parseStatement>,
  mapping: StatementMapping,
  existing: ExistingTransaction[],
): StatementRow[] {
  const { headers, rows } = statement;
  const { date, note, amount, debit, credit } = mapping;
  const columns = [date, note, amount, debit, credit].filter((value): value is number => value != null);
  if (columns.some((column) => column >= headers.length) || new Set(columns).size !== columns.length) {
    throw new Error('Map each field to a different column in this file.');
  }
  const matches = new Set(existing.map(fingerprint));
  const seen = new Set<string>();
  return rows.flatMap((cells, index): StatementRow[] => {
    if (!cells.some(Boolean)) return [];
    const record = index + 2;
    const invalid = (reason: string): StatementRow[] => [{ record, status: 'invalid', reason }];
    if (cells.length !== headers.length) return invalid('Column count differs from the header.');
    const day = dateFromCell(cells[date] ?? '', mapping.dateFormat);
    if (!day) return invalid('Invalid date for the selected format.');
    const description = note == null ? null : cells[note] || null;
    if (description && description.length > 500) return invalid('Description exceeds 500 characters.');

    let signed: number | null;
    if (amount != null) {
      const value = amountFromCell(cells[amount] ?? '');
      signed = value == null ? null : value * (mapping.negativeIsExpense ? 1 : -1);
    } else {
      const debitValue = debit == null ? '' : cells[debit];
      const creditValue = credit == null ? '' : cells[credit];
      const withdrawal = debitValue ? amountFromCell(debitValue) : 0;
      const deposit = creditValue ? amountFromCell(creditValue) : 0;
      signed = withdrawal != null && deposit != null && !(withdrawal && deposit)
        ? Math.abs(deposit) - Math.abs(withdrawal)
        : null;
    }
    if (!signed) return invalid('Enter a nonzero amount in the mapped amount or debit/credit fields.');

    const candidate: Candidate = {
      amount: Math.abs(signed),
      kind: signed < 0 ? 'expense' : 'income',
      note: description,
      occurredAt: day + 'T00:00:00.000Z',
    };
    const key = fingerprint(candidate);
    const reason = matches.has(key) ? 'Matches an existing transaction.' : seen.has(key) ? 'Repeated in this file.' : undefined;
    seen.add(key);
    return [{ ...candidate, record, status: reason ? 'duplicate' : 'ready', reason }];
  });
}
