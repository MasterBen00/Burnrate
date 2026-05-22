# Migrations Workflow

## Tooling

- `drizzle-kit` generates and runs migrations.
- Migration files land in `drizzle/` at the project root.
- Both the schema source (`src/core/db/schema.ts`) and generated migrations are committed.

## Local workflow

```bash
# 1. Edit src/core/db/schema.ts
# 2. Generate a migration
pnpm drizzle-kit generate

# 3. Review the generated SQL in drizzle/NNNN_<name>.sql
# 4. Apply locally
pnpm db:migrate
```

`db:migrate` is a script in `package.json` that runs `drizzle-kit migrate` against the configured Turso database.

## Production workflow

We do **not** run migrations on Vercel deploy. Production migrations are an explicit, deliberate step:

```bash
# Set production env
export TURSO_DATABASE_URL=...
export TURSO_AUTH_TOKEN=...

# Verify intended changes
pnpm drizzle-kit migrate --dry-run

# Apply
pnpm db:migrate

# Verify
pnpm db:status
```

Run from the maintainer's machine, not CI, until we have proper migration tooling with rollback support.

## Rules

- Migrations are append-only. Never edit a migration file once committed.
- A migration that changes data must include the inverse path or document a manual rollback procedure in its commit message.
- Destructive migrations (dropping a column, table) require an ADR.

## Backup before destructive changes

Turso supports point-in-time recovery. Before any destructive migration, snapshot the DB:

```bash
turso db shell burnrate ".dump" > backups/burnrate-YYYY-MM-DD.sql
```

Store in a private location. Not committed.

## Dexie schema versioning

When the Drizzle schema changes in a way that affects client data, bump the Dexie schema version in `src/core/dexie/db.ts`:

```ts
const db = new Dexie('burnrate');
db.version(1).stores({ ... });  // initial
db.version(2).stores({ transactions: 'id, occurredAt, accountId, syncStatus' })
  .upgrade(async tx => {
    // migrate existing rows to new shape
  });
```

Don't skip versions. Don't edit historical versions.
