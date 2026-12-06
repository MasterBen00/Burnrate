import { headers } from 'next/headers';
import { getAuth } from '@/core/auth/server';
import { ensureDefaults } from '@/core/db/seed';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../../_lib';

export const dynamic = 'force-dynamic';

export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    await ensureDefaults(user.id);

    const session = await getAuth().api.getSession({
      headers: await headers(),
    });

    if (!session?.session?.token) {
      return ok({ error: 'No active session token.' }, { status: 401 });
    }

    return ok({
      user,
      token: session.session.token,
      expiresAt: session.session.expiresAt,
    });
  } catch (error) {
    return mobileError(error);
  }
}
