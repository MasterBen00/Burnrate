'use server';

import { revalidatePath } from 'next/cache';
import { requireActionUser } from '@/core/auth/session';
import { UnauthorizedError } from '@/core/lib/errors';
import {
  StatementInputError,
  commitStatementImport,
  previewStatementImport,
  undoStatementImport,
} from './statement-store';

async function runStatementAction<T>(action: (userId: string) => Promise<T>) {
  try {
    const user = await requireActionUser();
    return { data: await action(user.id) };
  } catch (error) {
    if (error instanceof StatementInputError || error instanceof UnauthorizedError) return { error: error.message };
    console.error('[statement import]', error instanceof Error ? error.name : 'Failed');
    return { error: 'Could not complete this import action. Try again.' };
  }
}

function revalidateLedger() {
  for (const path of ['/', '/transactions', '/transactions/import', '/dashboard', '/accounts', '/exports']) {
    revalidatePath(path);
  }
}

export async function previewBankStatement(input: unknown) {
  return runStatementAction((userId) => previewStatementImport(userId, input));
}

export async function importBankStatement(input: unknown) {
  return runStatementAction(async (userId) => {
    const result = await commitStatementImport(userId, input);
    revalidateLedger();
    return result;
  });
}

export async function undoBankStatement(id: unknown) {
  return runStatementAction(async (userId) => {
    const ids = await undoStatementImport(userId, id);
    revalidateLedger();
    return ids;
  });
}
