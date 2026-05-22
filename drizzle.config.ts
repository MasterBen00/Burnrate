import { config as loadEnv } from 'dotenv';
import type { Config } from 'drizzle-kit';

// drizzle-kit is a separate CLI; it doesn't auto-load Next.js .env files.
// Load .env.local first (the Next.js convention), then fall back to .env.
loadEnv({ path: '.env.local' });
loadEnv();

const url = process.env.TURSO_DATABASE_URL ?? 'file:./dev.db';
const authToken = process.env.TURSO_AUTH_TOKEN;
const isLocalFile = url.startsWith('file:');

// `turso` dialect requires authToken; `sqlite` works with local file URLs.
// Runtime stays on `drizzle-orm/libsql` either way — only drizzle-kit's dialect picker cares.
const config = isLocalFile
  ? ({
      schema: './src/core/db/schema.ts',
      out: './drizzle',
      dialect: 'sqlite',
      dbCredentials: { url },
    } satisfies Config)
  : ({
      schema: './src/core/db/schema.ts',
      out: './drizzle',
      dialect: 'turso',
      dbCredentials: { url, authToken: authToken ?? '' },
    } satisfies Config);

export default config;
