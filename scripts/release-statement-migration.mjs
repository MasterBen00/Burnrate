import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createClient } from '@libsql/client';

const migrations = new URL('../drizzle/', import.meta.url);
const tag = '0007_statement_import_batches';

export async function applyStatementMigration(client) {
  const journal = JSON.parse(await readFile(new URL('meta/_journal.json', migrations), 'utf8'));
  const index = journal.entries.findIndex((entry) => entry.tag === tag);
  if (index !== 7 || journal.entries.length !== index + 1) throw new Error('Unexpected release migration list');
  const expected = journal.entries.slice(0, index).map((entry) => entry.when);
  const { when } = journal.entries[index];
  const source = await readFile(new URL(tag + '.sql', migrations), 'utf8');
  const hash = createHash('sha256').update(source).digest('hex');
  const tx = await client.transaction('write');
  try {
    const { rows } = await tx.execute('SELECT hash, created_at FROM __drizzle_migrations ORDER BY created_at');
    const alreadyApplied = rows.length === expected.length + 1 && Number(rows.at(-1)?.created_at) === when;
    const base = alreadyApplied ? rows.slice(0, -1) : rows;
    if (JSON.stringify(base.map((row) => Number(row.created_at))) !== JSON.stringify(expected)) {
      throw new Error('Production migration history differs from the expected 0000–0006 baseline');
    }
    if (alreadyApplied) {
      if (rows.at(-1)?.hash !== hash) throw new Error('The recorded statement migration differs from this release');
    } else {
      for (const sql of source.split('--> statement-breakpoint').map((statement) => statement.trim()).filter(Boolean)) {
        await tx.execute(sql);
      }
      await tx.execute({
        sql: 'INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)',
        args: [hash, when],
      });
    }
    await tx.execute('SELECT id, user_id, imported_count, undone_at FROM statement_import_batches LIMIT 0');
    await tx.execute('SELECT import_batch_id FROM transactions LIMIT 0');
    await tx.commit();
    return alreadyApplied ? 'already applied' : 'applied';
  } finally {
    if (!tx.closed) await tx.rollback();
    tx.close();
  }
}

if (process.argv.includes('--production-release')) {
  const env = process.env.VERCEL_ENV;
  if (env === 'preview' || env === 'development') {
    console.log('Statement migration skipped outside production.');
  } else {
    try {
      if (env !== 'production') throw new Error('Vercel production environment is required');
      if (process.env.VERCEL_GIT_COMMIT_REF && process.env.VERCEL_GIT_COMMIT_REF !== 'master') {
        throw new Error('The release must build from master');
      }
      const url = new URL(process.env.TURSO_DATABASE_URL ?? 'file:');
      const authToken = process.env.TURSO_AUTH_TOKEN;
      if (!['libsql:', 'https:'].includes(url.protocol) || !url.hostname.endsWith('.turso.io') || !authToken) {
        throw new Error('Production Turso connection is missing or invalid');
      }
      const client = createClient({ url: url.href, authToken });
      try {
        const status = await applyStatementMigration(client);
        console.log(tag + ' ' + status + '; production schema verified.');
      } finally {
        client.close();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      const known = /^(Vercel production environment|The release must|Production Turso connection|Production migration history|The recorded statement migration|Unexpected release migration)/.test(message);
      console.error('Statement import migration aborted. ' + (known ? message : 'Check the production migration state.'));
      process.exitCode = 1;
    }
  }
}
