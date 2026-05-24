import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { transactionById } from '@/features/expenses/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { listRecurringRules } from '@/features/recurring/queries';
import { listTags, tagsForTransaction } from '@/features/tags/queries';
import { EditTransactionClient } from '@/features/expenses/components/client/EditTransactionClient';
import { toMajorUnits } from '@/core/lib/money';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export default async function EditTransactionPage({ params }: Props) {
  const user = await requireUser();
  const { id } = await params;
  const [tx, accounts, flatCats, recurringRules, availableTags, currentTags] = await Promise.all([
    transactionById(user.id, id),
    listAccountsForSelector(user.id),
    listCategoriesForSelector(user.id),
    listRecurringRules(user.id, true),
    listTags(user.id),
    tagsForTransaction(user.id, id),
  ]);

  if (!tx) notFound();

  const editableKinds = ['expense', 'income', 'transfer', 'recurring_instance'] as const;
  if (!editableKinds.includes(tx.kind as (typeof editableKinds)[number])) notFound();
  const txKind = tx.kind === 'recurring_instance' ? 'expense' : (tx.kind as 'expense' | 'income' | 'transfer');

  const categories = flatCats.map((c) => ({ id: c.id, name: c.name, depth: c.depth }));
  const amountDisplay = String(toMajorUnits(tx.amount, tx.currency));
  const date = tx.occurredAt.slice(0, 10);

  return (
    <main className="container mx-auto max-w-4xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <h1 className="text-3xl font-semibold text-foreground">Edit transaction</h1>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Update transaction</CardTitle>
        </CardHeader>
        <CardContent>
          <EditTransactionClient
            transactionId={tx.id}
            accounts={accounts}
            categories={categories}
            initialValues={{
              kind: txKind,
              amountDisplay,
              accountId: tx.accountId,
              toAccountId: tx.toAccountId ?? '',
              categoryId: tx.categoryId ?? '',
              note: tx.note ?? '',
              date,
              sourceRuleId: tx.sourceRuleId ?? '',
            }}
            recurringRules={recurringRules}
            userId={user.id}
            availableTags={availableTags}
            initialTagIds={currentTags.map((t) => t.id)}
          />
        </CardContent>
      </Card>
    </main>
  );
}
