import { eq } from 'drizzle-orm';
import { v7 as uuidv7 } from 'uuid';
import { db } from '@/core/db/client';
import { tags } from '@/core/db/schema';
import { TagSchema } from '@/core/domain/tag';
import { nowIso } from '@/core/lib/dates';
import { CreateTagInputSchema } from '@/features/tags/dto';
import { listTags } from '@/features/tags/queries';
import { mobileError, mobileOptions, ok, requireMobileUser } from '../_lib';

export const dynamic = 'force-dynamic';
export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  try {
    const user = await requireMobileUser(request);
    return ok({ tags: await listTags(user.id) });
  } catch (error) {
    return mobileError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireMobileUser(request);
    const input = CreateTagInputSchema.parse(await request.json());
    const row = { id: uuidv7(), userId: user.id, name: input.name, color: input.color, createdAt: nowIso() };
    await db.insert(tags).values(row);
    return ok({ tag: TagSchema.parse(row) }, { status: 201 });
  } catch (error) {
    return mobileError(error);
  }
}
