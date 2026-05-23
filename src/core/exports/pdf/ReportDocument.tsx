import { Document, Page, Text, View } from '@react-pdf/renderer';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { generateTldr } from '@/core/exports/analyzers/tldr';
import { formatDateOnly } from '@/core/lib/dates';
import { formatDelta, formatMoneyExport } from '@/core/lib/money';
import { shared } from './styles';

type Props = { bundle: AnalysisBundle };

function H2({ children }: { children: string }) {
  return <Text style={shared.h2}>{children}</Text>;
}

function TableHeaderRow({ cells, widths }: { cells: string[]; widths?: number[] }) {
  return (
    <View style={shared.tableHeaderRow}>
      {cells.map((cell, index) => (
        <Text key={cell} style={widths ? [shared.cellBold, { flex: widths[index] ?? 1 }] : shared.cellBold}>
          {cell}
        </Text>
      ))}
    </View>
  );
}

function TableRow({ cells, widths }: { cells: string[]; widths?: number[] }) {
  return (
    <View style={shared.tableRow}>
      {cells.map((cell, index) => (
        <Text key={`${cell}-${index}`} style={widths ? [shared.cell, { flex: widths[index] ?? 1 }] : shared.cell}>
          {cell}
        </Text>
      ))}
    </View>
  );
}

function percent(value: number | null): string {
  return value === null ? '-' : `${Math.round(value * 100)}%`;
}

function months(value: number | null): string {
  return value === null || !Number.isFinite(value) ? 'inf' : `${value.toFixed(1)} mo`;
}

function deltaPercent(current: number, prior: number | null): string {
  if (prior === null || prior === 0) return '-';
  const delta = Math.round(((current - prior) / Math.abs(prior)) * 100);
  return `${delta > 0 ? '+' : ''}${delta}%`;
}

function categoryName(id: string | null, bundle: AnalysisBundle): string {
  if (!id) return '-';
  return bundle.current.categoryBreakdown.find((category) => category.categoryId === id)?.name ?? '-';
}

function accountName(id: string | null, bundle: AnalysisBundle): string {
  if (!id) return '-';
  return bundle.accountsSnapshot.find((account) => account.id === id)?.name ?? '-';
}

function Cover({ bundle }: Props) {
  const rangeLabel = `${formatDateOnly(bundle.range.start)} to ${formatDateOnly(bundle.range.end)}`;
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={shared.h1}>Burnrate Export</Text>
      <Text style={{ fontSize: 11, marginTop: 3 }}>{rangeLabel}</Text>
      <Text style={[shared.muted, { fontSize: 7, marginTop: 4 }]}>
        {`Generated ${bundle.meta.generatedAt.slice(0, 19).replace('T', ' ')} UTC | Schema ${
          bundle.meta.schemaVersion
        } | Hash ${bundle.meta.sourceHash} | ${bundle.meta.transactionCount} transactions`}
      </Text>
    </View>
  );
}

function HeadlineMetrics({ bundle }: Props) {
  const current = bundle.current.metrics;
  const prior = bundle.prior?.metrics ?? null;
  const currency = bundle.meta.currency;
  const widths = [2, 1, 1, 0.7];
  const rows = [
    [
      'Daily burn',
      formatMoneyExport(current.dailyBurn, currency),
      prior ? formatMoneyExport(prior.dailyBurn, currency) : '-',
      deltaPercent(current.dailyBurn, prior?.dailyBurn ?? null),
    ],
    [
      'Monthly burn',
      formatMoneyExport(current.monthlyBurn, currency),
      prior ? formatMoneyExport(prior.monthlyBurn, currency) : '-',
      deltaPercent(current.monthlyBurn, prior?.monthlyBurn ?? null),
    ],
    ['Runway', months(current.runwayMonths), prior ? months(prior.runwayMonths) : '-', '-'],
    ['Savings rate', percent(current.savingsRate), prior ? percent(prior.savingsRate) : '-', '-'],
    ['Discretionary', percent(current.discretionaryRatio), prior ? percent(prior.discretionaryRatio) : '-', '-'],
    ['Mandatory', percent(current.mandatoryRatio), prior ? percent(prior.mandatoryRatio) : '-', '-'],
    ['Recurring', percent(current.recurringRatio), prior ? percent(prior.recurringRatio) : '-', '-'],
  ];

  return (
    <View>
      <H2>2. Headline Metrics</H2>
      <TableHeaderRow cells={['Metric', 'This Period', 'Prior Period', 'Delta']} widths={widths} />
      {rows.map((row) => (
        <TableRow key={row[0]} cells={row} widths={widths} />
      ))}
    </View>
  );
}

function AccountsSnapshot({ bundle }: Props) {
  return (
    <View>
      <H2>3. Accounts Snapshot</H2>
      <TableHeaderRow cells={['Account', 'Type', 'Balance', 'Delta']} />
      {bundle.accountsSnapshot.map((account) => (
        <TableRow
          key={account.id}
          cells={[
            account.name,
            account.type,
            formatMoneyExport(account.balance, account.currency),
            formatDelta(account.deltaInRange, account.currency),
          ]}
        />
      ))}
    </View>
  );
}

function CategoryBreakdown({ bundle }: Props) {
  const rows = bundle.current.categoryBreakdown.slice(0, 10);
  return (
    <View>
      <H2>4. Category Breakdown</H2>
      {rows.length === 0 ? (
        <Text style={shared.muted}>No spend in this period.</Text>
      ) : (
        <>
          <TableHeaderRow cells={['Category', 'Spend', '%', 'Nature']} />
          {rows.map((category) => (
            <TableRow
              key={category.categoryId ?? 'uncategorized'}
              cells={[
                category.name,
                formatMoneyExport(category.total, bundle.meta.currency),
                `${Math.round(category.percentOfSpend * 100)}%`,
                category.nature,
              ]}
            />
          ))}
        </>
      )}
    </View>
  );
}

