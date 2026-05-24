'use server';

import { revalidatePath } from 'next/cache';
import { and, eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { accounts } from '@/core/db/schema';
import { AccountSchema, type Account } from '@/core/domain/account';
import { CreateAccountInputSchema, UpdateAccountInputSchema, type CreateAccountInput, type UpdateAccountInput } from './dto';
import { buildAccountRow } from './service';
import { nowIso } from '@/core/lib/dates';
import { requireActionUser } from '@/core/auth/session';
import { assertOwnership } from '@/core/auth/ownership';

export async function createAccount(input: CreateAccountInput): Promise<Account> {
  const user = await requireActionUser();
  const parsed = CreateAccountInputSchema.parse(input);
  const row = buildAccountRow(parsed, user.id);
  await db.insert(accounts).values(row);
  revalidatePath('/accounts');
  revalidatePath('/');
  return AccountSchema.parse(row);
}

export async function updateAccount(input: UpdateAccountInput): Promise<void> {
  const user = await requireActionUser();
  const parsed = UpdateAccountInputSchema.parse(input);
  const { id, ...rest } = parsed;
  await assertOwnership(user.id, 'account', id);
  await db
    .update(accounts)
    .set({ ...rest, updatedAt: nowIso() })
    .where(and(eq(accounts.userId, user.id), eq(accounts.id, id)));
  revalidatePath('/accounts');
  revalidatePath('/');
}

export async function archiveAccount(id: string): Promise<void> {
  const user = await requireActionUser();
  await assertOwnership(user.id, 'account', id);
  await db
    .update(accounts)
    .set({ archivedAt: nowIso(), updatedAt: nowIso() })
    .where(and(eq(accounts.userId, user.id), eq(accounts.id, id)));
  revalidatePath('/accounts');
  revalidatePath('/');
}

export async function restoreAccount(id: string): Promise<void> {
  const user = await requireActionUser();
  await assertOwnership(user.id, 'account', id);
  await db
    .update(accounts)
    .set({ archivedAt: null, updatedAt: nowIso() })
    .where(and(eq(accounts.userId, user.id), eq(accounts.id, id)));
  revalidatePath('/accounts');
  revalidatePath('/');
}
