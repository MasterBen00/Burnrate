import { mobileError, mobileOptions, ok } from '../../_lib';
import { MobileEmailSchema, sendMobileLoginCode } from '../_shared';

export const dynamic = 'force-dynamic';

export const OPTIONS = mobileOptions;

export async function POST(request: Request) {
  try {
    const input = MobileEmailSchema.parse(await request.json());
    await sendMobileLoginCode(input.email);
    return ok({ ok: true });
  } catch (error) {
    return mobileError(error);
  }
}
