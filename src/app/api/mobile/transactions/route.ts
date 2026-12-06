import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { TransactionSchema } from '@/core/domain/transaction';
import { assertOwnership } from '@/core/auth/ownership';
import { CreateTransactionInputSchema, MobileHistoryFiltersSchema } from '@/features/expenses/dto';
import { transactionsFiltered } from '@/features/expenses/queries';
import { tagsByTransactionIds } from '@/features/tags/queries';
import { buildTransactionRow } from '@/features/expenses/service';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';

export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const filters = MobileHistoryFiltersSchema.parse(Object.fromEntries(new URL(request.url).searchParams));
    const { rows, total } = await transactionsFiltered(user.id, { ...filters, includeIncoming: true });
    const tags = await tagsByTransactionIds(user.id, rows.map((row) => row.id));
    return ok({
      transactions: rows,
      transactionTags: Object.fromEntries([...tags].map(([id, entries]) => [id, entries.map((tag) => tag.id)])),
      nextPage: filters.page * filters.limit < total ? filters.page + 1 : null,
    }, { headers: { 'Cache-Control': 'private, no-store', Vary: 'Authorization, Cookie' } });
  } catch (error) {
    return mobileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const input = CreateTransactionInputSchema.parse(await request.json());
    await assertOwnership(user.id, 'account', input.accountId);
    if (input.toAccountId) await assertOwnership(user.id, 'account', input.toAccountId);
    if (input.categoryId) await assertOwnership(user.id, 'category', input.categoryId);
    const row = buildTransactionRow(input, user.id);
    await db.insert(transactions).values(row);
    return ok({ transaction: TransactionSchema.parse(row) }, { status: 201 });
  } catch (error) {
    return mobileError(error);
  }
}
