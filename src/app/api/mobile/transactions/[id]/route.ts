import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { TransactionSchema } from '@/core/domain/transaction';
import { nowIso } from '@/core/lib/dates';
import { UpdateTransactionFullInputSchema } from '@/features/expenses/dto';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';

export const OPTIONS = mobileOptions;

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const input = UpdateTransactionFullInputSchema.parse({
      ...(await request.json()),
      id,
    });
    await assertOwnership(user.id, 'transaction', input.id);
    await assertOwnership(user.id, 'account', input.accountId);
    if (input.toAccountId) await assertOwnership(user.id, 'account', input.toAccountId);
    if (input.categoryId) await assertOwnership(user.id, 'category', input.categoryId);

    await db
      .update(transactions)
      .set({
        kind: input.kind,
        amount: input.amount,
        currency: input.currency,
        accountId: input.accountId,
        toAccountId: input.toAccountId ?? null,
        categoryId: input.categoryId ?? null,
        note: input.note ?? null,
        occurredAt: input.occurredAt,
        timezone: input.timezone,
        sourceRuleId: input.sourceRuleId ?? null,
        updatedAt: nowIso(),
      })
      .where(and(eq(transactions.userId, user.id), eq(transactions.id, input.id)));

    const [row] = await db
      .select()
      .from(transactions)
      .where(and(eq(transactions.userId, user.id), eq(transactions.id, input.id)))
      .limit(1);

    return ok({ transaction: TransactionSchema.parse(row) });
  } catch (error) {
    return mobileError(error);
  }
}

export async function DELETE(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const validId = z.string().min(1).parse(id);
    await assertOwnership(user.id, 'transaction', validId);
    await db
      .delete(transactions)
      .where(and(eq(transactions.userId, user.id), eq(transactions.id, validId)));
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
