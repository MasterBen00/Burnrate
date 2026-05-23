import { toNextJsHandler } from 'better-auth/next-js';
import { getAuth } from '@/core/auth/server';
import { ensureFounderUser } from '@/core/db/seed';

const handler = async (request: Request) => {
  await ensureFounderUser();
  return getAuth().handler(request);
};

export const { GET, POST } = toNextJsHandler(handler);
