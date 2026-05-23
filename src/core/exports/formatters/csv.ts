import type { AnalysisBundle } from '@/core/exports/analyzers/analysisBundle';
import { toMajorUnits } from '@/core/lib/money';

const BOM = '\ufeff';
const HEADERS = ['Date', 'Kind', 'Amount', 'Currency', 'Category', 'Account', 'To Account', 'Note'];

function csvCell(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n') || value.includes('\r')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function formatCsv(bundle: AnalysisBundle): { content: string; tokenEstimate: 0 } {
  const categoryMap = new Map(
    bundle.current.categoryBreakdown
      .filter((category) => category.categoryId !== null)
      .map((category) => [category.categoryId!, category.name] as const),
  );
  const accountMap = new Map(bundle.accountsSnapshot.map((account) => [account.id, account.name] as const));

  const rows = [HEADERS.map(csvCell).join(',')];
  const transactions = [...bundle.rawTransactions].sort((a, b) => {
    if (a.occurredAt !== b.occurredAt) return a.occurredAt > b.occurredAt ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  for (const transaction of transactions) {
    const amount = toMajorUnits(transaction.amount, transaction.currency).toFixed(2);
    const category =
      transaction.kind === 'transfer' ? '' : categoryMap.get(transaction.categoryId ?? '') ?? '';
    const account = accountMap.get(transaction.accountId) ?? '';
    const toAccount =
      transaction.kind === 'transfer' && transaction.toAccountId
        ? accountMap.get(transaction.toAccountId) ?? ''
        : '';

    rows.push(
      [
        transaction.occurredAt.slice(0, 10),
        transaction.kind,
        amount,
        transaction.currency,
        category,
        account,
        toAccount,
        transaction.note ?? '',
      ]
        .map(csvCell)
        .join(','),
    );
  }

  return { content: BOM + rows.join('\n'), tokenEstimate: 0 };
}
