'use client';

import { useRouter } from 'next/navigation';
import { type ChangeEvent, type FormEvent, useState } from 'react';
import { Button } from '@/components/ui/button';
import { db } from '@/core/dexie/db';
import { invalidateSync } from '@/core/dexie/sync';
import type { StatementMapping } from '@/features/expenses/dto';
import { importBankStatement, previewBankStatement, undoBankStatement } from '@/features/expenses/statement-actions';
import { MAX_STATEMENT_BYTES, parseStatement } from '@/features/expenses/statement';

type Account = { id: string; name: string; currency: string };
type Batch = { id: string; accountName: string; importedCount: number; createdAt: string; undoneAt: string | null };
type Preview = NonNullable<Awaited<ReturnType<typeof previewBankStatement>>['data']>;
type Column = 'date' | 'amount' | 'note' | 'debit' | 'credit';
type Selection = Record<Column, number | null>;

const emptyColumns: Selection = { date: null, amount: null, note: null, debit: null, credit: null };
const selectClass = 'h-10 w-full rounded-md border border-input bg-background px-3 text-sm';

function suggestColumns(headers: string[]): Selection {
  const labels = headers.map((label) => label.toLowerCase().replace(/[^a-z]/g, ''));
  const first = (...names: string[]) => {
    const match = labels.findIndex((label) => names.includes(label));
    return match === -1 ? null : match;
  };
  return {
    date: first('date', 'transactiondate', 'postingdate', 'posted', 'valuedate', 'bookingdate'),
    amount: first('amount', 'net', 'netamount', 'transactionamount'),
    note: first('description', 'note', 'memo', 'details', 'payee', 'narration'),
    debit: first('debit', 'debits', 'debitamount', 'withdrawal', 'withdrawals'),
    credit: first('credit', 'credits', 'creditamount', 'deposit', 'deposits'),
  };
}

