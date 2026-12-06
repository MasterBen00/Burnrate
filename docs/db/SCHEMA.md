# Database Schema (Turso / libSQL via Drizzle)

The canonical schema. Source of truth is `src/core/db/schema.ts` — but if these ever diverge, **this doc is wrong**. The code is authoritative once written. Keep them in sync via the Session End protocol.

**F008 schema pivot implemented:** auth tables live in `0001_lovely_wrecker.sql`; ownership columns, founder backfill SQL, and composite user indexes live in `0002_fancy_felicia_hardy.sql`. App code treats `user_id` as required and derives it from the authenticated session only.

---

## ER overview (mermaid)

```mermaid
erDiagram
  ACCOUNTS ||--o{ TRANSACTIONS : "owns"
  CATEGORIES ||--o{ TRANSACTIONS : "categorizes"
  CATEGORIES ||--o{ CATEGORIES : "parent of"
  TAGS ||--o{ TRANSACTION_TAGS : "labels"
  TRANSACTIONS ||--o{ TRANSACTION_TAGS : "tagged by"
  RECURRING_RULES ||--o{ TRANSACTIONS : "generates"
  ACCOUNTS ||--o{ BALANCE_SNAPSHOTS : "snapshotted"
```

---

## Tables

### `users`

Auth user table. Created for F008 hosted multi-user mode.

| Column | Type | Notes |
|---|---|---|
| id | text PK | canonical user identifier |
| email | text NOT NULL UNIQUE | sign-in email |
| emailVerified | integer NOT NULL DEFAULT false | boolean |
| name | text NULL | profile/display name |
| image | text NULL | avatar URL from OAuth |
| role | text NOT NULL DEFAULT 'user' | `user` `admin` |
| createdAt | integer NOT NULL | timestamp |
| updatedAt | integer NOT NULL | timestamp |

Indexes: unique `(email)`, `(role)`.

### `sessions`

Database-backed Better Auth sessions.

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| userId | text NOT NULL FK -> users(id) ON DELETE CASCADE |
| expiresAt | integer NOT NULL | timestamp |
| token | text NOT NULL UNIQUE |
| ipAddress | text NULL |
| userAgent | text NULL |
| createdAt | integer NOT NULL | timestamp |
| updatedAt | integer NOT NULL | timestamp |

Indexes: `(userId)`, unique `(token)`, `(expiresAt)`.

### `auth_accounts`

OAuth / provider identity links. Named `auth_accounts` to avoid colliding with Burnrate's financial `accounts` table.

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| userId | text NOT NULL FK -> users(id) ON DELETE CASCADE |
| providerId | text NOT NULL | e.g. `google` |
| accountId | text NOT NULL | provider's user/account id |
| accessToken | text NULL |
| refreshToken | text NULL |
| idToken | text NULL |
| accessTokenExpiresAt | integer NULL | timestamp |
| refreshTokenExpiresAt | integer NULL | timestamp |
| scope | text NULL |
| password | text NULL | unused for F008 passwordless launch |
| createdAt | integer NOT NULL | timestamp |
| updatedAt | integer NOT NULL | timestamp |

Indexes: `(userId)`, unique `(providerId, accountId)`.

### `verifications`

Magic-link verification tokens.

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| identifier | text NOT NULL | email |
| value | text NOT NULL UNIQUE | token |
| expiresAt | integer NOT NULL | timestamp |
| createdAt | integer NOT NULL | timestamp |
| updatedAt | integer NOT NULL | timestamp |

Indexes: `(identifier)`, unique `(value)`, `(expiresAt)`.

### `accounts`

| Column | Type | Notes |
|---|---|---|
| id | text PK | uuid v7 |
| name | text NOT NULL | display name |
| type | text NOT NULL | `cash` `bank` `card` `savings` `emergency` `bkash` `nagad` `digital_wallet` |
| currency | text NOT NULL | ISO 4217, default 'BDT' |
| openingBalance | integer NOT NULL DEFAULT 0 | minor units |
| includeInBurn | integer NOT NULL DEFAULT 1 | boolean — counts toward burn metrics |
| includeInRunway | integer NOT NULL DEFAULT 1 | boolean — counts toward runway numerator |
| archivedAt | text NULL | ISO; soft-delete |
| createdAt | text NOT NULL |
| updatedAt | text NOT NULL |

Indexes: `(archivedAt)`, `(type)`.

### `categories`

| Column | Type | Notes |
|---|---|---|
| id | text PK | uuid v7 |
| name | text NOT NULL |
| parentId | text NULL FK → categories(id) | hierarchical, single-level deep recommended |
| nature | text NOT NULL DEFAULT 'discretionary' | `mandatory` `discretionary` `income` `transfer` |
| icon | text NULL | lucide icon name |
| color | text NULL | hex |
| sortOrder | integer NOT NULL DEFAULT 0 |
| archivedAt | text NULL |
| createdAt | text NOT NULL |
| updatedAt | text NOT NULL |

Indexes: `(parentId)`, `(nature)`.

### `transactions`

