import { RuleCard } from '@/features/recurring/components/client/RuleCard';
import { listRecurringRules } from '@/features/recurring/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';

export async function RecurringRulesList() {
  const [rules, accounts, categories] = await Promise.all([
    listRecurringRules(true),
    listAccountsForSelector(),
    listCategoriesForSelector(),
  ]);

  const accountOpts = accounts.map((a) => ({ id: a.id, name: a.name, currency: a.currency }));
  const categoryOpts = categories.map((c) => ({ id: c.id, name: c.name }));

  if (rules.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-bg-elev-1 p-8 text-center">
        <p className="text-sm text-muted-foreground">
          No recurring rules yet. They power section 7 of your AI export.
        </p>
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
