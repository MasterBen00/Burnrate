import { sqliteTable, text, integer, primaryKey, index, uniqueIndex } from 'drizzle-orm/sqlite-core';

// ---------- auth ----------

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    emailVerified: integer('email_verified', { mode: 'boolean' }).notNull().default(false),
    name: text('name'),
    image: text('image'),
    role: text('role', { enum: ['user', 'admin'] }).notNull().default('user'),
    weeklyDigestEnabled: integer('weekly_digest_enabled', { mode: 'boolean' }).notNull().default(true),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (t) => ({
    emailIdx: uniqueIndex('users_email_unique').on(t.email),
    roleIdx: index('users_role_idx').on(t.role),
  }),
);

export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
    token: text('token').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (t) => ({
    userIdx: index('sessions_user_id_idx').on(t.userId),
    tokenIdx: uniqueIndex('sessions_token_unique').on(t.token),
    expiresAtIdx: index('sessions_expires_at_idx').on(t.expiresAt),
  }),
);

export const authAccounts = sqliteTable(
  'auth_accounts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    providerId: text('provider_id').notNull(),
    accountId: text('account_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: integer('access_token_expires_at', { mode: 'timestamp' }),
    refreshTokenExpiresAt: integer('refresh_token_expires_at', { mode: 'timestamp' }),
    scope: text('scope'),
    password: text('password'),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (t) => ({
    userIdx: index('auth_accounts_user_id_idx').on(t.userId),
    providerAccountIdx: uniqueIndex('auth_accounts_provider_account_unique').on(t.providerId, t.accountId),
  }),
);

export const verifications = sqliteTable(
  'verifications',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
    createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
    updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  },
  (t) => ({
    identifierIdx: index('verifications_identifier_idx').on(t.identifier),
    expiresAtIdx: index('verifications_expires_at_idx').on(t.expiresAt),
  }),
);

// ---------- accounts ----------

export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    type: text('type', { enum: ['cash', 'bank', 'card', 'savings', 'emergency', 'bkash', 'nagad', 'digital_wallet'] }).notNull(),
    currency: text('currency').notNull().default('BDT'),
    openingBalance: integer('opening_balance').notNull().default(0),
    includeInBurn: integer('include_in_burn', { mode: 'boolean' }).notNull().default(true),
    includeInRunway: integer('include_in_runway', { mode: 'boolean' }).notNull().default(true),
    archivedAt: text('archived_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    userArchivedAtIdx: index('accounts_user_archived_at_idx').on(t.userId, t.archivedAt),
    userTypeIdx: index('accounts_user_type_idx').on(t.userId, t.type),
  }),
);

// ---------- categories ----------

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    parentId: text('parent_id'),
    nature: text('nature', { enum: ['mandatory', 'discretionary', 'income', 'transfer'] }).notNull().default('discretionary'),
    icon: text('icon'),
    color: text('color'),
    sortOrder: integer('sort_order').notNull().default(0),
    archivedAt: text('archived_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    userParentIdx: index('categories_user_parent_idx').on(t.userId, t.parentId),
    userNatureIdx: index('categories_user_nature_idx').on(t.userId, t.nature),
  }),
);

// ---------- transactions ----------

export const statementImportBatches = sqliteTable(
  'statement_import_batches',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    accountName: text('account_name').notNull(),
    createdAt: text('created_at').notNull(),
    importedCount: integer('imported_count').notNull(),
    undoneAt: text('undone_at'),
  },
  (t) => ({ userCreatedAtIdx: index('statement_import_batches_user_created_at_idx').on(t.userId, t.createdAt) }),
);

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind', {
      enum: ['expense', 'income', 'transfer', 'recurring_instance', 'installment_payment', 'debt_payment'],
    }).notNull(),
    amount: integer('amount').notNull(),
    currency: text('currency').notNull(),
    accountId: text('account_id').notNull().references(() => accounts.id),
    toAccountId: text('to_account_id').references(() => accounts.id),
    categoryId: text('category_id').references(() => categories.id),
    paymentMethod: text('payment_method'),
    note: text('note'),
    location: text('location'),
    receiptRef: text('receipt_ref'),
    occurredAt: text('occurred_at').notNull(),
    timezone: text('timezone').notNull().default('Asia/Dhaka'),
    sourceRuleId: text('source_rule_id'),
    importBatchId: text('import_batch_id').references(() => statementImportBatches.id),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    syncStatus: text('sync_status', { enum: ['local', 'pending', 'synced', 'error'] }).notNull().default('synced'),
  },
  (t) => ({
    userOccurredAtIdx: index('tx_user_occurred_at_idx').on(t.userId, t.occurredAt),
    userAccountOccurredAtIdx: index('tx_user_account_occurred_at_idx').on(t.userId, t.accountId, t.occurredAt),
    userCategoryOccurredAtIdx: index('tx_user_category_occurred_at_idx').on(t.userId, t.categoryId, t.occurredAt),
    userKindOccurredAtIdx: index('tx_user_kind_occurred_at_idx').on(t.userId, t.kind, t.occurredAt),
    userSyncStatusIdx: index('tx_user_sync_status_idx').on(t.userId, t.syncStatus),
    importBatchIdx: index('tx_import_batch_idx').on(t.importBatchId),
  }),
);

