import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { toMajorUnits } from '@/core/lib/money';
import { DeleteTransactionButton } from '@/features/expenses/components/client/DeleteTransactionButton';
import { type TransactionKindSchema } from '@/core/domain/transaction';
import type { Tag } from '@/core/domain/tag';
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
  tags?: Tag[];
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

  const amountColorMap: Record<string, string> = {
    income: 'text-positive',
    expense: 'text-danger',
    transfer: 'text-foreground',
  };

  const describe = (row: TransactionRow) =>
    row.kind === 'transfer' ? `Transfer to ${row.toAccountName ?? '?'}` : row.categoryName ?? '-';

  return (
    <>
      <ul className="space-y-2 sm:hidden">
        {rows.map((row) => {
          const major = toMajorUnits(row.amount, row.currency);
          const description = describe(row);
          return (
            <li
              key={row.id}
              className="rounded-lg border border-border bg-card px-4 py-3 shadow-card"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{description}</p>
                  {row.note && (
                    <p className="truncate text-xs text-muted-foreground">{row.note}</p>
                  )}
                  {row.tags && row.tags.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {row.tags.map((tag) => (
                        <span
                          key={tag.id}
                          className="inline-flex items-center gap-1 rounded-full bg-bg-elev-2 px-1.5 py-0.5 text-[10px] text-fg-muted"
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: tag.color ?? '#94a3b8' }}
                            aria-hidden
                          />
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <p
                  className={`numeric shrink-0 text-sm tabular-nums ${amountColorMap[row.kind] ?? 'text-foreground'}`}
                >
                  {row.currency} {major.toFixed(2)}
                </p>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
                <span className="truncate">
                  {new Date(row.occurredAt).toLocaleDateString('en-GB')} · {row.accountName}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <Link
                    href={`/transactions/${row.id}/edit`}
                    aria-label="Edit transaction"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground"
                  >
                    <Pencil size={12} />
                  </Link>
                  <DeleteTransactionButton id={row.id} />
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="hidden overflow-x-auto rounded-lg border border-border bg-card shadow-card sm:block">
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
              const description = describe(row);

              return (
                <tr key={row.id} className="border-b border-border transition-colors last:border-b-0 hover:bg-bg-elev-1/70">
                  <td className="px-4 py-3 align-top text-muted-foreground">
                    {new Date(row.occurredAt).toLocaleDateString('en-GB')}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <span>{description}</span>
                    {row.note && <span className="text-muted-foreground"> / {row.note}</span>}
                    {row.tags && row.tags.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {row.tags.map((tag) => (
                          <span
                            key={tag.id}
                            className="inline-flex items-center gap-1 rounded-full bg-bg-elev-2 px-1.5 py-0.5 text-[10px] text-fg-muted"
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: tag.color ?? '#94a3b8' }}
                              aria-hidden
                            />
                            {tag.name}
                          </span>
                        ))}
                      </div>
                    ) : null}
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
    </>
  );
}
