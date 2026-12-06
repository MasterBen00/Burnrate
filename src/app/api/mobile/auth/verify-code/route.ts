import { mobileError, mobileOptions, ok } from '../../_lib';
import { MobileVerifySchema, verifyMobileLoginCode } from '../_shared';

export const dynamic = 'force-dynamic';

export const OPTIONS = mobileOptions;

export async function POST(request: Request) {
  try {
    const input = MobileVerifySchema.parse(await request.json());
    const session = await verifyMobileLoginCode(input, request);
    return ok(session);
  } catch (error) {
    return mobileError(error);
  }
}
