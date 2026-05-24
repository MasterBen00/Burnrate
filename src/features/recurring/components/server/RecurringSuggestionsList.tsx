import { and, eq, isNull } from 'drizzle-orm';
import { Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Money } from '@/components/ui/money';
import { db } from '@/core/db/client';
import { accounts, categories, recurringRules, transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { CategorySchema, type Category } from '@/core/domain/category';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
import { AccountSchema, type Account } from '@/core/domain/account';
import {
  suggestRecurringRules,
  type RecurringSuggestion,
} from '@/core/analytics/metrics/recurringSuggestions';
import { nowIso } from '@/core/lib/dates';
import { dayOfWeekLabel } from '@/features/recurring/labels';
import { AcceptSuggestionButton } from '@/features/recurring/components/client/AcceptSuggestionButton';
import type { CreateRecurringRuleInput } from '@/features/recurring/dto';

type Props = { userId: string };

function ordinal(n: number): string {
  const suffixes = ['th', 'st', 'nd', 'rd'] as const;
  const v = n % 100;
  const suffix = suffixes[(v - 20) % 10] ?? suffixes[v] ?? 'th';
  return `${n}${suffix}`;
}

function cadenceSummary(s: RecurringSuggestion): string {
  if (s.cadence === 'monthly') {
    return s.typicalDayOfMonth !== null
      ? `≈ ${ordinal(s.typicalDayOfMonth)} of each month`
      : 'About once a month';
  }
  const label = dayOfWeekLabel(s.typicalDayOfWeek);
  return label !== '—' ? `Every ${label}` : 'About once a week';
}

function buildRuleInput(
  suggestion: RecurringSuggestion,
  fallbackAccountId: string,
  todayIso: string,
): CreateRecurringRuleInput {
  return {
    label: `${suggestion.categoryName} (suggested)`,
    amount: suggestion.medianAmount,
    currency: suggestion.currency,
    accountId: suggestion.accountId || fallbackAccountId,
    categoryId: suggestion.categoryId,
    kind: suggestion.kind,
    cadence: suggestion.cadence,
    dayOfMonth: suggestion.cadence === 'monthly' ? suggestion.typicalDayOfMonth ?? 1 : null,
    dayOfWeek: suggestion.cadence === 'weekly' ? suggestion.typicalDayOfWeek ?? 1 : null,
    startDate: todayIso,
    endDate: null,
  };
}

export async function RecurringSuggestionsList({ userId }: Props) {
  const [txRows, catRows, ruleRows, acctRows] = await Promise.all([
    db.select().from(transactions).where(eq(transactions.userId, userId)),
    db.select().from(categories).where(eq(categories.userId, userId)),
    db.select().from(recurringRules).where(eq(recurringRules.userId, userId)),
    db
      .select()
      .from(accounts)
      .where(and(eq(accounts.userId, userId), isNull(accounts.archivedAt))),
  ]);

  const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
  const cat: Category[] = catRows.map((r) => CategorySchema.parse(r));
  const rules: RecurringRule[] = ruleRows.map((r) => RecurringRuleSchema.parse(r));
  const acct: Account[] = acctRows.map((r) => AccountSchema.parse(r));

  const todayIso = nowIso();
  const suggestions = suggestRecurringRules({
    transactions: tx,
    existingRules: rules,
    categories: cat,
    now: todayIso,
  });

  if (suggestions.length === 0) return null;
  const fallbackAccount = acct[0]?.id ?? '';
  if (!fallbackAccount) return null;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent" />
          Suggested rules
        </CardTitle>
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {suggestions.length} pattern{suggestions.length === 1 ? '' : 's'}
        </span>
      </CardHeader>
      <CardContent className="space-y-3">
        {suggestions.map((s) => {
          const input = buildRuleInput(s, fallbackAccount, todayIso);
          return (
            <div
              key={s.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-bg-elev-1 p-3"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-medium text-foreground">{s.categoryName}</span>
                  <span className="text-[10px] uppercase tracking-[0.08em] text-fg-muted">
                    {s.kind}
                  </span>
                </div>
                <p className="text-sm text-fg-muted">
                  Median{' '}
                  <Money minor={s.medianAmount} currency={s.currency} className="text-foreground" />{' '}
                  · {cadenceSummary(s)} · {s.occurrences} occurrences in the last 180 days
                </p>
                <p className="text-[11px] text-fg-subtle">
                  Confidence {(s.confidence * 100).toFixed(0)}%. Accept to start tracking — you can
                  edit the rule afterward.
                </p>
              </div>
              <AcceptSuggestionButton input={input} />
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
