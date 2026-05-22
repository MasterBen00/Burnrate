import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core';

// ---------- accounts ----------

export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey(),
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
    archivedAtIdx: index('accounts_archived_at_idx').on(t.archivedAt),
    typeIdx: index('accounts_type_idx').on(t.type),
  }),
);

// ---------- categories ----------

export const categories = sqliteTable(
  'categories',
  {
    id: text('id').primaryKey(),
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
    parentIdx: index('categories_parent_idx').on(t.parentId),
    natureIdx: index('categories_nature_idx').on(t.nature),
  }),
);

// ---------- transactions ----------

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey(),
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
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
    syncStatus: text('sync_status', { enum: ['local', 'pending', 'synced', 'error'] }).notNull().default('synced'),
  },
  (t) => ({
    occurredAtIdx: index('tx_occurred_at_idx').on(t.occurredAt),
    accountOccurredAtIdx: index('tx_account_occurred_at_idx').on(t.accountId, t.occurredAt),
    categoryOccurredAtIdx: index('tx_category_occurred_at_idx').on(t.categoryId, t.occurredAt),
    kindOccurredAtIdx: index('tx_kind_occurred_at_idx').on(t.kind, t.occurredAt),
    syncStatusIdx: index('tx_sync_status_idx').on(t.syncStatus),
  }),
);

// ---------- tags ----------

export const tags = sqliteTable('tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
  color: text('color'),
  createdAt: text('created_at').notNull(),
});

export const transactionTags = sqliteTable(
  'transaction_tags',
  {
    transactionId: text('transaction_id').notNull().references(() => transactions.id, { onDelete: 'cascade' }),
    tagId: text('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.transactionId, t.tagId] }),
    tagIdx: index('tx_tags_tag_idx').on(t.tagId),
  }),
);

// ---------- balance snapshots (cache, not authority) ----------

export const balanceSnapshots = sqliteTable(
  'balance_snapshots',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
    balance: integer('balance').notNull(),
    asOf: text('as_of').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    accountAsOfIdx: index('balance_account_as_of_idx').on(t.accountId, t.asOf),
  }),
);

// ---------- Phase 2 entities (defined now, unused in MVP) ----------

export const recurringRules = sqliteTable('recurring_rules', {
  id: text('id').primaryKey(),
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
});

export const debts = sqliteTable('debts', {
  id: text('id').primaryKey(),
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
});

export const installments = sqliteTable('installments', {
  id: text('id').primaryKey(),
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
});

export const subscriptions = sqliteTable('subscriptions', {
  id: text('id').primaryKey(),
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
});
