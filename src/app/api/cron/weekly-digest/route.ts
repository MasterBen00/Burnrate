import { NextResponse } from 'next/server';
import { and, eq, gte, isNull } from 'drizzle-orm';
import { Resend } from 'resend';
import { db } from '@/core/db/client';
import { accounts, categories, recurringRules, transactions, users } from '@/core/db/schema';
import { AccountSchema, type Account } from '@/core/domain/account';
import { CategorySchema, type Category } from '@/core/domain/category';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { buildAnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import {
  formatWeeklyDigest,
  type DigestBudgetAlert,
} from '@/core/exports/formatters/weeklyDigest';
import { renderWeeklyDigestEmail } from '@/core/email/weeklyDigest';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';
import { nowIso } from '@/core/lib/dates';
import { tagsByTransactionIds } from '@/features/tags/queries';
import { listBudgetsWithSpend } from '@/features/budgets/queries';
import { budgetProgress } from '@/features/budgets/analytics';
import { upcomingBills } from '@/core/analytics/metrics/upcomingBills';

export const dynamic = 'force-dynamic';

type SendResult = { email: string; status: 'sent' | 'skipped'; reason?: string };

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 });
  }
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  const resendFrom = process.env.RESEND_FROM_EMAIL;
  if (!resendApiKey || !resendFrom) {
    return NextResponse.json({ error: 'Resend not configured' }, { status: 500 });
  }
  const resend = new Resend(resendApiKey);

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const sevenDaysAgoIso = sevenDaysAgo.toISOString();
  const rangeStart = sevenDaysAgoIso;
  const rangeEnd = new Date().toISOString();

  const userRows = await db
    .select({ id: users.id, email: users.email, name: users.name })
    .from(users)
    .where(eq(users.weeklyDigestEnabled, true));

  const results: SendResult[] = [];

  for (const user of userRows) {
    const recentCountRow = await db
      .select({ id: transactions.id })
      .from(transactions)
      .where(and(eq(transactions.userId, user.id), gte(transactions.occurredAt, sevenDaysAgoIso)))
      .limit(1);
    if (recentCountRow.length === 0) {
      results.push({ email: user.email, status: 'skipped', reason: 'no activity in 7 days' });
      continue;
    }

    const [txRows, acctRows, catRows, ruleRows] = await Promise.all([
      db.select().from(transactions).where(eq(transactions.userId, user.id)),
      db.select().from(accounts).where(and(eq(accounts.userId, user.id), isNull(accounts.archivedAt))),
      db.select().from(categories).where(eq(categories.userId, user.id)),
      db.select().from(recurringRules).where(eq(recurringRules.userId, user.id)),
    ]);

    const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
    const acct: Account[] = acctRows.map((r) => AccountSchema.parse(r));
    const cat: Category[] = catRows.map((r) => CategorySchema.parse(r));
    const rules: RecurringRule[] = ruleRows.map((r) => RecurringRuleSchema.parse(r));

    const currency = acct[0]?.currency ?? DEFAULT_CURRENCY;
    const inRangeIds = tx
      .filter((t) => t.occurredAt >= rangeStart && t.occurredAt <= rangeEnd)
      .map((t) => t.id);
    const tagMap = await tagsByTransactionIds(user.id, inRangeIds);
    const tagsByTransactionId: Record<string, string[]> = {};
    for (const [txId, tagsList] of tagMap.entries()) {
      tagsByTransactionId[txId] = tagsList.map((t) => t.name);
    }
    const bundle = buildAnalysisBundle({
      transactions: tx,
      accounts: acct,
      categories: cat,
      recurringRules: rules,
      range: { start: rangeStart, end: rangeEnd },
      generatedAt: nowIso(),
      currency,
      timezone: DEFAULT_TIMEZONE,
      tagsByTransactionId,
    });

    const generatedAt = nowIso();
    const budgetsWithSpend = await listBudgetsWithSpend(user.id);
    const budgetAlerts: DigestBudgetAlert[] = budgetsWithSpend.map((b) => {
      const p = budgetProgress(b.amount, b.spentMinor, new Date(generatedAt));
      return {
        categoryName: b.categoryName,
        status: p.status,
        percent: p.percent,
        spentMinor: b.spentMinor,
        capMinor: b.amount,
        currency: b.currency,
        daysLeftInMonth: p.daysLeftInMonth,
      };
    });
    const bills = upcomingBills({ rules, nowIso: generatedAt, horizonDays: 7 });

    const digest = formatWeeklyDigest(bundle, {
      budgetAlerts,
      upcomingBills: bills,
    });

    const { html, text } = renderWeeklyDigestEmail(digest.content);

    try {
      await resend.emails.send({
        from: resendFrom,
        to: user.email,
        subject: 'Your Burnrate weekly digest',
        html,
        text,
      });
      results.push({ email: user.email, status: 'sent' });
    } catch (err) {
      results.push({
        email: user.email,
        status: 'skipped',
        reason: err instanceof Error ? err.message : 'send failed',
      });
    }
  }

  const sent = results.filter((r) => r.status === 'sent').length;
  const skipped = results.filter((r) => r.status === 'skipped').length;
  return NextResponse.json({ sent, skipped, total: results.length });
}
