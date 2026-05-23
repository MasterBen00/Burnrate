import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { generateTldr } from '@/core/exports/analyzers/tldr';
import { formatDateOnly } from '@/core/lib/dates';
import { formatMoneyExport } from '@/core/lib/money';
import { colors, shared } from './styles';

type Props = { bundle: AnalysisBundle };

const styles = StyleSheet.create({
  header: {
    marginBottom: 18,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 3,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metricCard: {
    width: '48%',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    padding: 10,
  },
  metricLabel: {
    fontSize: 7,
    color: colors.muted,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
  },
});

function TableHeaderRow({ cells }: { cells: string[] }) {
  return (
    <View style={shared.tableHeaderRow}>
      {cells.map((cell) => (
        <Text key={cell} style={shared.cellBold}>
          {cell}
        </Text>
      ))}
    </View>
  );
}

function TableRow({ cells }: { cells: string[] }) {
  return (
    <View style={shared.tableRow}>
      {cells.map((cell, index) => (
        <Text key={`${cell}-${index}`} style={shared.cell}>
          {cell}
        </Text>
      ))}
    </View>
  );
}

function categoryName(id: string | null, bundle: AnalysisBundle): string {
  if (!id) return '-';
  return bundle.current.categoryBreakdown.find((category) => category.categoryId === id)?.name ?? '-';
}

function accountName(id: string | null, bundle: AnalysisBundle): string {
  if (!id) return '-';
  return bundle.accountsSnapshot.find((account) => account.id === id)?.name ?? '-';
}

function percent(value: number | null): string {
  return value === null ? '-' : `${Math.round(value * 100)}%`;
}

export function SummaryDocument({ bundle }: Props) {
  const metrics = bundle.current.metrics;
  const currency = bundle.meta.currency;
  const rangeLabel = `${formatDateOnly(bundle.range.start)} to ${formatDateOnly(bundle.range.end)}`;
  const topCategories = bundle.current.categoryBreakdown.slice(0, 5);
  const topTransactions = bundle.current.topTransactions.slice(0, 5);

  return (
    <Document title={`Burnrate Summary ${rangeLabel}`} author="Burnrate">
      <Page size="A4" style={shared.page}>
        <View style={styles.header}>
          <Text style={shared.h1}>Burnrate Monthly Summary</Text>
          <Text style={styles.subtitle}>{rangeLabel}</Text>
          <Text style={styles.subtitle}>{`Generated ${bundle.meta.generatedAt.slice(0, 10)}`}</Text>
        </View>

        <Text style={[shared.h2, { marginTop: 0 }]}>TL;DR</Text>
        <Text style={[shared.paragraph, { fontSize: 9 }]}>{generateTldr(bundle)}</Text>

        <Text style={shared.h2}>Key Metrics</Text>
        <View style={styles.metricsGrid}>
          {[
            { label: 'Daily Burn', value: formatMoneyExport(metrics.dailyBurn, currency) },
            { label: 'Monthly Burn', value: formatMoneyExport(metrics.monthlyBurn, currency) },
            { label: 'Savings Rate', value: percent(metrics.savingsRate) },
            {
              label: 'Runway',
              value:
                metrics.runwayMonths === null || !Number.isFinite(metrics.runwayMonths)
                  ? 'inf'
                  : `${metrics.runwayMonths.toFixed(1)} mo`,
            },
          ].map((metric) => (
            <View key={metric.label} style={styles.metricCard}>
              <Text style={styles.metricLabel}>{metric.label}</Text>
              <Text style={styles.metricValue}>{metric.value}</Text>
            </View>
          ))}
        </View>

        <Text style={shared.h2}>Top 5 Categories</Text>
        {topCategories.length === 0 ? (
          <Text style={shared.muted}>No spend in this period.</Text>
        ) : (
          <>
            <TableHeaderRow cells={['Category', 'Spend', '%', 'Nature']} />
            {topCategories.map((category) => (
              <TableRow
                key={category.categoryId ?? 'uncategorized'}
                cells={[
                  category.name,
                  formatMoneyExport(category.total, currency),
                  `${Math.round(category.percentOfSpend * 100)}%`,
                  category.nature,
                ]}
              />
            ))}
          </>
        )}

        <Text style={shared.h2}>Top 5 Transactions</Text>
        {topTransactions.length === 0 ? (
          <Text style={shared.muted}>No transactions in this period.</Text>
        ) : (
          <>
            <TableHeaderRow cells={['Date', 'Amount', 'Category', 'Account', 'Note']} />
            {topTransactions.map((transaction) => (
              <TableRow
                key={transaction.id}
                cells={[
                  formatDateOnly(transaction.occurredAt),
                  formatMoneyExport(transaction.amount, transaction.currency),
                  categoryName(transaction.categoryId, bundle),
                  accountName(transaction.accountId, bundle),
                  transaction.note ?? '',
                ]}
              />
            ))}
          </>
        )}

        <View style={shared.footer} fixed>
          <Text>{`Hash: ${bundle.meta.sourceHash} | Schema: ${bundle.meta.schemaVersion}`}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} / ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