| Column | Type | Notes |
|---|---|---|
| id | text PK | uuid v7 |
| kind | text NOT NULL | `expense` `income` `transfer` `recurring_instance` `installment_payment` `debt_payment` |
| amount | integer NOT NULL | minor units, always positive |
| currency | text NOT NULL | ISO 4217 |
| accountId | text NOT NULL FK → accounts(id) |
| toAccountId | text NULL FK → accounts(id) | only for `transfer` |
| categoryId | text NULL FK → categories(id) |
| paymentMethod | text NULL | e.g. 'cash', 'card', 'bkash-app' |
| note | text NULL |
| location | text NULL |
| receiptRef | text NULL | path / URL to attachment (Phase 3) |
| occurredAt | text NOT NULL | ISO, user-facing time |
| timezone | text NOT NULL DEFAULT 'Asia/Dhaka' | IANA |
| sourceRuleId | text NULL | back-ref to recurring/debt rule |
| importBatchId | text NULL FK → statement_import_batches(id) | assigned by statement import |
| createdAt | text NOT NULL |
| updatedAt | text NOT NULL |
| syncStatus | text NOT NULL DEFAULT 'synced' | `local` `pending` `synced` `error` |

Indexes: `(occurredAt)`, `(accountId, occurredAt)`, `(categoryId, occurredAt)`, `(kind, occurredAt)`, `(syncStatus)`.

### `statement_import_batches`

Each row belongs to a user and holds the selected account name, original import count, creation time and optional undo time. Migration `0007_statement_import_batches.sql` adds the table and the indexed nullable batch reference on transactions. Only statement import actions write either field.

### `tags`

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| name | text NOT NULL UNIQUE |
| color | text NULL |
| createdAt | text NOT NULL |

### `transaction_tags` (M:N)

| Column | Type | Notes |
|---|---|---|
| transactionId | text NOT NULL FK |
| tagId | text NOT NULL FK |

PK: `(transactionId, tagId)`. Indexes: `(tagId)`.

### `recurring_rules` (Phase 2)

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| label | text NOT NULL |
| amount | integer NOT NULL |
| currency | text NOT NULL |
| accountId | text NOT NULL FK |
| categoryId | text NULL FK |
| kind | text NOT NULL | `expense` `income` |
| cadence | text NOT NULL | `daily` `weekly` `monthly` `yearly` |
| dayOfMonth | integer NULL | for monthly |
| dayOfWeek | integer NULL | for weekly |
| startDate | text NOT NULL |
| endDate | text NULL |
| pausedAt | text NULL |
| createdAt | text NOT NULL |
| updatedAt | text NOT NULL |

### `balance_snapshots` (cache, not authority)

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| accountId | text NOT NULL FK |
| balance | integer NOT NULL |
| asOf | text NOT NULL | ISO |
| createdAt | text NOT NULL |

Indexes: `(accountId, asOf)`. Reminder: rebuildable from `transactions`.

### `debts` (Phase 2)

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| label | text NOT NULL |
| principal | integer NOT NULL |
| outstanding | integer NOT NULL | computed; cached |
| apr | integer NULL | basis points |
| accountId | text NULL FK |
| categoryId | text NULL FK |
| openedAt | text NOT NULL |
| closedAt | text NULL |
| createdAt | text NOT NULL |
| updatedAt | text NOT NULL |

### `installments` (Phase 2)

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| label | text NOT NULL |
| totalAmount | integer NOT NULL |
| installmentsTotal | integer NOT NULL |
| installmentsPaid | integer NOT NULL DEFAULT 0 |
| amountPerInstallment | integer NOT NULL |
| dueDayOfMonth | integer NOT NULL |
| accountId | text NOT NULL FK |
| categoryId | text NULL FK |
| startedAt | text NOT NULL |
| completedAt | text NULL |
| createdAt | text NOT NULL |
| updatedAt | text NOT NULL |

### `subscriptions` (Phase 2)

| Column | Type | Notes |
|---|---|---|
| id | text PK |
| service | text NOT NULL | e.g. 'Netflix' |
| amount | integer NOT NULL |
| currency | text NOT NULL |
| cadence | text NOT NULL | `monthly` `yearly` |
| accountId | text NOT NULL FK |
| categoryId | text NULL FK |
| nextRenewalAt | text NOT NULL |
| canceledAt | text NULL |
| createdAt | text NOT NULL |
| updatedAt | text NOT NULL |

---

## Indexing strategy

- All FK columns have an index implicit via Drizzle when declared as `references()`.
- Compound indexes on `(accountId, occurredAt)` and `(categoryId, occurredAt)` because they are the dominant access patterns (account ledger views, category breakdowns).
- There is no transaction FTS index. History searches notes with a literal substring on the server. Mobile matches cached notes locally.

## Migration strategy

- Use `drizzle-kit` to generate migrations. Commit them.
- Production migrations apply via a one-shot script (`pnpm db:migrate`) — no automatic apply on deploy until we have backups in place.
- Never destructive without a backup. `drizzle-kit drop` is for dev only.
- See `MIGRATIONS.md` for the workflow.
