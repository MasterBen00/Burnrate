import 'client-only';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db';
import type { Category } from '@/core/domain/category';

export function useCategories(): Category[] | undefined {
  return useLiveQuery(() => db.categories.toArray());
}
