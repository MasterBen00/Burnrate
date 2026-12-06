import Link from 'next/link';
import type { Route } from 'next';
import { NavBar } from '@/app/_components/NavBar';
import { TransactionFilters } from './_components/TransactionFilters';
import { TransactionTable, type TransactionRow } from '@/features/expenses/components/server/TransactionTable';
import { transactionsFiltered } from '@/features/expenses/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { HistoryFiltersSchema } from '@/features/expenses/dto';
import { requireUser } from '@/core/auth/session';
import { listTags, tagsByTransactionIds } from '@/features/tags/queries';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 25;

function buildPageUrl(newPage: number, sp: Record<string, string | string[] | undefined>) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) {
    if (k !== 'page' && typeof v === 'string') params.set(k, v);
  }
  params.set('page', String(newPage));
  return '/transactions?' + params.toString();
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function TransactionsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const sp = await searchParams;

  const from =
    typeof sp.from === 'string'
      ? sp.from
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const to = typeof sp.to === 'string' ? sp.to : new Date().toISOString().slice(0, 10);
  const accountId = typeof sp.accountId === 'string' ? sp.accountId : '';
  const categoryId = typeof sp.categoryId === 'string' ? sp.categoryId : '';
  const rawKind = typeof sp.kind === 'string' ? sp.kind : '';
  const kindParsed = HistoryFiltersSchema.shape.kind.safeParse(rawKind);
  const kind = kindParsed.success ? (kindParsed.data ?? '') : '';
  const q = typeof sp.q === 'string' ? sp.q : '';
  const tagIdsParam = typeof sp.tagIds === 'string' ? sp.tagIds : '';
  const tagIds = tagIdsParam ? tagIdsParam.split(',').filter(Boolean) : [];
  const page = typeof sp.page === 'string' ? Math.max(1, parseInt(sp.page, 10)) : 1;

  const [{ rows: txRows, total }, accounts, categories, availableTags] = await Promise.all([
    transactionsFiltered(user.id, { from, to, accountId, categoryId, kind, q, tagIds, page, limit: PAGE_SIZE }),
    listAccountsForSelector(user.id),
    listCategoriesForSelector(user.id),
    listTags(user.id),
  ]);

  const acctName = new Map(accounts.map((a) => [a.id, a.name]));
  const catName = new Map(categories.map((c) => [c.id, c.name]));
  const tagMap = await tagsByTransactionIds(user.id, txRows.map((r) => r.id));

  const rows: TransactionRow[] = txRows.map((t) => ({
    id: t.id,
    kind: t.kind,
    amount: t.amount,
    currency: t.currency,
    accountName: acctName.get(t.accountId) ?? '—',
    categoryName: t.categoryId ? (catName.get(t.categoryId) ?? null) : null,
    toAccountName: t.toAccountId ? (acctName.get(t.toAccountId) ?? null) : null,
    note: t.note,
    occurredAt: t.occurredAt,
    tags: tagMap.get(t.id) ?? [],
  }));

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <main className="container mx-auto max-w-6xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-6 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-3xl font-semibold text-foreground">Transactions</h1>
          <Link href={'/transactions/import' as Route} className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-accent">Import bank statement</Link>
        </div>
        <p className="text-sm text-muted-foreground">
          {total} transaction{total !== 1 ? 's' : ''} found
        </p>
      </header>
      <div className="mb-6">
        <TransactionFilters
          accounts={accounts}
          categories={categories.map((c) => ({ id: c.id, name: c.name, depth: c.depth }))}
          availableTags={availableTags}
          current={{ from, to, accountId, categoryId, kind, q, tagIds }}
        />
      </div>
      <TransactionTable rows={rows} emptyMessage="No transactions match these filters." />
      {totalPages > 1 && (
        <div className="mt-4 flex items-center gap-4 text-sm">
          {page > 1 && (
            <Link
              href={buildPageUrl(page - 1, sp) as Route}
              className="text-muted-foreground hover:text-foreground"
            >
              ← Previous
            </Link>
          )}
          <span className="text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <Link
              href={buildPageUrl(page + 1, sp) as Route}
              className="text-muted-foreground hover:text-foreground"
            >
              Next →
            </Link>
          )}
        </div>
      )}
    </main>
  );
}
