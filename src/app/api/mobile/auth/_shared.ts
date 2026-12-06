import 'server-only';

import { createHash, randomBytes, randomInt } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { Resend } from 'resend';
import { v7 as uuidv7 } from 'uuid';
import { z } from 'zod';
import { getAuthEnv } from '@/core/auth/env';
import { db } from '@/core/db/client';
import { sessions, users, verifications } from '@/core/db/schema';
import { ensureDefaults } from '@/core/db/seed';

const CODE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const MobileEmailSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
});

export const MobileVerifySchema = MobileEmailSchema.extend({
  code: z.string().trim().regex(/^\d{6}$/),
});

function verificationIdentifier(email: string) {
  return `mobile-login:${email}`;
}

function hashCode(code: string) {
  return createHash('sha256')
    .update(`${code}:${getAuthEnv().BETTER_AUTH_SECRET}`)
    .digest('hex');
}

export async function sendMobileLoginCode(email: string) {
  const env = getAuthEnv();
  const resend = new Resend(env.RESEND_API_KEY);
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const now = new Date();

  await db
    .delete(verifications)
    .where(eq(verifications.identifier, verificationIdentifier(email)));

  await db.insert(verifications).values({
    id: uuidv7(),
    identifier: verificationIdentifier(email),
    value: hashCode(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    createdAt: now,
    updatedAt: now,
  });

  await resend.emails.send({
    from: env.RESEND_FROM_EMAIL,
    to: email,
    subject: 'Your Burnrate sign-in code',
    text: `Your Burnrate sign-in code is ${code}. It expires in 10 minutes.`,
    html: `<div style="font-family:Inter,Arial,sans-serif;background:#f4f0e6;padding:24px;color:#1f1f1b">
      <h1 style="margin:0 0 8px">Burnrate</h1>
      <p>Your mobile sign-in code is:</p>
      <p style="font-size:32px;font-weight:800;letter-spacing:6px">${code}</p>
      <p>This code expires in 10 minutes.</p>
    </div>`,
  });
}

export async function verifyMobileLoginCode(input: z.infer<typeof MobileVerifySchema>, request: Request) {
  const [row] = await db
    .select()
    .from(verifications)
    .where(eq(verifications.identifier, verificationIdentifier(input.email)))
    .limit(1);

  if (!row || row.expiresAt.getTime() < Date.now() || row.value !== hashCode(input.code)) {
    throw new Error('Invalid or expired code.');
  }

  await db
    .delete(verifications)
    .where(eq(verifications.identifier, verificationIdentifier(input.email)));

  const now = new Date();
  const [existingUser] = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
  const user =
    existingUser ??
    {
      id: uuidv7(),
      email: input.email,
      emailVerified: true,
      name: null,
      image: null,
      role: 'user' as const,
      weeklyDigestEnabled: true,
      createdAt: now,
      updatedAt: now,
    };

  if (!existingUser) {
    await db.insert(users).values(user);
  } else if (!existingUser.emailVerified) {
    await db.update(users).set({ emailVerified: true, updatedAt: now }).where(eq(users.id, existingUser.id));
  }

  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    id: uuidv7(),
    userId: user.id,
    token,
    expiresAt,
    ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
    userAgent: request.headers.get('user-agent'),
    createdAt: now,
    updatedAt: now,
  });

  await ensureDefaults(user.id);

  return {
    token,
    expiresAt,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
    },
  };
}