export function StatementImport({ accounts, batches }: { accounts: Account[]; batches: Batch[] }) {
  const router = useRouter();
  const [file, setFile] = useState<{ csv: string; headers: string[] } | null>(null);
  const [columns, setColumns] = useState<Selection>(emptyColumns);
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');
  const [dateFormat, setDateFormat] = useState<StatementMapping['dateFormat']>('ymd');
  const [amountStyle, setAmountStyle] = useState<'signed' | 'split'>('signed');
  const [negativeIsExpense, setNegativeIsExpense] = useState(true);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [confirmUndo, setConfirmUndo] = useState<string | null>(null);

  function changeMapping(change: () => void) {
    change();
    setPreview(null);
    setError('');
  }

  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.currentTarget.files?.[0];
    setError('');
    setMessage('');
    setFile(null);
    setPreview(null);
    if (!selected) return;
    setBusy(true);
    try {
      if (selected.size > MAX_STATEMENT_BYTES) throw new Error('Use a CSV smaller than 256 KB.');
      const csv = await selected.text();
      const { headers } = parseStatement(csv);
      const suggested = suggestColumns(headers);
      setFile({ csv, headers });
      setColumns(suggested);
      setAmountStyle(suggested.amount == null && suggested.debit != null && suggested.credit != null ? 'split' : 'signed');
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not read the selected file.');
    } finally {
      setBusy(false);
    }
  }

  function request() {
    if (!file || !accountId || columns.date == null) return null;
    const mapping: StatementMapping = {
      accountId,
      date: columns.date,
      note: columns.note,
      amount: amountStyle === 'signed' ? columns.amount : null,
      debit: amountStyle === 'split' ? columns.debit : null,
      credit: amountStyle === 'split' ? columns.credit : null,
      negativeIsExpense,
      dateFormat,
    };
    return { csv: file.csv, mapping };
  }

  async function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = request();
    if (!input) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await previewBankStatement(input);
      if (result.data) setPreview(result.data);
      else setError(result.error);
    } catch {
      setError('Could not preview the file. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  async function commit() {
    const input = request();
    if (!input || !preview) return;
    setBusy(true);
    setError('');
    try {
      const result = await importBankStatement({ ...input, batchId: preview.batchId, signature: preview.signature });
      if (!result.data) {
        setError(result.error);
        return;
      }
      const imported = result.data.transactions;
      const first = imported[0];
      if (first) {
        try {
          await db.transactions.bulkPut(imported);
          invalidateSync(first.userId);
        } catch {
          // The server already saved the import. The cache can refresh later.
        }
      }
      setPreview(null);
      setMessage(`Imported ${result.data.count} transactions.`);
      router.refresh();
    } catch {
      setError('Could not finish the import. Retry using this preview.');
    } finally {
      setBusy(false);
    }
  }

  async function undo(id: string) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await undoBankStatement(id);
      if (!result.data) {
        setError(result.error);
        return;
      }
      try {
        await db.transactions.bulkDelete(result.data);
        invalidateSync();
      } catch {
        // The server already removed the batch. The cache can refresh later.
      }
      const count = result.data.length;
      setPreview(null);
      setMessage(`Import undone. Removed ${count} transaction${count === 1 ? '' : 's'}.`);
      setConfirmUndo(null);
      router.refresh();
    } catch {
      setError('Could not undo the import. Try again.');
    } finally {
      setBusy(false);
    }
  }

  function columnSelect(column: Column, label: string, required = true) {
    return (
      <label className="space-y-1 text-sm">
        <span>{label}</span>
        <select
          className={selectClass}
          value={columns[column] ?? ''}
          onChange={(event) => changeMapping(() => setColumns({ ...columns, [column]: event.target.value === '' ? null : Number(event.target.value) }))}
          required={required}
        >
          <option value="">{required ? 'Choose a column' : 'Skip column'}</option>
          {file?.headers.map((name, index) => <option key={index} value={index}>{name || `Column ${index + 1}`}</option>)}
        </select>
      </label>
    );
  }

  const ready = preview?.rows.filter((row) => row.status === 'ready').length ?? 0;
  const duplicates = preview?.rows.filter((row) => row.status === 'duplicate').length ?? 0;
  const invalid = preview?.rows.filter((row) => row.status === 'invalid').length ?? 0;

  return (
    <div className="space-y-6">
      <form onSubmit={review} className="rounded-xl border bg-card p-4 sm:p-6">
        <fieldset className="space-y-4" disabled={busy || accounts.length === 0}>
          <label className="block space-y-2 text-sm">
            <span>Statement CSV</span>
            <input type="file" accept=".csv,text/csv" onChange={loadFile} className="block max-w-full text-sm" />
          </label>
          <p className="text-sm text-muted-foreground">
            Use a comma-separated file with column headers and up to 2,000 transactions. Amounts use the selected account’s currency.{' '}
            <a href="/statement-sample.csv" download className="font-medium text-foreground underline underline-offset-4">
              Download a sample CSV
            </a>
          </p>
          {file && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span>Account</span>
                  <select className={selectClass} value={accountId} onChange={(event) => changeMapping(() => setAccountId(event.target.value))} required>
                    {accounts.map((account) => <option key={account.id} value={account.id}>{account.name} ({account.currency})</option>)}
                  </select>
                </label>
                <label className="space-y-1 text-sm">
                  <span>Date format</span>
                  <select className={selectClass} value={dateFormat} onChange={(event) => changeMapping(() => setDateFormat(event.target.value as StatementMapping['dateFormat']))}>
                    <option value="ymd">Year / month / day</option>
                    <option value="dmy">Day / month / year</option>
                    <option value="mdy">Month / day / year</option>
                  </select>
                </label>
                {columnSelect('date', 'Date column')}
                {columnSelect('note', 'Description column (optional)', false)}
                <label className="space-y-1 text-sm">
                  <span>Amount layout</span>
                  <select className={selectClass} value={amountStyle} onChange={(event) => changeMapping(() => setAmountStyle(event.target.value === 'split' ? 'split' : 'signed'))}>
                    <option value="signed">One signed amount column</option>
                    <option value="split">Separate debit and credit columns</option>
                  </select>
                </label>
                {amountStyle === 'signed' ? (
                  <>
                    {columnSelect('amount', 'Amount column')}
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={negativeIsExpense} onChange={(event) => changeMapping(() => setNegativeIsExpense(event.target.checked))} />
                      Negative amounts are expenses
                    </label>
                  </>
                ) : (
                  <>{columnSelect('debit', 'Debit column')}{columnSelect('credit', 'Credit column')}</>
                )}
              </div>
              <Button type="submit">Preview import</Button>
            </>
          )}
        </fieldset>
        {accounts.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Create an active account to import a statement.</p>}
      </form>
      {error && <p role="alert" className="rounded-md border p-3 text-sm text-destructive">{error}</p>}
      {message && <p role="status" className="rounded-md border p-3 text-sm">{message}</p>}
      {preview && (
        <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6" aria-labelledby="preview-title">
          <h2 id="preview-title" className="text-lg font-semibold">Import preview</h2>
          <p className="text-sm">{ready} ready · {duplicates} duplicate · {invalid} invalid</p>
          <p className="text-sm text-muted-foreground">Only ready rows will be imported. Duplicate checks compare date, direction, amount and description in this account, including repeats in the file.</p>
          <div className="max-h-96 overflow-auto rounded-md border">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-card"><tr className="border-b">
                <th className="p-2">Record</th><th className="p-2">Date</th><th className="p-2">Description</th><th className="p-2">Amount</th><th className="p-2">Status</th>
              </tr></thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.record} className="border-b last:border-0">
                    <td className="p-2">{row.record}</td><td className="whitespace-nowrap p-2">{row.occurredAt?.slice(0, 10)}</td>
                    <td className="max-w-64 break-words p-2">{row.note}</td>
                    <td className="whitespace-nowrap p-2">{row.amount == null ? '' : `${row.kind === 'expense' ? '-' : '+'}${(row.amount / 100).toFixed(2)} ${preview.currency}`}</td>
                    <td className="p-2"><span className="capitalize">{row.status}</span>{row.reason && <span className="block text-muted-foreground">{row.reason}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button disabled={busy || !ready} onClick={commit}>Import {ready} transactions</Button>
        </section>
      )}
      {batches.length > 0 && (
        <section className="space-y-3 rounded-xl border bg-card p-4 sm:p-6" aria-labelledby="batch-title">
          <h2 id="batch-title" className="text-lg font-semibold">Import history</h2>
          <ul className="divide-y">
            {batches.map((batch) => (
              <li key={batch.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium">{batch.accountName}</p>
                  <p className="text-muted-foreground">{batch.createdAt.slice(0, 10)} · {batch.importedCount} transactions</p>
                </div>
                {batch.undoneAt ? <span className="text-muted-foreground">Undone</span> : confirmUndo === batch.id ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span>Remove transactions from this batch?</span>
                    <Button size="sm" variant="outline" onClick={() => setConfirmUndo(null)} disabled={busy}>Cancel</Button>
                    <Button size="sm" variant="danger" onClick={() => undo(batch.id)} disabled={busy}>Remove batch</Button>
                  </div>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => setConfirmUndo(batch.id)} disabled={busy}>Undo import</Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
