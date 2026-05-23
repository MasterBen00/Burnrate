import 'client-only';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { Account } from '@/core/domain/account';

export function useAccounts(): Account[] | undefined {
  return useLiveQuery(() => db.accounts.toArray());
}
