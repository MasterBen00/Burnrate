'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { StatementMapping } from '@/features/expenses/dto';
import { classifyStatement, parseStatement } from '@/features/expenses/statement';

const mapping: StatementMapping = {
  accountId: 'sample', date: 0, amount: 1, note: 2, dateFormat: 'ymd', negativeIsExpense: true,
};

export function SampleStatement() {
  const [rows, setRows] = useState<ReturnType<typeof classifyStatement>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function load() {
    setBusy(true);
    setError(false);
    try {
      const response = await fetch('/statement-sample.csv');
      if (!response.ok) throw new Error('Sample unavailable');
      const statement = parseStatement(await response.text());
      const firstExpense = classifyStatement(statement, mapping, []).find(
        (row) => row.status === 'ready' && row.kind === 'expense',
      );
      if (!firstExpense || firstExpense.status !== 'ready') throw new Error('Missing sample expense');
      setRows(classifyStatement(statement, mapping, [firstExpense]));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border bg-card p-5 sm:p-7" aria-labelledby="statement-example">
      <h2 id="statement-example" className="text-xl font-semibold">Try a sample statement</h2>
      <p className="text-sm leading-6 text-muted-foreground">
        See which rows Burnrate would import when one expense is already in the account.
        This example uses fictional transactions.
      </p>
      {!rows.length && (
        <Button type="button" variant="outline" disabled={busy} onClick={load}>
          {busy ? 'Loading sample…' : 'Preview sample CSV'}
        </Button>
      )}
      {error && <p role="alert" className="text-sm text-muted-foreground">Could not load the sample. Try again.</p>}
      {rows.length > 0 && (
        <ul className="divide-y rounded-md border" aria-label="Sample statement preview" aria-live="polite">
          {rows.map((row) => (
            <li key={row.record} className="space-y-1 px-3 py-2 text-sm">
              <p className="font-medium">{row.note || `CSV row ${row.record}`}</p>
              <p className="text-muted-foreground">
                {row.status === 'ready' ? 'Ready to import' : row.reason}
                {row.amount !== undefined && ` · ${row.kind === 'expense' ? '−' : '+'}${(row.amount / 100).toFixed(2)}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
