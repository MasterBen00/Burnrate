import { and, eq } from 'drizzle-orm';
import { AlertTriangle, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Money } from '@/components/ui/money';
import { db } from '@/core/db/client';
import { transactions, categories } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import { CategorySchema, type Category } from '@/core/domain/category';
import { computeAnomalies } from '@/core/exports/analyzers/anomaly';
import type { DateRange } from '@/core/lib/dates';

type Props = {
  userId: string;
  range: DateRange;
};

function dateOnly(iso: string): string {
  return iso.slice(0, 10);
}

export async function AnomaliesTile({ userId, range }: Props) {
  const [txRows, catRows] = await Promise.all([
    db.select().from(transactions).where(eq(transactions.userId, userId)),
    db
      .select()
      .from(categories)
      .where(and(eq(categories.userId, userId))),
  ]);
  const tx: Transaction[] = txRows.map((r) => TransactionSchema.parse(r));
  const cat: Category[] = catRows.map((r) => CategorySchema.parse(r));

  const findings = computeAnomalies({ transactions: tx, categories: cat, range });
  if (findings.length === 0) return null;

  const spikes = findings.filter((f) => f.reason === 'spike');
  const unfamiliar = findings.filter((f) => f.reason === 'unfamiliar');

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-warning" />
          Anomalies in this period
        </CardTitle>
        <span className="text-xs text-fg-muted numeric">{findings.length} flagged</span>
      </CardHeader>
      <CardContent className="space-y-4">
        {spikes.length > 0 ? (
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Spending spikes
            </p>
            <ul className="space-y-2">
              {spikes.map((a) => (
                <li
                  key={a.transactionId}
                  className="rounded-md border border-border bg-bg-elev-1 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="numeric text-xs text-fg-muted">{dateOnly(a.date)}</span>
                      <span className="font-medium text-foreground">{a.category ?? 'Uncategorized'}</span>
                    </div>
                    <Money minor={a.amount} currency={a.currency} className="font-semibold text-foreground" />
                  </div>
                  <p className="mt-1 text-xs text-fg-muted">{a.detail}</p>
                  {a.note ? (
                    <p className="mt-0.5 text-xs italic text-muted-foreground">&ldquo;{a.note}&rdquo;</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {unfamiliar.length > 0 ? (
          <div>
            <p className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              <Sparkles className="h-3 w-3" /> Unfamiliar payees
            </p>
            <ul className="space-y-2">
              {unfamiliar.map((a) => (
                <li
                  key={a.transactionId}
                  className="rounded-md border border-border bg-bg-elev-1 p-3 text-sm"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="numeric text-xs text-fg-muted">{dateOnly(a.date)}</span>
                      <span className="font-medium text-foreground">{a.category ?? 'Uncategorized'}</span>
                    </div>
                    <Money minor={a.amount} currency={a.currency} className="font-semibold text-foreground" />
                  </div>
                  <p className="mt-1 text-xs text-fg-muted">{a.detail}</p>
                  {a.note ? (
                    <p className="mt-0.5 text-xs italic text-muted-foreground">&ldquo;{a.note}&rdquo;</p>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <p className="text-[11px] text-fg-subtle">
          Heuristics, not judgments: spikes are ≥3× the rolling 30-day median for that category;
          unfamiliar means no matching payee/note in 90 days.
        </p>
      </CardContent>
    </Card>
  );
}
