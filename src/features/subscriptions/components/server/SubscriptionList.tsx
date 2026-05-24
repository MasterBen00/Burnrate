import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { listSubscriptions } from '@/features/subscriptions/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { SubscriptionCard } from '@/features/subscriptions/components/client/SubscriptionCard';

type Props = {
  userId: string;
};

export async function SubscriptionList({ userId }: Props) {
  const [subs, accountList, categoryList] = await Promise.all([
    listSubscriptions(userId),
    listAccountsForSelector(userId),
    listCategoriesForSelector(userId),
  ]);

  const accounts = accountList.map((a) => ({ id: a.id, name: a.name }));
  const categories = categoryList.map((c) => ({ id: c.id, name: c.name, depth: c.depth }));

  const active = subs.filter((s) => s.canceledAt === null);
  const canceled = subs.filter((s) => s.canceledAt !== null);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Active ({active.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {active.length === 0 ? (
            <p className="text-sm text-fg-muted">No active subscriptions yet.</p>
          ) : (
            active.map((sub) => (
              <SubscriptionCard
                key={sub.id}
                subscription={sub}
                accounts={accounts}
                categories={categories}
              />
            ))
          )}
        </CardContent>
      </Card>

      {canceled.length > 0 ? (
        <details className="group">
          <summary className="cursor-pointer rounded-md px-2 py-1.5 text-sm font-medium text-fg-muted hover:bg-bg-elev-2 hover:text-foreground">
            Canceled ({canceled.length})
          </summary>
          <div className="mt-3 space-y-3">
            {canceled.map((sub) => (
              <SubscriptionCard
                key={sub.id}
                subscription={sub}
                accounts={accounts}
                categories={categories}
              />
            ))}
          </div>
        </details>
      ) : null}
    </div>
  );
}
