import 'server-only';

import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { magicLink } from 'better-auth/plugins/magic-link';
import { bearer } from 'better-auth/plugins/bearer';
import { nextCookies } from 'better-auth/next-js';
import { Resend } from 'resend';
import { db } from '@/core/db/client';
import { authAccounts, sessions, users, verifications } from '@/core/db/schema';
import { renderMagicLinkEmail } from '@/core/email/magicLink';
import { getAuthEnv } from './env';

let authInstance: ReturnType<typeof createAuth> | null = null;

function createAuth() {
  const env = getAuthEnv();
  const resend = new Resend(env.RESEND_API_KEY);

  return betterAuth({
    appName: 'Burnrate',
    baseURL: env.BETTER_AUTH_URL,
    secret: env.BETTER_AUTH_SECRET,
    database: drizzleAdapter(db, {
      provider: 'sqlite',
      schema: {
        users,
        sessions,
        authAccounts,
        verifications,
      },
    }),
    user: {
      modelName: 'users',
    },
    session: {
      modelName: 'sessions',
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
    },
    account: {
      modelName: 'authAccounts',
    },
    verification: {
      modelName: 'verifications',
    },
    socialProviders: {
      google: {
        clientId: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
      },
    },
    plugins: [
      magicLink({
        expiresIn: 60 * 10,
        rateLimit: {
          window: 60 * 60,
          max: 5,
        },
        sendMagicLink: async ({ email, url }) => {
          const { html, text } = renderMagicLinkEmail(url);
          await resend.emails.send({
            from: env.RESEND_FROM_EMAIL,
            to: email,
            subject: 'Sign in to Burnrate',
            html,
            text,
          });
        },
      }),
      bearer(),
      nextCookies(),
    ],
  });
}

export function getAuth() {
  authInstance ??= createAuth();
  return authInstance;
}
