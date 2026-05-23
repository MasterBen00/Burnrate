import 'client-only';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { RecurringRule } from '@/core/domain/recurringRule';

export function useRecurringRules(): RecurringRule[] | undefined {
  return useLiveQuery(() => db.recurringRules.toArray());
}
