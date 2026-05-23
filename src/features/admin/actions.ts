'use server';

import { and, eq, ne, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/core/db/client';
import { sessions, users } from '@/core/db/schema';
import { requireActionUser } from '@/core/auth/session';
import { NotFoundError, ValidationError } from '@/core/lib/errors';

async function requireAdmin() {
  const user = await requireActionUser();
  if (user.role !== 'admin') throw new NotFoundError('Not found');
  return user;
}

async function adminCount(): Promise<number> {
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(users).where(eq(users.role, 'admin'));
  return Number(row?.count ?? 0);
}

export async function revokeUserSessions(userId: string): Promise<void> {
  await requireAdmin();
  await db.delete(sessions).where(eq(sessions.userId, userId));
  revalidatePath('/admin');
}

export async function promoteUser(userId: string): Promise<void> {
  await requireAdmin();
  await db.update(users).set({ role: 'admin', updatedAt: new Date() }).where(eq(users.id, userId));
  revalidatePath('/admin');
}

export async function demoteUser(userId: string): Promise<void> {
  const admin = await requireAdmin();
  if (admin.id === userId && (await adminCount()) <= 1) {
    throw new ValidationError('Cannot demote the last admin.');
  }
  await db.update(users).set({ role: 'user', updatedAt: new Date() }).where(and(eq(users.id, userId), ne(users.role, 'user')));
  revalidatePath('/admin');
}
