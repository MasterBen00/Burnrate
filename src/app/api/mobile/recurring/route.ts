import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema } from '@/core/domain/recurringRule';
import { assertOwnership } from '@/core/auth/ownership';
import { CreateRecurringRuleInputSchema } from '@/features/recurring/dto';
import { buildRecurringRuleRow } from '@/features/recurring/service';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const rows = await db.select().from(recurringRules).where(eq(recurringRules.userId, user.id));
    return ok({ recurringRules: rows.map((row) => RecurringRuleSchema.parse(row)) });
  } catch (error) {
    return mobileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const input = CreateRecurringRuleInputSchema.parse(await request.json());
    await assertOwnership(user.id, 'account', input.accountId);
    if (input.categoryId) await assertOwnership(user.id, 'category', input.categoryId);
    const row = buildRecurringRuleRow(input, user.id);
    await db.insert(recurringRules).values(row);
    return ok({ recurringRule: RecurringRuleSchema.parse(row) }, { status: 201 });
  } catch (error) {
    return mobileError(error);
  }
}
