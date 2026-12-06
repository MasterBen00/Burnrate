import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { subscriptions } from '@/core/db/schema';
import { SubscriptionSchema } from '@/core/domain/subscription';
import { assertOwnership } from '@/core/auth/ownership';
import { CreateSubscriptionInputSchema } from '@/features/subscriptions/dto';
import { buildSubscriptionRow } from '@/features/subscriptions/service';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const rows = await db.select().from(subscriptions).where(eq(subscriptions.userId, user.id));
    return ok({ subscriptions: rows.map((row) => SubscriptionSchema.parse(row)) });
  } catch (error) {
    return mobileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const input = CreateSubscriptionInputSchema.parse(await request.json());
    await assertOwnership(user.id, 'account', input.accountId);
    if (input.categoryId) await assertOwnership(user.id, 'category', input.categoryId);
    const row = buildSubscriptionRow(input, user.id);
    await db.insert(subscriptions).values(row);
    return ok({ subscription: SubscriptionSchema.parse(row) }, { status: 201 });
  } catch (error) {
    return mobileError(error);
  }
}
