import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { transactionTags } from '@/core/db/schema';
import { assertOwnership } from '@/core/auth/ownership';
import { SetTransactionTagsInputSchema } from '@/features/tags/dto';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireMobileUser(request);
    const { id } = await params;
    const input = SetTransactionTagsInputSchema.parse({
      ...(await request.json()),
      transactionId: id,
    });

    await assertOwnership(user.id, 'transaction', input.transactionId);
    if (input.tagIds.length > 0) {
      await Promise.all(input.tagIds.map((tagId) => assertOwnership(user.id, 'tag', tagId)));
    }

    await db
      .delete(transactionTags)
      .where(and(eq(transactionTags.userId, user.id), eq(transactionTags.transactionId, input.transactionId)));

    if (input.tagIds.length > 0) {
      await db.insert(transactionTags).values(
        input.tagIds.map((tagId) => ({
          userId: user.id,
          transactionId: input.transactionId,
          tagId,
        })),
      );
    }

    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
