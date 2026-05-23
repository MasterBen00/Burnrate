import { and, eq, gte, inArray, lte, sql } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { transactions, transactionTags } from '@/core/db/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Money } from '@/components/ui/money';
import type { Tag } from '@/core/domain/tag';

type Props = {
  userId: string;
  tags: Tag[];
};

/**
 * Aggregates this month's transaction count + total per tag.
 */
export async function TagActivity({ userId, tags }: Props) {
  if (tags.length === 0) return null;
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999)).toISOString();

  const tagIds = tags.map((t) => t.id);
  const rows = await db
    .select({
      tagId: transactionTags.tagId,
      count: sql<number>`count(*)`,
      total: sql<number>`coalesce(sum(${transactions.amount}), 0)`,
      currency: transactions.currency,
    })
    .from(transactionTags)
    .innerJoin(transactions, eq(transactions.id, transactionTags.transactionId))
    .where(
      and(
        eq(transactionTags.userId, userId),
        inArray(transactionTags.tagId, tagIds),
        gte(transactions.occurredAt, monthStart),
        lte(transactions.occurredAt, monthEnd),
      ),
    )
    .groupBy(transactionTags.tagId, transactions.currency);

  const byTag = new Map<string, { count: number; totals: Record<string, number> }>();
  for (const r of rows) {
    const entry = byTag.get(r.tagId) ?? { count: 0, totals: {} };
    entry.count += Number(r.count);
    entry.totals[r.currency] = (entry.totals[r.currency] ?? 0) + Number(r.total);
    byTag.set(r.tagId, entry);
  }

  const activeTags = tags.filter((t) => byTag.has(t.id));
  if (activeTags.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity this month</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        {activeTags.map((tag) => {
          const entry = byTag.get(tag.id)!;
          return (
            <div key={tag.id} className="flex items-center justify-between gap-3 border-b border-border pb-2 last:border-b-0 last:pb-0">
              <span className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: tag.color ?? '#94a3b8' }}
                  aria-hidden
                />
                <span className="text-foreground">{tag.name}</span>
                <span className="text-fg-muted">· {entry.count} tx</span>
              </span>
              <span className="flex flex-wrap items-baseline gap-2 text-fg-muted">
                {Object.entries(entry.totals).map(([cur, total]) => (
                  <Money key={cur} minor={total} currency={cur} className="text-foreground" />
                ))}
              </span>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
