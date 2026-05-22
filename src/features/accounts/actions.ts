'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts } from '@/core/db/schema';
import { AccountSchema, type Account } from '@/core/domain/account';
import { CreateAccountInputSchema, UpdateAccountInputSchema, type CreateAccountInput, type UpdateAccountInput } from './dto';
import { buildAccountRow } from './service';
import { nowIso } from '@/core/lib/dates';

export async function createAccount(input: CreateAccountInput): Promise<Account> {
  const parsed = CreateAccountInputSchema.parse(input);
  const row = buildAccountRow(parsed);
  await db.insert(accounts).values(row);
  revalidatePath('/accounts');
  revalidatePath('/');
  return AccountSchema.parse(row);
}

export async function updateAccount(input: UpdateAccountInput): Promise<void> {
  const parsed = UpdateAccountInputSchema.parse(input);
  const { id, ...rest } = parsed;
  await db
    .update(accounts)
    .set({ ...rest, updatedAt: nowIso() })
    .where(eq(accounts.id, id));
  revalidatePath('/accounts');
  revalidatePath('/');
}

export async function archiveAccount(id: string): Promise<void> {
  await db
    .update(accounts)
    .set({ archivedAt: nowIso(), updatedAt: nowIso() })
    .where(eq(accounts.id, id));
  revalidatePath('/accounts');
  revalidatePath('/');
}

export async function restoreAccount(id: string): Promise<void> {
  await db
    .update(accounts)
    .set({ archivedAt: null, updatedAt: nowIso() })
    .where(eq(accounts.id, id));
  revalidatePath('/accounts');
  revalidatePath('/');
}
