'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { recurringRules } from '@/core/db/schema';
import { RecurringRuleSchema, type RecurringRule } from '@/core/domain/recurringRule';
import {
  CreateRecurringRuleInputSchema,
  UpdateRecurringRuleInputSchema,
  type CreateRecurringRuleInput,
  type UpdateRecurringRuleInput,
} from './dto';
import { buildRecurringRuleRow } from './service';
import { nowIso } from '@/core/lib/dates';

function revalidate(): void {
  revalidatePath('/recurring');
  revalidatePath('/');
  revalidatePath('/exports');
  revalidatePath('/transactions');
}

export async function createRecurringRule(input: CreateRecurringRuleInput): Promise<RecurringRule> {
  const parsed = CreateRecurringRuleInputSchema.parse(input);
  const row = buildRecurringRuleRow(parsed);
  await db.insert(recurringRules).values(row);
  revalidate();
  return RecurringRuleSchema.parse(row);
}

export async function updateRecurringRule(input: UpdateRecurringRuleInput): Promise<void> {
  const parsed = UpdateRecurringRuleInputSchema.parse(input);
  const { id, ...rest } = parsed;
  await db
    .update(recurringRules)
    .set({ ...rest, updatedAt: nowIso() })
    .where(eq(recurringRules.id, id));
  revalidate();
}

export async function pauseRecurringRule(id: string): Promise<void> {
  const now = nowIso();
  await db
    .update(recurringRules)
    .set({ pausedAt: now, updatedAt: now })
    .where(eq(recurringRules.id, id));
  revalidate();
}

export async function resumeRecurringRule(id: string): Promise<void> {
  const now = nowIso();
  await db
    .update(recurringRules)
    .set({ pausedAt: null, updatedAt: now })
    .where(eq(recurringRules.id, id));
  revalidate();
}
