'use server';

import { db } from '@/core/db/client';
import { accounts } from '@/core/db/schema';
import { AccountSchema, type Account } from '@/core/domain/account';
import { requireActionUser } from '@/core/auth/session';
import { eq } from 'drizzle-orm';

export async function dumpAccounts(): Promise<Account[]> {
  const user = await requireActionUser();
  const rows = await db.select().from(accounts).where(eq(accounts.userId, user.id));
  return rows.map((r) => AccountSchema.parse(r));
}
