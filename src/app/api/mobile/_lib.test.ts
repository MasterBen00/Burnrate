import { beforeAll, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { NotFoundError, UnauthorizedError, ValidationError } from '@/core/lib/errors';
import type * as MobileHelpers from './_lib';

vi.mock('@/core/auth/session', () => ({ currentUser: vi.fn() }));
vi.mock('@/core/db/client', () => ({ db: {} }));
vi.mock('@/core/db/schema', () => ({ sessions: {}, users: {} }));

let helpers: typeof MobileHelpers;

beforeAll(async () => {
  helpers = await import('./_lib');
});

describe('mobile API response helpers', () => {
  it('returns CORS preflight responses for mobile clients', () => {
    const response = helpers.mobileOptions();

    expect(response.status).toBe(204);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(response.headers.get('Access-Control-Allow-Methods')).toContain('PUT');
  });

  it('wraps success JSON with CORS headers', async () => {
    const response = helpers.ok({ value: 42 }, { status: 201 });

    expect(response.status).toBe(201);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
    await expect(response.json()).resolves.toEqual({ value: 42 });
  });

  it('maps auth, not found, validation, and zod errors to stable status codes', async () => {
    const unauthorized = helpers.mobileError(new UnauthorizedError('nope'));
    const missing = helpers.mobileError(new NotFoundError('missing'));
    const invalid = helpers.mobileError(new ValidationError('bad input'));
    const zod = helpers.mobileError(z.object({ email: z.string().email() }).safeParse({ email: 'bad' }).error);

    expect(unauthorized.status).toBe(401);
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(400);
    expect(zod.status).toBe(400);
    await expect(unauthorized.json()).resolves.toEqual({ error: 'nope' });
  });
});
