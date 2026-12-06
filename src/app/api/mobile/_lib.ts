import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { and, eq, gt } from 'drizzle-orm';
import { currentUser, type CurrentUser } from '@/core/auth/session';
import { db } from '@/core/db/client';
import { sessions, users } from '@/core/db/schema';
import { NotFoundError, UnauthorizedError, ValidationError } from '@/core/lib/errors';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function mobileOptions() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function requireMobileUser(request?: Request): Promise<CurrentUser> {
  const bearer = request?.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (bearer) {
    const [row] = await db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
      })
      .from(sessions)
      .innerJoin(users, eq(users.id, sessions.userId))
      .where(and(eq(sessions.token, bearer), gt(sessions.expiresAt, new Date())))
      .limit(1);

    if (row) {
      return {
        id: row.id,
        email: row.email,
        role: row.role,
      };
    }
  }

  const user = await currentUser();
  if (!user) throw new UnauthorizedError('Please sign in again.');
  return user;
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, {
    ...init,
    headers: { ...corsHeaders, ...(init?.headers ?? {}) },
  });
}

export function mobileError(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json(
      { error: error.message },
      { status: 401, headers: corsHeaders },
    );
  }

  if (error instanceof NotFoundError) {
    return NextResponse.json(
      { error: error.message },
      { status: 404, headers: corsHeaders },
    );
  }

  if (error instanceof ValidationError) {
    return NextResponse.json(
      { error: error.message },
      { status: 400, headers: corsHeaders },
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: 'Invalid request.', issues: error.flatten() },
      { status: 400, headers: corsHeaders },
    );
  }

  return NextResponse.json(
    { error: error instanceof Error ? error.message : 'Unexpected error.' },
    { status: 500, headers: corsHeaders },
  );
}
