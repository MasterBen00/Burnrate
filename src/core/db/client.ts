import 'server-only';
import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema';

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  // Soft warning instead of throwing at module load — lets the build succeed without env vars.
  // First DB call will fail clearly. Set TURSO_DATABASE_URL in .env.local for local dev.
  console.warn('[db] TURSO_DATABASE_URL is not set. DB calls will fail until configured.');
}

const client = createClient({
  url: url ?? 'file:./dev.db',
  ...(authToken ? { authToken } : {}),
});

export const db = drizzle(client, { schema });
export { schema };