// ---------- tags ----------

export const tags = sqliteTable(
  'tags',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    color: text('color'),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    userNameIdx: uniqueIndex('tags_user_name_unique').on(t.userId, t.name),
  }),
);

export const transactionTags = sqliteTable(
  'transaction_tags',
  {
    transactionId: text('transaction_id').notNull().references(() => transactions.id, { onDelete: 'cascade' }),
    tagId: text('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.transactionId, t.tagId] }),
    userTagIdx: index('tx_tags_user_tag_idx').on(t.userId, t.tagId),
  }),
);

// ---------- balance snapshots (cache, not authority) ----------

export const balanceSnapshots = sqliteTable(
  'balance_snapshots',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    accountId: text('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
    balance: integer('balance').notNull(),
    asOf: text('as_of').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    userAccountAsOfIdx: index('balance_user_account_as_of_idx').on(t.userId, t.accountId, t.asOf),
  }),
);

// ---------- Phase 2 entities (defined now, unused in MVP) ----------

export const recurringRules = sqliteTable(
  'recurring_rules',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    amount: integer('amount').notNull(),
    currency: text('currency').notNull(),
    accountId: text('account_id').notNull().references(() => accounts.id),
    categoryId: text('category_id').references(() => categories.id),
    kind: text('kind', { enum: ['expense', 'income'] }).notNull(),
    cadence: text('cadence', { enum: ['daily', 'weekly', 'monthly', 'yearly'] }).notNull(),
    dayOfMonth: integer('day_of_month'),
    dayOfWeek: integer('day_of_week'),
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
    pausedAt: text('paused_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    userPausedIdx: index('recurring_rules_user_paused_idx').on(t.userId, t.pausedAt),
  }),
);

export const debts = sqliteTable(
  'debts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    principal: integer('principal').notNull(),
    outstanding: integer('outstanding').notNull(),
    apr: integer('apr'),
    accountId: text('account_id').references(() => accounts.id),
    categoryId: text('category_id').references(() => categories.id),
    openedAt: text('opened_at').notNull(),
    closedAt: text('closed_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    userClosedIdx: index('debts_user_closed_idx').on(t.userId, t.closedAt),
  }),
);

export const installments = sqliteTable(
  'installments',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    totalAmount: integer('total_amount').notNull(),
    installmentsTotal: integer('installments_total').notNull(),
    installmentsPaid: integer('installments_paid').notNull().default(0),
    amountPerInstallment: integer('amount_per_installment').notNull(),
    dueDayOfMonth: integer('due_day_of_month').notNull(),
    accountId: text('account_id').notNull().references(() => accounts.id),
    categoryId: text('category_id').references(() => categories.id),
    startedAt: text('started_at').notNull(),
    completedAt: text('completed_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    userCompletedIdx: index('installments_user_completed_idx').on(t.userId, t.completedAt),
  }),
);

export const goals = sqliteTable(
  'goals',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    targetAmount: integer('target_amount').notNull(),
    currency: text('currency').notNull(),
    targetDate: text('target_date').notNull(),
    accountId: text('account_id').references(() => accounts.id, { onDelete: 'set null' }),
    completedAt: text('completed_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    userCompletedIdx: index('goals_user_completed_idx').on(t.userId, t.completedAt),
  }),
);

export const budgets = sqliteTable(
  'budgets',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    categoryId: text('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
    amount: integer('amount').notNull(),
    currency: text('currency').notNull(),
    period: text('period', { enum: ['monthly'] }).notNull().default('monthly'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    userCategoryIdx: index('budgets_user_category_idx').on(t.userId, t.categoryId),
    userCategoryPeriodUnique: uniqueIndex('budgets_user_category_period_unique').on(t.userId, t.categoryId, t.period),
  }),
);

export const subscriptions = sqliteTable(
  'subscriptions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    service: text('service').notNull(),
    amount: integer('amount').notNull(),
    currency: text('currency').notNull(),
    cadence: text('cadence', { enum: ['monthly', 'yearly'] }).notNull(),
    accountId: text('account_id').notNull().references(() => accounts.id),
    categoryId: text('category_id').references(() => categories.id),
    nextRenewalAt: text('next_renewal_at').notNull(),
    canceledAt: text('canceled_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    userCanceledIdx: index('subscriptions_user_canceled_idx').on(t.userId, t.canceledAt),
  }),
);
