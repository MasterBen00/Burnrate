import { NextResponse } from 'next/server';
import { and, eq, isNull, lte } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { db } from '@/core/db/client';
import { subscriptions, transactions } from '@/core/db/schema';
import { SubscriptionSchema, type Subscription } from '@/core/domain/subscription';
import { DEFAULT_TIMEZONE } from '@/core/config/constants';

export const dynamic = 'force-dynamic';

type ProcessResult = {
  subscriptionId: string;
  service: string;
  inserted: number;
  newRenewal: string;
};

/**
 * Bumps an ISO date string forward by one cadence period.
 * Returns the new ISO date string (date-only when input was date-only).
 */
function bumpDate(iso: string, cadence: 'monthly' | 'yearly'): string {
  const isDateOnly = !iso.includes('T');
  const d = new Date(isDateOnly ? iso + 'T00:00:00.000Z' : iso);
  if (cadence === 'monthly') {
    d.setUTCMonth(d.getUTCMonth() + 1);
  } else {
    d.setUTCFullYear(d.getUTCFullYear() + 1);
  }
  return isDateOnly ? d.toISOString().slice(0, 10) : d.toISOString();
}

export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: 'CRON_SECRET not configured' }, { status: 500 });
  }
  if (authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const rows = await db
    .select()
    .from(subscriptions)
    .where(and(isNull(subscriptions.canceledAt), lte(subscriptions.nextRenewalAt, todayIso + 'T23:59:59.999Z')));

  const results: ProcessResult[] = [];

  for (const raw of rows) {
    let sub: Subscription;
    try {
      sub = SubscriptionSchema.parse(raw);
    } catch {
      continue;
    }

    let nextRenewal = sub.nextRenewalAt;
    let inserted = 0;
    // Catch up if multiple periods elapsed since last run.
    while (nextRenewal <= todayIso || nextRenewal.startsWith(todayIso)) {
      const occurredAt = nextRenewal.includes('T') ? nextRenewal : nextRenewal + 'T12:00:00.000Z';
      await db.insert(transactions).values({
        id: uuidv7(),
        userId: sub.userId,
        kind: 'expense',
        amount: sub.amount,
        currency: sub.currency,
        accountId: sub.accountId,
        toAccountId: null,
        categoryId: sub.categoryId,
        paymentMethod: null,
        note: `Subscription: ${sub.service}`,
        location: null,
        receiptRef: null,
        occurredAt,
        timezone: DEFAULT_TIMEZONE,
        sourceRuleId: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        syncStatus: 'synced',
      });
      inserted += 1;
      nextRenewal = bumpDate(nextRenewal, sub.cadence);
      if (inserted >= 12) break; // safety: never insert more than 12 catch-up periods per sub per run
    }

    if (inserted > 0) {
      await db
        .update(subscriptions)
        .set({ nextRenewalAt: nextRenewal, updatedAt: new Date().toISOString() })
        .where(eq(subscriptions.id, sub.id));
      results.push({ subscriptionId: sub.id, service: sub.service, inserted, newRenewal: nextRenewal });
    }
  }

  const totalInserted = results.reduce((sum, r) => sum + r.inserted, 0);
  return NextResponse.json({ processed: results.length, totalInserted, results });
}