function TopTransactions({ bundle }: Props) {
  return (
    <View>
      <H2>5. Top 10 Transactions</H2>
      {bundle.current.topTransactions.length === 0 ? (
        <Text style={shared.muted}>No transactions in this period.</Text>
      ) : (
        <>
          <TableHeaderRow cells={['Date', 'Amount', 'Category', 'Account', 'Note']} widths={[0.8, 0.9, 1, 1, 1.5]} />
          {bundle.current.topTransactions.slice(0, 10).map((transaction) => (
            <TableRow
              key={transaction.id}
              cells={[
                formatDateOnly(transaction.occurredAt),
                formatMoneyExport(transaction.amount, transaction.currency),
                categoryName(transaction.categoryId, bundle),
                accountName(transaction.accountId, bundle),
                transaction.note ?? '',
              ]}
              widths={[0.8, 0.9, 1, 1, 1.5]}
            />
          ))}
        </>
      )}
    </View>
  );
}

function CashflowTimeline({ bundle }: Props) {
  return (
    <View>
      <H2>6. Cashflow Timeline</H2>
      {bundle.current.cashflow.points.length === 0 ? (
        <Text style={shared.muted}>No cashflow in this period.</Text>
      ) : (
        <>
          <TableHeaderRow cells={['Date', 'In', 'Out', 'Net', 'Cumulative']} />
          {bundle.current.cashflow.points.map((point) => (
            <TableRow
              key={point.date}
              cells={[
                point.date,
                formatMoneyExport(point.in, bundle.meta.currency),
                formatMoneyExport(point.out, bundle.meta.currency),
                formatDelta(point.net, bundle.meta.currency),
                formatDelta(point.cumulative, bundle.meta.currency),
              ]}
            />
          ))}
        </>
      )}
    </View>
  );
}

function recurringDay(dayOfMonth: number | null, dayOfWeek: number | null, cadence: string): string {
  if (cadence === 'weekly' && dayOfWeek !== null) {
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][dayOfWeek] ?? '-';
  }
  if ((cadence === 'monthly' || cadence === 'yearly') && dayOfMonth !== null) return String(dayOfMonth);
  return '-';
}

function RecurringDetected({ bundle }: Props) {
  return (
    <View>
      <H2>7. Recurring</H2>
      {bundle.recurring.length === 0 ? (
        <Text style={shared.muted}>No active recurring rules in this period.</Text>
      ) : (
        <>
          <TableHeaderRow
            cells={['Label', 'Cadence', 'Day', 'Monthly', 'Hits', 'Total', 'Variance']}
            widths={[1.4, 0.9, 0.5, 0.9, 0.45, 0.9, 0.9]}
          />
          {bundle.recurring.map((rule) => (
            <TableRow
              key={rule.ruleId}
              cells={[
                rule.label,
                rule.cadence,
                recurringDay(rule.dayOfMonth, rule.dayOfWeek, rule.cadence),
                formatMoneyExport(rule.monthlyEquivalent, rule.currency),
                String(rule.hits),
                formatMoneyExport(rule.periodTotal, rule.currency),
                formatDelta(rule.variance, rule.currency),
              ]}
              widths={[1.4, 0.9, 0.5, 0.9, 0.45, 0.9, 0.9]}
            />
          ))}
        </>
      )}
    </View>
  );
}

function RawTransactions({ bundle }: Props) {
  return (
    <View>
      <H2>10. Raw Transactions</H2>
      {bundle.rawTransactions.length === 0 ? (
        <Text style={shared.muted}>No transactions in this period.</Text>
      ) : (
        <>
          <TableHeaderRow cells={['Date', 'Kind', 'Amount', 'Category', 'Account', 'Note']} widths={[0.8, 0.8, 0.9, 1, 1, 1.5]} />
          {bundle.rawTransactions.map((transaction) => (
            <TableRow
              key={transaction.id}
              cells={[
                formatDateOnly(transaction.occurredAt),
                transaction.kind,
                formatMoneyExport(transaction.amount, transaction.currency),
                categoryName(transaction.categoryId, bundle),
                accountName(transaction.accountId, bundle),
                transaction.note ?? '',
              ]}
              widths={[0.8, 0.8, 0.9, 1, 1, 1.5]}
            />
          ))}
        </>
      )}
    </View>
  );
}

function PlaceholderSection({ title }: { title: string }) {
  return (
    <View>
      <H2>{title}</H2>
      <Text>No findings (Phase 2).</Text>
    </View>
  );
}

export function ReportDocument({ bundle }: Props) {
  return (
    <Document title="Burnrate Export" author="Burnrate">
      <Page size="A4" style={shared.page}>
        <Cover bundle={bundle} />
        <View>
          <H2>1. TL;DR</H2>
          <Text style={shared.paragraph}>{generateTldr(bundle)}</Text>
        </View>
        <HeadlineMetrics bundle={bundle} />
        <AccountsSnapshot bundle={bundle} />
        <CategoryBreakdown bundle={bundle} />
        <TopTransactions bundle={bundle} />
        <CashflowTimeline bundle={bundle} />
        <RecurringDetected bundle={bundle} />
        <PlaceholderSection title="8. Anomalies" />
        <PlaceholderSection title="9. Behavioral" />
        <RawTransactions bundle={bundle} />
        <View style={shared.footer} fixed>
          <Text>{`Generated ${bundle.meta.generatedAt.slice(0, 10)} | Hash ${bundle.meta.sourceHash}`}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
