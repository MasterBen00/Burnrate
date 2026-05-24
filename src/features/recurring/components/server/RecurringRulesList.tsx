import { Repeat } from 'lucide-react';
import { RuleCard } from '@/features/recurring/components/client/RuleCard';
import { listRecurringRules } from '@/features/recurring/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';

export async function RecurringRulesList({ userId }: { userId: string }) {
  const [rules, accounts, categories] = await Promise.all([
    listRecurringRules(userId, true),
    listAccountsForSelector(userId),
    listCategoriesForSelector(userId),
  ]);

  const accountOpts = accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }));
  const categoryOpts = categories.map((c) => ({ id: c.id, name: c.name }));

  if (rules.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-bg-elev-1 px-6 py-12 text-center">
        <span className="grid h-12 w-12 place-items-center rounded-full border border-border bg-bg-elev-2 text-muted-foreground">
          <Repeat className="h-5 w-5" aria-hidden />
        </span>
        <div className="space-y-1">
          <p className="text-sm font-medium text-foreground">No recurring rules yet</p>
          <p className="mx-auto max-w-sm text-xs text-muted-foreground">
            Declare rent, salary, or subscriptions on the left. Each rule auto-populates Section 7 of
            your AI export with expected vs actual variance.
          </p>
        </div>
      </div>
    );
  }

  const active = rules.filter((r) => r.pausedAt === null);
  const paused = rules.filter((r) => r.pausedAt !== null);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Active rules</h2>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground">No active rules.</p>
        ) : (
          <ul className="grid gap-3">
            {active.map((rule) => (
              <RuleCard key={rule.id} rule={rule} accounts={accountOpts} categories={categoryOpts} />
            ))}
          </ul>
        )}
      </section>

      {paused.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground">Paused</h2>
          <ul className="grid gap-3">
            {paused.map((rule) => (
              <RuleCard key={rule.id} rule={rule} accounts={accountOpts} categories={categoryOpts} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
