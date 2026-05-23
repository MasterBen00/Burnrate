import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { toMajorUnits } from '@/core/lib/money';
import { DeleteTransactionButton } from '@/features/expenses/components/client/DeleteTransactionButton';
import { type TransactionKindSchema } from '@/core/domain/transaction';
import type { z } from 'zod';

type TransactionKind = z.infer<typeof TransactionKindSchema>;

export type TransactionRow = {
  id: string;
  kind: TransactionKind;
  amount: number;
  currency: string;
  accountName: string;
  categoryName: string | null;
  toAccountName: string | null;
  note: string | null;
  occurredAt: string;
};

type Props = {
  rows: TransactionRow[];
  emptyMessage?: string;
  showFilters?: boolean;
};

export function TransactionTable({ rows, emptyMessage, showFilters: _showFilters = false }: Props) {
  if (rows.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border bg-bg-elev-1 p-8 text-center text-sm text-muted-foreground">
        {emptyMessage ?? 'No transactions found.'}
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card shadow-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-bg-elev-1/60">
            <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Date</th>
            <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Description</th>
            <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Amount</th>
            <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Account</th>
            <th className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const major = toMajorUnits(row.amount, row.currency);
            const amountColorMap: Record<string, string> = {
              income: 'text-positive',
              expense: 'text-danger',
              transfer: 'text-foreground',
            };

            const description =
              row.kind === 'transfer'
                ? `Transfer to ${row.toAccountName ?? '?'}`
                : row.categoryName ?? '-';

            return (
              <tr key={row.id} className="border-b border-border transition-colors last:border-b-0 hover:bg-bg-elev-1/70">
                <td className="px-4 py-3 align-top text-muted-foreground">
                  {new Date(row.occurredAt).toLocaleDateString('en-GB')}
                </td>
                <td className="px-4 py-3 align-top">
                  <span>{description}</span>
                  {row.note && <span className="text-muted-foreground"> / {row.note}</span>}
                </td>
                <td className={`numeric px-4 py-3 align-top ${amountColorMap[row.kind] ?? 'text-foreground'}`}>
                  {row.currency} {major.toFixed(2)}
                </td>
                <td className="px-4 py-3 align-top">{row.accountName}</td>
                <td className="px-4 py-3 align-top">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/transactions/${row.id}/edit`}
                      aria-label="Edit transaction"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground"
                    >
                      <Pencil size={14} />
                    </Link>
                    <DeleteTransactionButton id={row.id} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
