import { db } from '@/core/db/client';
import { accounts } from '@/core/db/schema';
import { AccountSchema } from '@/core/domain/account';
import { CreateAccountInputSchema } from '@/features/accounts/dto';
import { listAccountsWithBalances } from '@/features/accounts/queries';
import { buildAccountRow } from '@/features/accounts/service';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    return ok({ accounts: await listAccountsWithBalances(user.id, false) });
  } catch (error) {
    return mobileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const input = CreateAccountInputSchema.parse(await request.json());
    const row = buildAccountRow(input, user.id);
    await db.insert(accounts).values(row);
    return ok({ account: AccountSchema.parse(row) }, { status: 201 });
  } catch (error) {
    return mobileError(error);
  }
}
