import 'server-only';

import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { db } from '@/core/db/client';
import { users } from '@/core/db/schema';
import { UnauthorizedError } from '@/core/lib/errors';
import { getAuth } from './server';

export type CurrentUser = {
  id: string;
  email: string;
  role: 'user' | 'admin';
};

async function sessionUser(): Promise<CurrentUser | null> {
  const session = await getAuth().api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  const [row] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1);

  return {
    id: session.user.id,
    email: session.user.email,
    role: row?.role ?? 'user',
  };
}

export async function currentUser(): Promise<CurrentUser | null> {
  return sessionUser();
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await sessionUser();

  if (!user) {
    redirect('/login');
  }

  return user;
}

export async function requireActionUser(): Promise<CurrentUser> {
  const user = await sessionUser();

  if (!user) {
    throw new UnauthorizedError('Please sign in again.');
  }

  return user;
}
