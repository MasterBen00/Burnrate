import { listAccountsWithBalances } from '@/features/accounts/queries';
import { listCategories } from '@/features/categories/queries';
import { transactionsFiltered } from '@/features/expenses/queries';
import { loadDashboard } from '@/features/dashboard/queries';
import { listBudgets } from '@/features/budgets/queries';
import { listTags, tagsByTransactionIds } from '@/features/tags/queries';
import { db } from '@/core/db/client';
import { goals, recurringRules, subscriptions } from '@/core/db/schema';
import { RecurringRuleSchema } from '@/core/domain/recurringRule';
import { GoalSchema } from '@/core/domain/goal';
import { SubscriptionSchema } from '@/core/domain/subscription';
import { eq } from 'drizzle-orm';
import { resolvePeriod } from '@/core/lib/periods';
import { ensureDefaults } from '@/core/db/seed';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';

export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    await ensureDefaults(user.id);

    const url = new URL(request.url);
    const since = url.searchParams.get('since');
    const limit = Number(url.searchParams.get('limit') ?? 500);
    const range = resolvePeriod('this-month');

    const [accounts, categories, txResult, dashboard, budgets, tags, ruleRows, goalRows, subscriptionRows] = await Promise.all([
      listAccountsWithBalances(user.id, false),
      listCategories(user.id, false),
      transactionsFiltered(user.id, {
        page: 1,
        limit: Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 1000) : 500,
      }),
      loadDashboard(user.id, range),
      listBudgets(user.id),
      listTags(user.id),
      db.select().from(recurringRules).where(eq(recurringRules.userId, user.id)),
      db.select().from(goals).where(eq(goals.userId, user.id)),
      db.select().from(subscriptions).where(eq(subscriptions.userId, user.id)),
    ]);

    const transactions = since
      ? txResult.rows.filter((transaction) => transaction.updatedAt > since)
      : txResult.rows;
    const tagMap = await tagsByTransactionIds(user.id, transactions.map((transaction) => transaction.id));
    const transactionTags: Record<string, string[]> = {};
    for (const [transactionId, rows] of tagMap.entries()) {
      transactionTags[transactionId] = rows.map((tag) => tag.id);
    }

    return ok({
      user,
      serverTime: new Date().toISOString(),
      sync: {
        mode: since ? 'incremental' : 'full',
        since,
      },
      accounts,
      categories,
      budgets,
      recurringRules: ruleRows.map((row) => RecurringRuleSchema.parse(row)),
      goals: goalRows.map((row) => GoalSchema.parse(row)),
      subscriptions: subscriptionRows.map((row) => SubscriptionSchema.parse(row)),
      tags,
      transactionTags,
      transactions,
      dashboard,
    });
  } catch (error) {
    return mobileError(error);
  }
}
