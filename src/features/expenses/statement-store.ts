import 'server-only';
import { createHash } from 'node:crypto';
import { and, desc, eq, gte, isNull, lt } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/core/db/client';
import { accounts, statementImportBatches, transactions } from '@/core/db/schema';
import { CreateTransactionInputSchema, StatementMappingSchema } from './dto';
import { buildTransactionRow } from './service';
import { MAX_STATEMENT_BYTES, classifyStatement, parseStatement } from './statement';

const StatementRequestSchema = z.object({
  csv: z.string().min(1).refine((value) => Buffer.byteLength(value, 'utf8') <= MAX_STATEMENT_BYTES, 'Use a CSV smaller than 256 KB.'),
  mapping: StatementMappingSchema,
});

const BatchIdSchema = z.string().uuid();
const CommitRequestSchema = StatementRequestSchema.extend({
  batchId: BatchIdSchema,
  signature: z.string().regex(/^[0-9a-f]{64}$/),
});

export class StatementInputError extends Error {}

function parseRequest<T>(parsed: z.SafeParseReturnType<unknown, T>): T {
  if (!parsed.success) throw new StatementInputError(parsed.error.issues[0]?.message ?? 'Check the CSV import setup.');
  return parsed.data;
}

async function makePreview(connection: Pick<typeof db, 'select'>, userId: string, request: z.infer<typeof StatementRequestSchema>) {
  const { csv, mapping } = request;
  const [account] = await connection.select().from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.id, mapping.accountId), isNull(accounts.archivedAt)));
  if (!account) throw new StatementInputError('Choose an active account.');

  let statement: ReturnType<typeof parseStatement>;
  let preview: ReturnType<typeof classifyStatement>;
  try {
    statement = parseStatement(csv);
    preview = classifyStatement(statement, mapping, []);
  } catch (error) {
    throw new StatementInputError(error instanceof Error ? error.message : 'Could not read this CSV.');
  }

  const dates = preview.flatMap((row) => row.occurredAt ?? []).sort();
  const start = dates.at(0)?.slice(0, 10);
  const end = dates.at(-1)?.slice(0, 10);
  if (start && end) {
    const lastDay = end + 'T24:';
    const existing = await connection.select({
      amount: transactions.amount,
      kind: transactions.kind,
      note: transactions.note,
      occurredAt: transactions.occurredAt,
    }).from(transactions).where(and(
      eq(transactions.userId, userId),
      eq(transactions.accountId, account.id),
      eq(transactions.currency, account.currency),
      gte(transactions.occurredAt, start),
      lt(transactions.occurredAt, lastDay),
    ));
    preview = classifyStatement(statement, mapping, existing);
  }

  const signature = createHash('sha256')
    .update(JSON.stringify([account.id, account.currency, preview]))
    .digest('hex');
  return { account, rows: preview, signature };
}

export async function previewStatementImport(userId: string, input: unknown) {
  const request = parseRequest(StatementRequestSchema.safeParse(input));
  const { account, rows, signature } = await makePreview(db, userId, request);
  return { currency: account.currency, rows, signature, batchId: crypto.randomUUID() };
}

export async function commitStatementImport(userId: string, input: unknown) {
  const request = parseRequest(CommitRequestSchema.safeParse(input));
  const batchWhere = and(eq(statementImportBatches.userId, userId), eq(statementImportBatches.id, request.batchId));
  return db.transaction(async (tx) => {
    const [batch] = await tx.select().from(statementImportBatches).where(batchWhere);
    if (batch) {
      if (batch.undoneAt) throw new StatementInputError('This import was undone. Preview the file again to re-import it.');
      const imported = await tx.select().from(transactions)
        .where(and(eq(transactions.userId, userId), eq(transactions.importBatchId, batch.id)));
      return { count: batch.importedCount, transactions: imported.map(({ importBatchId: _, ...row }) => row) };
    }

    const { account, rows, signature } = await makePreview(tx, userId, request);
    if (signature !== request.signature) throw new StatementInputError('The account or duplicate matches changed. Preview the file again.');
    const imported = rows.flatMap((row) => row.status === 'ready' ? [
      buildTransactionRow(CreateTransactionInputSchema.parse({
        ...row,
        accountId: account.id,
        currency: account.currency,
        timezone: 'UTC',
      }), userId),
    ] : []);
    if (!imported.length) throw new StatementInputError('There are no new valid transactions to import.');

    await tx.insert(statementImportBatches).values({
      id: request.batchId,
      userId,
      accountName: account.name,
      createdAt: new Date().toISOString(),
      importedCount: imported.length,
    });
    for (let i = 0; i < imported.length; i += 40) {
      await tx.insert(transactions).values(
        imported.slice(i, i + 40).map((row) => ({ ...row, importBatchId: request.batchId })),
      );
    }
    return { count: imported.length, transactions: imported };
  });
}

export async function undoStatementImport(userId: string, id: unknown) {
  const batchId = parseRequest(BatchIdSchema.safeParse(id));
  return db.transaction(async (tx) => {
    const where = and(eq(statementImportBatches.userId, userId), eq(statementImportBatches.id, batchId));
    const [batch] = await tx.select().from(statementImportBatches).where(where);
    if (!batch) throw new StatementInputError('Import batch not found.');
    if (batch.undoneAt) return [];

    const deleted = await tx.delete(transactions)
      .where(and(eq(transactions.userId, userId), eq(transactions.importBatchId, batchId)))
      .returning({ id: transactions.id });
    await tx.update(statementImportBatches).set({ undoneAt: new Date().toISOString() }).where(where);
    return deleted.map((row) => row.id);
  });
}

export async function listStatementImports(userId: string) {
  return db.select().from(statementImportBatches)
    .where(eq(statementImportBatches.userId, userId))
    .orderBy(desc(statementImportBatches.createdAt));
}
