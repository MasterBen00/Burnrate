import 'server-only';

import { z } from 'zod';

const AuthEnvSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32, 'must be at least 32 characters'),
  BETTER_AUTH_URL: z.string().url(),
  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  RESEND_FROM_EMAIL: z.string().min(1),
  MAINTAINER_USER_ID: z.string().min(1),
});

export type AuthEnv = z.infer<typeof AuthEnvSchema>;

export function getAuthEnv(): AuthEnv {
  const parsed = AuthEnvSchema.safeParse(process.env);

  if (parsed.success) {
    return parsed.data;
  }

  const missing = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');

  throw new Error(`Auth environment is not configured: ${missing}`);
}
