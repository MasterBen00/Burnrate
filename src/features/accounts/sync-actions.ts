'use server';

import { db } from '@/core/db/client';
import { accounts } from '@/core/db/schema';
import { AccountSchema, type Account } from '@/core/domain/account';

export async function dumpAccounts(): Promise<Account[]> {
  const rows = await db.select().from(accounts);
  return rows.map((r) => AccountSchema.parse(r));
}
