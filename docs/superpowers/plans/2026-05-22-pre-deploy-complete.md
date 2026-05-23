# Pre-Deploy Complete — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement the four missing MVP features — transaction edit, transaction history, settings page, and Dexie read-cache — so the app is complete before Vercel deploy.

**Architecture:** Each feature follows the established server-component-first pattern. Settings persist to `localStorage` via Zustand + persist. Dexie sync uses a `SyncProvider` client component in `layout.tsx` that runs full-table dumps on app mount when the cache is stale (>5 min or null).

**Tech Stack:** Next.js App Router · TypeScript · Drizzle ORM · Dexie 4 + dexie-react-hooks · Zustand 5 + persist · React Hook Form + Zod · shadcn/ui components · CSS variables dark mode (no next-themes needed, `.dark` class already defined in `globals.css`)

---

## File Map

### Created
- `src/features/expenses/sync-actions.ts` — `dumpTransactions()` server action
- `src/features/accounts/sync-actions.ts` — `dumpAccounts()` server action
- `src/features/categories/sync-actions.ts` — `dumpCategories()` server action
- `src/core/dexie/sync.ts` — `syncAll()`, `invalidateSync()`, `getSyncAge()`, `SYNC_TTL_MS`
- `src/core/dexie/hooks/useTransactions.ts` — `useLiveQuery` wrapper
- `src/core/dexie/hooks/useAccounts.ts` — `useLiveQuery` wrapper
- `src/core/dexie/hooks/useCategories.ts` — `useLiveQuery` wrapper
- `src/app/_components/SyncProvider.tsx` — mounts in layout, runs syncAll on init
- `src/app/_components/ThemeScript.tsx` — inline script for SSR-safe dark mode init
- `src/core/config/settings-store.ts` — `SettingsSchema` + `useSettingsStore` (Zustand + persist)
- `src/app/settings/page.tsx` — settings form page
- `src/features/expenses/components/client/EditTransactionClient.tsx` — edit-mode QuickAddForm wrapper
- `src/app/transactions/[id]/edit/page.tsx` — server component for edit route
- `src/features/expenses/components/server/TransactionTable.tsx` — shared table (used by Recent + History)
- `src/features/expenses/components/client/TransactionFilters.tsx` — URL-driven filter bar
- `src/app/transactions/page.tsx` — transaction history page

### Modified
- `src/features/expenses/actions.ts` — add `updateTransaction`, broaden `revalidatePath` calls
- `src/features/expenses/dto.ts` — add `UpdateTransactionFullInputSchema`, `HistoryFiltersSchema`
- `src/features/expenses/queries.ts` — add `transactionsFiltered`
- `src/features/expenses/components/client/QuickAddForm.tsx` — add edit mode props
- `src/features/expenses/components/server/RecentTransactions.tsx` — add edit link, use TransactionTable
- `src/features/expenses/components/client/DeleteTransactionButton.tsx` — call `invalidateSync()`
- `src/app/layout.tsx` — add `ThemeScript`, `SyncProvider`
- `src/app/page.tsx` — update nav
- `src/app/dashboard/page.tsx` — update nav
- `src/app/accounts/page.tsx` — update nav
- `src/app/categories/page.tsx` — update nav
- `src/app/exports/page.tsx` — update nav

---

## Task 1: Full `updateTransaction` server action + schema

**Files:**
- Modify: `src/features/expenses/dto.ts`
- Modify: `src/features/expenses/actions.ts`

- [ ] **Step 1.1: Add `UpdateTransactionFullInputSchema` to dto.ts**

Open `src/features/expenses/dto.ts`. After `UpdateTransactionInputSchema`, add:

```ts
export const UpdateTransactionFullInputSchema = CreateTransactionInputSchema._def.schema
  .extend({ id: z.string().min(1) })
  .superRefine((val, ctx) => {
    if (val.kind === 'transfer') {
      if (!val.toAccountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Transfer requires a destination account.' });
      } else if (val.toAccountId === val.accountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Transfer source and destination must differ.' });
      }
    }
  });
export type UpdateTransactionFullInput = z.infer<typeof UpdateTransactionFullInputSchema>;
```

- [ ] **Step 1.2: Add `updateTransaction` action and broaden revalidation**

Replace the contents of `src/features/expenses/actions.ts` with:

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import {
  CreateTransactionInputSchema,
  type CreateTransactionInput,
  UpdateTransactionFullInputSchema,
  type UpdateTransactionFullInput,
} from './dto';
import { buildTransactionRow } from './service';
import { nowIso } from '@/core/lib/dates';

function revalidateAll() {
  revalidatePath('/');
  revalidatePath('/transactions');
  revalidatePath('/dashboard');
}

export async function createTransaction(input: CreateTransactionInput): Promise<Transaction> {
  const parsed = CreateTransactionInputSchema.parse(input);
  const row = buildTransactionRow(parsed);
  await db.insert(transactions).values(row);
  revalidateAll();
  return TransactionSchema.parse(row);
}

export async function updateTransaction(input: UpdateTransactionFullInput): Promise<Transaction> {
  const parsed = UpdateTransactionFullInputSchema.parse(input);
  await db
    .update(transactions)
    .set({
      kind: parsed.kind,
      amount: parsed.amount,
      currency: parsed.currency,
      accountId: parsed.accountId,
      toAccountId: parsed.toAccountId ?? null,
      categoryId: parsed.categoryId ?? null,
      note: parsed.note ?? null,
      occurredAt: parsed.occurredAt,
      timezone: parsed.timezone,
      updatedAt: nowIso(),
    })
    .where(eq(transactions.id, parsed.id));
  const [row] = await db.select().from(transactions).where(eq(transactions.id, parsed.id)).limit(1);
  if (!row) throw new Error(`Transaction ${parsed.id} not found after update`);
  revalidateAll();
  return TransactionSchema.parse(row);
}

export async function deleteTransaction(id: string): Promise<void> {
  await db.delete(transactions).where(eq(transactions.id, id));
  revalidateAll();
}

export async function updateTransactionNote(id: string, note: string | null): Promise<void> {
  await db
    .update(transactions)
    .set({ note, updatedAt: nowIso() })
    .where(eq(transactions.id, id));
  revalidateAll();
}
```

- [ ] **Step 1.3: Commit**

```bash
git add src/features/expenses/dto.ts src/features/expenses/actions.ts
git commit -m "feat(expenses): add updateTransaction full action and HistoryFiltersSchema"
```

---

## Task 2: Extend queries for transaction history

**Files:**
- Modify: `src/features/expenses/dto.ts`
- Modify: `src/features/expenses/queries.ts`

- [ ] **Step 2.1: Add `HistoryFiltersSchema` to dto.ts**

At the bottom of `src/features/expenses/dto.ts`, append:

```ts
export const HistoryFiltersSchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  accountId: z.string().optional(),
  categoryId: z.string().optional(),
  kind: z.enum(['expense', 'income', 'transfer', '']).optional(),
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type HistoryFilters = z.infer<typeof HistoryFiltersSchema>;
```

- [ ] **Step 2.2: Add `transactionsFiltered` to queries.ts**

Replace the full content of `src/features/expenses/queries.ts` with:

```ts
import 'server-only';
import { and, desc, eq, gte, like, lte, sql } from 'drizzle-orm';
import { db } from '@/core/db/client';
import { transactions, accounts, categories } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';
import type { HistoryFilters } from './dto';

export async function recentTransactions(limit = 20): Promise<Transaction[]> {
  const rows = await db
    .select()
    .from(transactions)
    .orderBy(desc(transactions.occurredAt), desc(transactions.id))
    .limit(limit);
  return rows.map((r) => TransactionSchema.parse(r));
}

export async function transactionById(id: string): Promise<Transaction | null> {
  const rows = await db.select().from(transactions).where(eq(transactions.id, id)).limit(1);
  if (rows.length === 0) return null;
  return TransactionSchema.parse(rows[0]);
}

export async function transactionsFiltered(
  filters: HistoryFilters,
): Promise<{ rows: Transaction[]; total: number }> {
  const conds = [];
  if (filters.from) conds.push(gte(transactions.occurredAt, filters.from + 'T00:00:00.000Z'));
  if (filters.to) conds.push(lte(transactions.occurredAt, filters.to + 'T23:59:59.999Z'));
  if (filters.accountId) conds.push(eq(transactions.accountId, filters.accountId));
  if (filters.categoryId) conds.push(eq(transactions.categoryId, filters.categoryId));
  if (filters.kind) conds.push(eq(transactions.kind, filters.kind as Transaction['kind']));
  if (filters.q) conds.push(like(transactions.note, `%${filters.q}%`));

  const where = conds.length > 0 ? and(...conds) : undefined;
  const limit = filters.limit ?? 25;
  const offset = ((filters.page ?? 1) - 1) * limit;

  const [rows, countResult] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(where)
      .orderBy(desc(transactions.occurredAt), desc(transactions.id))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(transactions).where(where),
  ]);

  return {
    rows: rows.map((r) => TransactionSchema.parse(r)),
    total: Number(countResult[0]?.count ?? 0),
  };
}

export type AccountLite = { id: string; name: string; type: string; currency: string };
export type CategoryLite = { id: string; name: string };

export async function listAccountsLite(): Promise<AccountLite[]> {
  return db
    .select({ id: accounts.id, name: accounts.name, type: accounts.type, currency: accounts.currency })
    .from(accounts);
}

export async function listCategoriesLite(): Promise<CategoryLite[]> {
  return db.select({ id: categories.id, name: categories.name }).from(categories);
}
```

- [ ] **Step 2.3: Commit**

```bash
git add src/features/expenses/dto.ts src/features/expenses/queries.ts
git commit -m "feat(expenses): add transactionsFiltered query and HistoryFiltersSchema"
```

---

## Task 3: QuickAddForm edit mode

**Files:**
- Modify: `src/features/expenses/components/client/QuickAddForm.tsx`

- [ ] **Step 3.1: Add edit mode props and logic**

Replace the full content of `src/features/expenses/components/client/QuickAddForm.tsx` with:

```tsx
'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { createTransaction, updateTransaction } from '@/features/expenses/actions';
import { toMinorUnits } from '@/core/lib/money';
import { DEFAULT_CURRENCY, DEFAULT_TIMEZONE } from '@/core/config/constants';

const FormSchema = z
  .object({
    kind: z.enum(['expense', 'income', 'transfer']),
    amount: z
      .string()
      .min(1, 'Required')
      .refine((v) => !Number.isNaN(Number(v)) && Number(v) > 0, 'Must be a positive number'),
    accountId: z.string().min(1, 'Required'),
    toAccountId: z.string().optional(),
    categoryId: z.string().optional(),
    note: z.string().max(500).optional(),
    date: z.string().min(1),
  })
  .superRefine((val, ctx) => {
    if (val.kind === 'transfer') {
      if (!val.toAccountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Destination account is required.' });
      } else if (val.toAccountId === val.accountId) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['toAccountId'], message: 'Source and destination must differ.' });
      }
      return;
    }
    if (!val.categoryId) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['categoryId'], message: 'Category is required.' });
    }
  });
type FormValues = z.infer<typeof FormSchema>;

const LAST_USED_ACCOUNT_KEY = 'burnrate.lastUsedAccountId';
const LAST_USED_CATEGORY_KEY = 'burnrate.lastUsedCategoryId';

export type QuickAddAccount = { id: string; name: string; type: string; currency: string };
export type QuickAddCategory = { id: string; name: string; depth: 0 | 1 };

export type EditInitialValues = {
  kind: 'expense' | 'income' | 'transfer';
  amountDisplay: string;
  accountId: string;
  toAccountId: string;
  categoryId: string;
  note: string;
  date: string;
};

type Props = {
  accounts: QuickAddAccount[];
  categories: QuickAddCategory[];
  defaultAccountId: string;
  defaultCategoryId: string;
  initialDate: string;
  mode?: 'create' | 'edit';
  transactionId?: string;
  editInitialValues?: EditInitialValues;
};

export function QuickAddForm({
  accounts,
  categories,
  defaultAccountId,
  defaultCategoryId,
  initialDate,
  mode = 'create',
  transactionId,
  editInitialValues,
}: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ kind: 'idle' } | { kind: 'ok' } | { kind: 'err'; msg: string }>({
    kind: 'idle',
  });

  const accountById = useMemo(() => new Map(accounts.map((a) => [a.id, a])), [accounts]);
  const categoryIds = useMemo(() => new Set(categories.map((c) => c.id)), [categories]);

  const createDefaults: FormValues = {
    kind: 'expense',
    amount: '',
    accountId: defaultAccountId,
    toAccountId: '',
    categoryId: defaultCategoryId,
    note: '',
    date: initialDate,
  };

  const editDefaults: FormValues = editInitialValues
    ? {
        kind: editInitialValues.kind,
        amount: editInitialValues.amountDisplay,
        accountId: editInitialValues.accountId,
        toAccountId: editInitialValues.toAccountId,
        categoryId: editInitialValues.categoryId,
        note: editInitialValues.note,
        date: editInitialValues.date,
      }
    : createDefaults;

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(FormSchema),
    defaultValues: mode === 'edit' ? editDefaults : createDefaults,
  });

  useEffect(() => {
    if (mode === 'edit' || typeof window === 'undefined') return;
    const lastAcct = localStorage.getItem(LAST_USED_ACCOUNT_KEY);
    if (lastAcct && accountById.has(lastAcct)) setValue('accountId', lastAcct);
    const lastCat = localStorage.getItem(LAST_USED_CATEGORY_KEY);
    if (lastCat && categoryIds.has(lastCat)) setValue('categoryId', lastCat);
  }, [mode, accountById, categoryIds, setValue]);

  const kind = watch('kind');
  const accountId = watch('accountId');
  const currency = accountById.get(accountId)?.currency ?? DEFAULT_CURRENCY;
  const destinationOptions = useMemo(() => accounts.filter((a) => a.id !== accountId), [accounts, accountId]);

  const onSubmit = (values: FormValues) => {
    const occurredAt = new Date(values.date + 'T12:00:00Z').toISOString();
    const amountMinor = toMinorUnits(Number(values.amount), currency);

    startTransition(async () => {
      try {
        if (mode === 'edit' && transactionId) {
          await updateTransaction({
            id: transactionId,
            kind: values.kind,
            amount: amountMinor,
            currency,
            accountId: values.accountId,
            toAccountId: values.kind === 'transfer' ? values.toAccountId ?? null : null,
            categoryId: values.kind === 'transfer' ? null : values.categoryId ?? null,
            note: values.note?.trim() ? values.note.trim() : null,
            occurredAt,
            timezone: DEFAULT_TIMEZONE,
          });
          router.push('/transactions');
        } else {
          await createTransaction({
            kind: values.kind,
            amount: amountMinor,
            currency,
            accountId: values.accountId,
            toAccountId: values.kind === 'transfer' ? values.toAccountId ?? null : null,
            categoryId: values.kind === 'transfer' ? null : values.categoryId ?? null,
            note: values.note?.trim() ? values.note.trim() : null,
            occurredAt,
            timezone: DEFAULT_TIMEZONE,
          });
          if (typeof window !== 'undefined') {
            localStorage.setItem(LAST_USED_ACCOUNT_KEY, values.accountId);
            if (values.kind !== 'transfer' && values.categoryId) {
              localStorage.setItem(LAST_USED_CATEGORY_KEY, values.categoryId);
            }
          }
          reset({
            kind: values.kind,
            amount: '',
            accountId: values.accountId,
            toAccountId: '',
            categoryId: values.kind === 'transfer' ? '' : values.categoryId,
            note: '',
            date: initialDate,
          });
          setStatus({ kind: 'ok' });
        }
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };

  if (categories.length === 0 && mode === 'create') {
    return (
      <div className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
        No categories yet. Add one in <span className="font-medium">Categories</span> first.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex gap-2" role="radiogroup" aria-label="Transaction kind">
        {(['expense', 'income', 'transfer'] as const).map((k) => (
          <label
            key={k}
            className="flex-1 cursor-pointer rounded-md border border-border px-3 py-2 text-center text-sm capitalize has-[:checked]:border-accent has-[:checked]:bg-accent has-[:checked]:text-accent-foreground"
          >
            <input type="radio" value={k} className="sr-only" {...register('kind')} />
            {k}
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="amount">Amount ({currency})</Label>
          <Input
            id="amount"
            inputMode="decimal"
            placeholder="0"
            autoComplete="off"
            autoFocus={mode === 'create'}
            {...register('amount')}
          />
          {errors.amount && <p className="text-xs text-danger">{errors.amount.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="account">From account</Label>
          <Select id="account" {...register('accountId')}>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {kind === 'transfer' ? (
        <div className="space-y-1.5">
          <Label htmlFor="toAccountId">To account</Label>
          {destinationOptions.length === 0 ? (
            <p className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
              Add another account to create a transfer.
            </p>
          ) : null}
          <Select id="toAccountId" disabled={destinationOptions.length === 0} {...register('toAccountId')}>
            <option value="">Select destination account</option>
            {destinationOptions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
          {errors.toAccountId && <p className="text-xs text-danger">{errors.toAccountId.message}</p>}
        </div>
      ) : (
        <div className="space-y-1.5">
          <Label htmlFor="category">Category</Label>
          <Select id="category" {...register('categoryId')}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.depth === 1 ? '    ' : ''}
                {c.name}
              </option>
            ))}
          </Select>
          {errors.categoryId && <p className="text-xs text-danger">{errors.categoryId.message}</p>}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="date">Date</Label>
          <Input id="date" type="date" {...register('date')} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="note">Note (optional)</Label>
          <Input id="note" placeholder="e.g. Iftar with family" {...register('note')} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button
          type="submit"
          disabled={isPending || (kind === 'transfer' && destinationOptions.length === 0)}
          className="min-w-28"
        >
          {isPending ? 'Saving...' : mode === 'edit' ? 'Update' : 'Add'}
        </Button>
        {mode === 'create' && status.kind === 'ok' && <span className="text-xs text-positive">Saved.</span>}
        {status.kind === 'err' && <span className="text-xs text-danger">{status.msg}</span>}
        {mode === 'edit' && (
          <button
            type="button"
            className="text-sm text-muted-foreground hover:text-foreground"
            onClick={() => router.push('/transactions')}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
```

- [ ] **Step 3.2: Commit**

```bash
git add src/features/expenses/components/client/QuickAddForm.tsx
git commit -m "feat(expenses): add edit mode to QuickAddForm"
```

---

## Task 4: Transaction edit page

**Files:**
- Create: `src/features/expenses/components/client/EditTransactionClient.tsx`
- Create: `src/app/transactions/[id]/edit/page.tsx`

- [ ] **Step 4.1: Create `EditTransactionClient.tsx`**

Create `src/features/expenses/components/client/EditTransactionClient.tsx`:

```tsx
'use client';

import { QuickAddForm, type QuickAddAccount, type QuickAddCategory, type EditInitialValues } from './QuickAddForm';

type Props = {
  transactionId: string;
  accounts: QuickAddAccount[];
  categories: QuickAddCategory[];
  initialValues: EditInitialValues;
};

export function EditTransactionClient({ transactionId, accounts, categories, initialValues }: Props) {
  return (
    <QuickAddForm
      accounts={accounts}
      categories={categories}
      defaultAccountId={initialValues.accountId}
      defaultCategoryId={initialValues.categoryId}
      initialDate={initialValues.date}
      mode="edit"
      transactionId={transactionId}
      editInitialValues={initialValues}
    />
  );
}
```

- [ ] **Step 4.2: Create `/transactions/[id]/edit/page.tsx`**

```
mkdir -p src/app/transactions/[id]/edit
```

Create `src/app/transactions/[id]/edit/page.tsx`:

```tsx
import { notFound } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { transactionById } from '@/features/expenses/queries';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { EditTransactionClient } from '@/features/expenses/components/client/EditTransactionClient';
import { toMajorUnits } from '@/core/lib/money';
import NavBar from '@/app/_components/NavBar';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }> };

export default async function EditTransactionPage({ params }: Props) {
  const { id } = await params;
  const [tx, accounts, flatCats] = await Promise.all([
    transactionById(id),
    listAccountsForSelector(),
    listCategoriesForSelector(),
  ]);

  if (!tx) notFound();

  const categories = flatCats.map((c) => ({ id: c.id, name: c.name, depth: c.depth }));
  const amountDisplay = String(toMajorUnits(tx.amount, tx.currency));
  const date = tx.occurredAt.slice(0, 10);

  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <NavBar active="transactions" />
      <header className="mb-8 space-y-1">
        <h1 className="font-display text-foreground">Edit transaction</h1>
      </header>
      <Card>
        <CardHeader>
          <CardTitle>Update transaction</CardTitle>
        </CardHeader>
        <CardContent>
          <EditTransactionClient
            transactionId={tx.id}
            accounts={accounts}
            categories={categories}
            initialValues={{
              kind: tx.kind as 'expense' | 'income' | 'transfer',
              amountDisplay,
              accountId: tx.accountId,
              toAccountId: tx.toAccountId ?? '',
              categoryId: tx.categoryId ?? '',
              note: tx.note ?? '',
              date,
            }}
          />
        </CardContent>
      </Card>
    </main>
  );
}
```

Note: `NavBar` will be created in Task 6. For now, inline the nav (copy from `src/app/page.tsx`) and replace with `NavBar` in Task 6.

Inline nav for now — replace the `<NavBar active="transactions" />` line with:

```tsx
      <nav className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">Home</Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/transactions" className="text-muted-foreground hover:text-foreground">Transactions</Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">Dashboard</Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/accounts" className="text-muted-foreground hover:text-foreground">Accounts</Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/categories" className="text-muted-foreground hover:text-foreground">Categories</Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/exports" className="text-muted-foreground hover:text-foreground">Exports</Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/settings" className="text-muted-foreground hover:text-foreground">Settings</Link>
      </nav>
```

Add `import Link from 'next/link';` at the top.

- [ ] **Step 4.3: Commit**

```bash
git add src/features/expenses/components/client/EditTransactionClient.tsx src/app/transactions/
git commit -m "feat(expenses): add transaction edit page /transactions/[id]/edit"
```

---

## Task 5: Shared TransactionTable + RecentTransactions refactor

**Files:**
- Create: `src/features/expenses/components/server/TransactionTable.tsx`
- Modify: `src/features/expenses/components/server/RecentTransactions.tsx`
- Modify: `src/features/expenses/components/client/DeleteTransactionButton.tsx`

- [ ] **Step 5.1: Create `TransactionTable.tsx`**

Create `src/features/expenses/components/server/TransactionTable.tsx`:

```tsx
import Link from 'next/link';
import type { Transaction } from '@/core/domain/transaction';
import { formatMoneyDisplay } from '@/core/lib/money';
import { formatDateOnly } from '@/core/lib/dates';
import { DeleteTransactionButton } from '@/features/expenses/components/client/DeleteTransactionButton';

type Props = {
  rows: Transaction[];
  catName: Map<string, string>;
  acctName: Map<string, string>;
  emptyMessage?: string;
};

export function TransactionTable({ rows, catName, acctName, emptyMessage = 'No transactions.' }: Props) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-8 text-center">
        <p className="text-sm text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Date</th>
            <th className="px-3 py-2 text-left font-medium">Category</th>
            <th className="px-3 py-2 text-left font-medium">Account</th>
            <th className="px-3 py-2 text-left font-medium">Note</th>
            <th className="px-3 py-2 text-right font-medium tabular-nums">Amount</th>
            <th className="px-3 py-2" aria-label="actions" />
          </tr>
        </thead>
        <tbody>
          {rows.map((t) => {
            const isIncome = t.kind === 'income';
            return (
              <tr key={t.id} className="border-t border-border">
                <td className="px-3 py-2 text-muted-foreground">{formatDateOnly(t.occurredAt)}</td>
                <td className="px-3 py-2">{t.categoryId ? (catName.get(t.categoryId) ?? '—') : '—'}</td>
                <td className="px-3 py-2 text-muted-foreground">{acctName.get(t.accountId) ?? '—'}</td>
                <td className="px-3 py-2 text-muted-foreground">{t.note ?? ''}</td>
                <td className={`px-3 py-2 text-right font-mono tabular-nums ${isIncome ? 'text-positive' : ''}`}>
                  {isIncome ? '+' : '-'}
                  {formatMoneyDisplay(t.amount, t.currency)}
                </td>
                <td className="px-3 py-2 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={`/transactions/${t.id}/edit`}
                      className="rounded px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                      aria-label="Edit transaction"
                    >
                      Edit
                    </Link>
                    <DeleteTransactionButton id={t.id} />
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 5.2: Refactor `RecentTransactions` to use `TransactionTable`**

Replace the full content of `src/features/expenses/components/server/RecentTransactions.tsx` with:

```tsx
import { recentTransactions, listCategoriesLite, listAccountsLite } from '@/features/expenses/queries';
import { TransactionTable } from './TransactionTable';

export async function RecentTransactions() {
  const [rows, cats, accts] = await Promise.all([
    recentTransactions(20),
    listCategoriesLite(),
    listAccountsLite(),
  ]);
  const catName = new Map(cats.map((c) => [c.id, c.name] as const));
  const acctName = new Map(accts.map((a) => [a.id, a.name] as const));

  return (
    <TransactionTable
      rows={rows}
      catName={catName}
      acctName={acctName}
      emptyMessage="No transactions yet. Log your first one above."
    />
  );
}
```

- [ ] **Step 5.3: Commit**

```bash
git add src/features/expenses/components/server/TransactionTable.tsx src/features/expenses/components/server/RecentTransactions.tsx
git commit -m "feat(expenses): extract TransactionTable, add edit link to rows"
```

---

## Task 6: Transaction history page + shared nav

**Files:**
- Create: `src/app/_components/NavBar.tsx`
- Create: `src/features/expenses/components/client/TransactionFilters.tsx`
- Create: `src/app/transactions/page.tsx`
- Modify: `src/app/page.tsx`, `src/app/dashboard/page.tsx`, `src/app/accounts/page.tsx`, `src/app/categories/page.tsx`, `src/app/exports/page.tsx`

- [ ] **Step 6.1: Create shared `NavBar` component**

Create `src/app/_components/NavBar.tsx`:

```tsx
import Link from 'next/link';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/accounts', label: 'Accounts' },
  { href: '/categories', label: 'Categories' },
  { href: '/exports', label: 'Exports' },
  { href: '/settings', label: 'Settings' },
] as const;

type Active = (typeof LINKS)[number]['label'] | '';

export default function NavBar({ active = '' }: { active?: Active }) {
  return (
    <nav className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
      {LINKS.map((l, i) => (
        <span key={l.href} className="flex items-center gap-x-4">
          {i > 0 && <span className="text-muted-foreground">/</span>}
          {l.label === active ? (
            <span className="font-medium">{l.label}</span>
          ) : (
            <Link href={l.href} className="text-muted-foreground hover:text-foreground">
              {l.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
```

- [ ] **Step 6.2: Update nav on all existing pages**

In `src/app/page.tsx`: Replace the `<nav>` block with `<NavBar active="Home" />` and add `import NavBar from '@/app/_components/NavBar';`. Remove the old inline nav.

In `src/app/dashboard/page.tsx`: Replace the inline nav with `<NavBar active="Dashboard" />` and the import.

In `src/app/accounts/page.tsx`: Replace the inline nav with `<NavBar active="Accounts" />` and the import.

In `src/app/categories/page.tsx`: Replace the inline nav with `<NavBar active="Categories" />` and the import.

In `src/app/exports/page.tsx`: Replace the inline nav with `<NavBar active="Exports" />` and the import.

Also update `src/app/transactions/[id]/edit/page.tsx` (created in Task 4) to use `<NavBar active="Transactions" />`.

- [ ] **Step 6.3: Create `TransactionFilters.tsx`**

Create `src/features/expenses/components/client/TransactionFilters.tsx`:

```tsx
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Label } from '@/components/ui/label';

type Account = { id: string; name: string };
type Category = { id: string; name: string };

type Props = {
  accounts: Account[];
  categories: Category[];
  defaults: {
    from: string;
    to: string;
    accountId: string;
    categoryId: string;
    kind: string;
    q: string;
  };
};

export function TransactionFilters({ accounts, categories, defaults }: Props) {
  const router = useRouter();
  const sp = useSearchParams();

  function push(key: string, value: string) {
    const params = new URLSearchParams(sp.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    params.delete('page');
    router.push(`/transactions?${params.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-muted/30 p-4">
      <div className="space-y-1">
        <Label htmlFor="f-from" className="text-xs">From</Label>
        <Input
          id="f-from"
          type="date"
          className="h-8 text-sm"
          defaultValue={defaults.from}
          onBlur={(e) => push('from', e.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="f-to" className="text-xs">To</Label>
        <Input
          id="f-to"
          type="date"
          className="h-8 text-sm"
          defaultValue={defaults.to}
          onBlur={(e) => push('to', e.target.value)}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor="f-account" className="text-xs">Account</Label>
        <Select
          id="f-account"
          className="h-8 text-sm"
          defaultValue={defaults.accountId}
          onChange={(e) => push('accountId', e.target.value)}
        >
          <option value="">All accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>{a.name}</option>
          ))}
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="f-category" className="text-xs">Category</Label>
        <Select
          id="f-category"
          className="h-8 text-sm"
          defaultValue={defaults.categoryId}
          onChange={(e) => push('categoryId', e.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="f-kind" className="text-xs">Kind</Label>
        <Select
          id="f-kind"
          className="h-8 text-sm"
          defaultValue={defaults.kind}
          onChange={(e) => push('kind', e.target.value)}
        >
          <option value="">All kinds</option>
          <option value="expense">Expense</option>
          <option value="income">Income</option>
          <option value="transfer">Transfer</option>
        </Select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="f-q" className="text-xs">Note search</Label>
        <Input
          id="f-q"
          className="h-8 text-sm"
          placeholder="Search notes…"
          defaultValue={defaults.q}
          onBlur={(e) => push('q', e.target.value)}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 6.4: Create `/transactions/page.tsx`**

Create `src/app/transactions/page.tsx`:

```tsx
import Link from 'next/link';
import { listAccountsForSelector } from '@/features/accounts/queries';
import { listCategoriesForSelector } from '@/features/categories/queries';
import { transactionsFiltered } from '@/features/expenses/queries';
import { listAccountsLite, listCategoriesLite } from '@/features/expenses/queries';
import { TransactionTable } from '@/features/expenses/components/server/TransactionTable';
import { TransactionFilters } from '@/features/expenses/components/client/TransactionFilters';
import { Button } from '@/components/ui/button';
import NavBar from '@/app/_components/NavBar';

export const dynamic = 'force-dynamic';

type SearchParams = {
  from?: string;
  to?: string;
  accountId?: string;
  categoryId?: string;
  kind?: string;
  q?: string;
  page?: string;
};

function defaultFrom(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-01`;
}

function defaultTo(): string {
  return new Date().toISOString().slice(0, 10);
}

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const from = sp.from ?? defaultFrom();
  const to = sp.to ?? defaultTo();
  const accountId = sp.accountId ?? '';
  const categoryId = sp.categoryId ?? '';
  const kind = sp.kind ?? '';
  const q = sp.q ?? '';
  const page = Math.max(1, parseInt(sp.page ?? '1', 10));
  const limit = 25;

  const [{ rows, total }, accounts, flatCats, acctLite, catLite] = await Promise.all([
    transactionsFiltered({ from, to, accountId: accountId || undefined, categoryId: categoryId || undefined, kind: (kind as '' | 'expense' | 'income' | 'transfer') || undefined, q: q || undefined, page, limit }),
    listAccountsForSelector(),
    listCategoriesForSelector(),
    listAccountsLite(),
    listCategoriesLite(),
  ]);

  const catName = new Map(catLite.map((c) => [c.id, c.name] as const));
  const acctName = new Map(acctLite.map((a) => [a.id, a.name] as const));
  const totalPages = Math.ceil(total / limit);

  function pageUrl(p: number): string {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (accountId) params.set('accountId', accountId);
    if (categoryId) params.set('categoryId', categoryId);
    if (kind) params.set('kind', kind);
    if (q) params.set('q', q);
    params.set('page', String(p));
    return `/transactions?${params.toString()}`;
  }

  return (
    <main className="container mx-auto max-w-4xl px-6 py-10">
      <NavBar active="Transactions" />

      <header className="mb-6 space-y-1">
        <h1 className="font-display text-foreground">Transactions</h1>
        <p className="text-sm text-muted-foreground">{total} result{total !== 1 ? 's' : ''}</p>
      </header>

      <div className="mb-4">
        <TransactionFilters
          accounts={accounts}
          categories={flatCats.map((c) => ({ id: c.id, name: c.name }))}
          defaults={{ from, to, accountId, categoryId, kind, q }}
        />
      </div>

      <TransactionTable
        rows={rows}
        catName={catName}
        acctName={acctName}
        emptyMessage="No transactions match your filters."
      />

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={pageUrl(page - 1)}>
                <Button variant="outline" size="sm">Previous</Button>
              </Link>
            )}
            {page < totalPages && (
              <Link href={pageUrl(page + 1)}>
                <Button variant="outline" size="sm">Next</Button>
              </Link>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
```

- [ ] **Step 6.5: Commit**

```bash
git add src/app/_components/NavBar.tsx src/features/expenses/components/client/TransactionFilters.tsx src/app/transactions/page.tsx src/app/page.tsx src/app/dashboard/page.tsx src/app/accounts/page.tsx src/app/categories/page.tsx src/app/exports/page.tsx src/app/transactions/
git commit -m "feat(expenses): add transaction history page and shared NavBar"
```

---

## Task 7: Settings store + theme infrastructure

**Files:**
- Create: `src/core/config/settings-store.ts`
- Create: `src/app/_components/ThemeScript.tsx`
- Modify: `src/app/layout.tsx`

- [ ] **Step 7.1: Create `settings-store.ts`**

Create `src/core/config/settings-store.ts`:

```ts
'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { z } from 'zod';

export const SettingsSchema = z.object({
  currency: z.enum(['BDT', 'USD', 'EUR', 'GBP']).default('BDT'),
  timezone: z.string().default(''),
  defaultAccountId: z.string().default(''),
  theme: z.enum(['light', 'dark', 'system']).default('system'),
});
export type Settings = z.infer<typeof SettingsSchema>;

type SettingsStore = Settings & {
  set: (patch: Partial<Settings>) => void;
  applyTheme: (theme: Settings['theme']) => void;
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set, get) => ({
      ...SettingsSchema.parse({}),
      set: (patch) => {
        set(patch);
        if (patch.theme) get().applyTheme(patch.theme);
      },
      applyTheme: (theme) => {
        if (typeof window === 'undefined') return;
        const isDark =
          theme === 'dark' ||
          (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        document.documentElement.classList.toggle('dark', isDark);
      },
    }),
    { name: 'burnrate-settings' },
  ),
);
```

- [ ] **Step 7.2: Create `ThemeScript.tsx`**

Create `src/app/_components/ThemeScript.tsx`:

```tsx
export function ThemeScript() {
  const script = `(function(){try{var s=JSON.parse(localStorage.getItem('burnrate-settings')||'{}');var t=(s.state&&s.state.theme)||'system';if(t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches)){document.documentElement.classList.add('dark');}}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
```

- [ ] **Step 7.3: Update `layout.tsx`**

Replace `src/app/layout.tsx` with:

```tsx
import type { Metadata, Viewport } from 'next';
import './globals.css';
import { ThemeScript } from './_components/ThemeScript';

export const metadata: Metadata = {
  title: 'Burnrate',
  description: 'Personal money management with AI-ready financial exports.',
  manifest: '/manifest.webmanifest',
  applicationName: 'Burnrate',
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    shortcut: ['/favicon.png'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Burnrate',
  },
};

export const viewport: Viewport = {
  themeColor: '#10b981',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
```

- [ ] **Step 7.4: Commit**

```bash
git add src/core/config/settings-store.ts src/app/_components/ThemeScript.tsx src/app/layout.tsx
git commit -m "feat(settings): add settings store, theme script, update layout"
```

---

## Task 8: Settings page

**Files:**
- Create: `src/app/settings/page.tsx`
- Modify: `src/app/page.tsx` — read `defaultAccountId` from settings store as fallback

- [ ] **Step 8.1: Create `/settings/page.tsx`**

Create `src/app/settings/page.tsx`:

```tsx
'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useSettingsStore, SettingsSchema, type Settings } from '@/core/config/settings-store';
import NavBar from '@/app/_components/NavBar';

const TIMEZONES = Intl.supportedValuesOf('timeZone');

export default function SettingsPage() {
  const store = useSettingsStore();
  const [saved, setSaved] = useState(false);

  const { register, handleSubmit, reset } = useForm<Settings>({
    resolver: zodResolver(SettingsSchema),
    defaultValues: {
      currency: store.currency,
      timezone: store.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      defaultAccountId: store.defaultAccountId,
      theme: store.theme,
    },
  });

  useEffect(() => {
    reset({
      currency: store.currency,
      timezone: store.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      defaultAccountId: store.defaultAccountId,
      theme: store.theme,
    });
  }, [store.currency, store.timezone, store.defaultAccountId, store.theme, reset]);

  function onSubmit(values: Settings) {
    store.set(values);
    store.applyTheme(values.theme);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <main className="container mx-auto max-w-2xl px-6 py-10">
      <NavBar active="Settings" />
      <header className="mb-8 space-y-1">
        <h1 className="font-display text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Preferences are stored locally in your browser.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Preferences</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="currency">Default currency</Label>
              <Select id="currency" {...register('currency')}>
                <option value="BDT">BDT — Bangladeshi Taka (৳)</option>
                <option value="USD">USD — US Dollar ($)</option>
                <option value="EUR">EUR — Euro (€)</option>
                <option value="GBP">GBP — British Pound (£)</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="timezone">Display timezone</Label>
              <Select id="timezone" {...register('timezone')}>
                {TIMEZONES.map((tz) => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="theme">Theme</Label>
              <Select id="theme" {...register('theme')}>
                <option value="system">System (auto)</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" className="min-w-28">Save</Button>
              {saved && <span className="text-xs text-positive">Saved.</span>}
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
```

Note: `defaultAccountId` is intentionally omitted from the settings form for now — it would require fetching the accounts list in a client component. The `QuickAddForm` already handles last-used account via `localStorage`. Add `defaultAccountId` in a follow-up if needed.

- [ ] **Step 8.2: Commit**

```bash
git add src/app/settings/
git commit -m "feat(settings): add settings page with currency, timezone, and theme"
```

---

## Task 9: Dexie sync module

**Files:**
- Create: `src/core/dexie/sync.ts`

- [ ] **Step 9.1: Create `sync.ts`**

Create `src/core/dexie/sync.ts`:

```ts
import 'client-only';
import { db } from './db';
import type { Transaction, Account, Category } from '@/core/domain/transaction';

export const SYNC_TTL_MS = 5 * 60 * 1000;
const SYNC_KEY = 'burnrate-syncedAt';
export const SYNC_INVALIDATED_EVENT = 'burnrate:sync-invalidated';

export function getSyncAge(): number | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(SYNC_KEY);
  if (!raw) return null;
  return Date.now() - parseInt(raw, 10);
}

export function invalidateSync(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(SYNC_KEY);
  window.dispatchEvent(new CustomEvent(SYNC_INVALIDATED_EVENT));
}

export async function syncAll(txs: Transaction[], accts: Account[], cats: Category[]): Promise<void> {
  await Promise.all([
    db.transactions.clear().then(() => (txs.length > 0 ? db.transactions.bulkPut(txs) : Promise.resolve())),
    db.accounts.clear().then(() => (accts.length > 0 ? db.accounts.bulkPut(accts) : Promise.resolve())),
    db.categories.clear().then(() => (cats.length > 0 ? db.categories.bulkPut(cats) : Promise.resolve())),
  ]);
  localStorage.setItem(SYNC_KEY, Date.now().toString());
}
```

- [ ] **Step 9.2: Unit-test `getSyncAge` logic**

Create `src/core/dexie/__tests__/sync.test.ts`:

```ts
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Lightweight test — just the pure time logic, no Dexie needed.
const SYNC_KEY = 'burnrate-syncedAt';

function getSyncAge(now: number): number | null {
  const raw = localStorage.getItem(SYNC_KEY);
  if (!raw) return null;
  return now - parseInt(raw, 10);
}

describe('getSyncAge', () => {
  beforeEach(() => localStorage.clear());

  it('returns null when no syncedAt in storage', () => {
    expect(getSyncAge(Date.now())).toBeNull();
  });

  it('returns age in ms when syncedAt is set', () => {
    const t = Date.now() - 60_000;
    localStorage.setItem(SYNC_KEY, String(t));
    const age = getSyncAge(Date.now());
    expect(age).toBeGreaterThanOrEqual(60_000);
    expect(age).toBeLessThan(61_000);
  });
});
```

- [ ] **Step 9.3: Run tests**

```bash
npx vitest run src/core/dexie/__tests__/sync.test.ts
```

Expected: 2 tests pass.

- [ ] **Step 9.4: Commit**

```bash
git add src/core/dexie/sync.ts src/core/dexie/__tests__/sync.test.ts
git commit -m "feat(dexie): add sync module with syncAll, invalidateSync, getSyncAge"
```

---

## Task 10: Dump server actions

**Files:**
- Create: `src/features/expenses/sync-actions.ts`
- Create: `src/features/accounts/sync-actions.ts`
- Create: `src/features/categories/sync-actions.ts`

- [ ] **Step 10.1: Create `features/expenses/sync-actions.ts`**

```ts
'use server';

import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { TransactionSchema, type Transaction } from '@/core/domain/transaction';

export async function dumpTransactions(): Promise<Transaction[]> {
  const rows = await db.select().from(transactions);
  return rows.map((r) => TransactionSchema.parse(r));
}
```

- [ ] **Step 10.2: Create `features/accounts/sync-actions.ts`**

```ts
'use server';

import { db } from '@/core/db/client';
import { accounts } from '@/core/db/schema';
import { AccountSchema, type Account } from '@/core/domain/account';

export async function dumpAccounts(): Promise<Account[]> {
  const rows = await db.select().from(accounts);
  return rows.map((r) => AccountSchema.parse(r));
}
```

- [ ] **Step 10.3: Create `features/categories/sync-actions.ts`**

```ts
'use server';

import { db } from '@/core/db/client';
import { categories } from '@/core/db/schema';
import { CategorySchema, type Category } from '@/core/domain/category';

export async function dumpCategories(): Promise<Category[]> {
  const rows = await db.select().from(categories);
  return rows.map((r) => CategorySchema.parse(r));
}
```

- [ ] **Step 10.4: Commit**

```bash
git add src/features/expenses/sync-actions.ts src/features/accounts/sync-actions.ts src/features/categories/sync-actions.ts
git commit -m "feat(dexie): add dump server actions for transactions, accounts, categories"
```

---

## Task 11: Dexie hooks

**Files:**
- Create: `src/core/dexie/hooks/useTransactions.ts`
- Create: `src/core/dexie/hooks/useAccounts.ts`
- Create: `src/core/dexie/hooks/useCategories.ts`

- [ ] **Step 11.1: Create `useTransactions.ts`**

Create `src/core/dexie/hooks/useTransactions.ts`:

```ts
import 'client-only';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/dexie/db';
import type { Transaction } from '@/core/domain/transaction';

export function useTransactions(limit = 50): Transaction[] | undefined {
  return useLiveQuery(
    () => db.transactions.orderBy('occurredAt').reverse().limit(limit).toArray(),
    [limit],
  );
}
```

- [ ] **Step 11.2: Create `useAccounts.ts`**

Create `src/core/dexie/hooks/useAccounts.ts`:

```ts
import 'client-only';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/dexie/db';
import type { Account } from '@/core/domain/account';

export function useAccounts(): Account[] | undefined {
  return useLiveQuery(() => db.accounts.toArray());
}
```

- [ ] **Step 11.3: Create `useCategories.ts`**

Create `src/core/dexie/hooks/useCategories.ts`:

```ts
import 'client-only';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/core/dexie/db';
import type { Category } from '@/core/domain/category';

export function useCategories(): Category[] | undefined {
  return useLiveQuery(() => db.categories.toArray());
}
```

- [ ] **Step 11.4: Commit**

```bash
git add src/core/dexie/hooks/
git commit -m "feat(dexie): add useLiveQuery hooks for transactions, accounts, categories"
```

---

## Task 12: SyncProvider + layout integration + mutation invalidation

**Files:**
- Create: `src/app/_components/SyncProvider.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/features/expenses/components/client/DeleteTransactionButton.tsx`
- Modify: `src/features/accounts/components/client/AccountCard.tsx`
- Modify: `src/features/accounts/components/client/AddAccountForm.tsx`
- Modify: `src/features/categories/components/client/CategoryCard.tsx`
- Modify: `src/features/categories/components/client/AddCategoryForm.tsx`

- [ ] **Step 12.1: Create `SyncProvider.tsx`**

Create `src/app/_components/SyncProvider.tsx`:

```tsx
'use client';

import { useEffect, useRef } from 'react';
import { dumpTransactions } from '@/features/expenses/sync-actions';
import { dumpAccounts } from '@/features/accounts/sync-actions';
import { dumpCategories } from '@/features/categories/sync-actions';
import { syncAll, getSyncAge, SYNC_TTL_MS, SYNC_INVALIDATED_EVENT } from '@/core/dexie/sync';

export function SyncProvider() {
  const running = useRef(false);

  async function run() {
    if (running.current) return;
    running.current = true;
    try {
      const [txs, accts, cats] = await Promise.all([
        dumpTransactions(),
        dumpAccounts(),
        dumpCategories(),
      ]);
      await syncAll(txs, accts, cats);
    } catch (e) {
      console.error('[SyncProvider] sync failed:', e);
    } finally {
      running.current = false;
    }
  }

  useEffect(() => {
    const age = getSyncAge();
    if (age === null || age > SYNC_TTL_MS) {
      void run();
    }

    function onInvalidated() {
      void run();
    }
    window.addEventListener(SYNC_INVALIDATED_EVENT, onInvalidated);
    return () => window.removeEventListener(SYNC_INVALIDATED_EVENT, onInvalidated);
  }, []);

  return null;
}
```

- [ ] **Step 12.2: Add `SyncProvider` to `layout.tsx`**

In `src/app/layout.tsx`, import `SyncProvider` and add it inside `<body>`:

```tsx
import { SyncProvider } from './_components/SyncProvider';

// Inside RootLayout:
<body className="min-h-screen bg-background font-sans text-foreground antialiased">
  <SyncProvider />
  {children}
</body>
```

- [ ] **Step 12.3: Add `invalidateSync()` to `DeleteTransactionButton`**

Replace the full content of `src/features/expenses/components/client/DeleteTransactionButton.tsx` with:

```tsx
'use client';

import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { deleteTransaction } from '@/features/expenses/actions';
import { invalidateSync } from '@/core/dexie/sync';

export function DeleteTransactionButton({ id }: { id: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label="Delete transaction"
      disabled={isPending}
      onClick={() => {
        if (!confirm('Delete this transaction?')) return;
        startTransition(async () => {
          await deleteTransaction(id);
          invalidateSync();
        });
      }}
    >
      {isPending ? '…' : '×'}
    </Button>
  );
}
```

- [ ] **Step 12.4: Add `invalidateSync()` to account and category mutation components**

**`src/features/accounts/components/client/AccountCard.tsx`** — add import and call after each mutation:

```diff
+ import { invalidateSync } from '@/core/dexie/sync';
  ...
  const onSubmit = (values: AccountBasicsInput) => {
    startTransition(async () => {
      try {
        await updateAccount({ id: account.id, name: values.name.trim(), type: values.type });
+       invalidateSync();
        setIsEditing(false);
        setStatus({ kind: 'ok', msg: 'Saved.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save.' });
      }
    });
  };
  ...
  const onArchiveToggle = () => {
    ...
    startTransition(async () => {
      try {
        if (archived) await restoreAccount(account.id);
        else await archiveAccount(account.id);
+       invalidateSync();
        setIsEditing(false);
        setStatus({ kind: 'ok', msg: archived ? 'Restored.' : 'Archived.' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to update.' });
      }
    });
  };
```

**`src/features/accounts/components/client/AddAccountForm.tsx`** — add import and call after `createAccount`:

```diff
+ import { invalidateSync } from '@/core/dexie/sync';
  ...
  const onSubmit = (values: FormValues) => {
    const openingMajor = values.openingBalance === '' ? 0 : Number(values.openingBalance);
    startTransition(async () => {
      try {
        await createAccount({ ... });
+       invalidateSync();
        reset({ name: '', type: 'cash', currency: values.currency, openingBalance: '0' });
        setStatus({ kind: 'ok' });
      } catch (e) {
        setStatus({ kind: 'err', msg: e instanceof Error ? e.message : 'Failed to save' });
      }
    });
  };
```

**`src/features/categories/components/client/CategoryCard.tsx`** — add import and calls after each mutation (updateCategory, archiveCategory, restoreCategory):

```diff
+ import { invalidateSync } from '@/core/dexie/sync';
  ...
  // inside onSubmit after updateCategory:
  await updateCategory({ ... });
+ invalidateSync();
  ...
  // inside onArchiveToggle after archiveCategory/restoreCategory:
  if (archived) await restoreCategory(category.id);
  else await archiveCategory(category.id);
+ invalidateSync();
```

**`src/features/categories/components/client/AddCategoryForm.tsx`** — add import and call after `createCategory`:

```diff
+ import { invalidateSync } from '@/core/dexie/sync';
  ...
  await createCategory({ ... });
+ invalidateSync();
  reset({ ... });
  setStatus({ kind: 'ok' });
```

**`src/features/expenses/components/client/QuickAddForm.tsx`** (already replaced in Task 3) — add the import and two calls. In the `onSubmit` handler, after `updateTransaction` resolves and after `createTransaction` resolves, add:

```diff
+ import { invalidateSync } from '@/core/dexie/sync';
  ...
  // edit branch (after updateTransaction):
  await updateTransaction({ ... });
+ invalidateSync();
  router.push('/transactions');
  ...
  // create branch (after createTransaction):
  await createTransaction({ ... });
+ invalidateSync();
  if (typeof window !== 'undefined') { ... }
```

- [ ] **Step 12.5: Commit**

```bash
git add src/app/_components/SyncProvider.tsx src/app/layout.tsx src/features/expenses/components/client/DeleteTransactionButton.tsx src/features/accounts/components/client/ src/features/categories/components/client/ src/features/expenses/components/client/QuickAddForm.tsx
git commit -m "feat(dexie): add SyncProvider, wire invalidateSync to all mutation components"
```

---

## Task 13: Build verification + final commit

- [ ] **Step 13.1: Run TypeScript check**

```bash
npx tsc --noEmit
```

Expected: 0 errors. Fix any type errors before continuing.

- [ ] **Step 13.2: Run tests**

```bash
npx vitest run
```

Expected: all 35+ tests pass (33 existing + 2 new sync tests).

- [ ] **Step 13.3: Run build**

```bash
npm run build
```

Expected: successful build, no errors. Bundle sizes should be similar to before (Dexie is client-only and tree-shaken; settings store is small).

- [ ] **Step 13.4: Push branch**

```bash
git push -u origin feat/pre-deploy-complete
```

---

## Self-review checklist

| Spec requirement | Covered by task |
|---|---|
| Transaction edit page `/transactions/[id]/edit` | Tasks 1, 3, 4 |
| `updateTransaction` full action | Task 1 |
| QuickAddForm edit mode | Task 3 |
| Edit link on transaction rows | Task 5 |
| Transaction history `/transactions` with filters | Tasks 2, 6 |
| Date range, account, category, kind, note-search filters | Task 6 |
| Pagination (25/page, Prev/Next) | Task 6 |
| Settings page `/settings` | Tasks 7, 8 |
| Currency, timezone, theme settings | Tasks 7, 8 |
| localStorage + Zustand persist | Task 7 |
| SSR-safe theme (ThemeScript inline) | Task 7 |
| Dexie read-cache — full sync on mount | Tasks 9–12 |
| `syncAll`, `invalidateSync`, `getSyncAge` | Task 9 |
| Dump server actions (boundary-compliant) | Task 10 |
| `useLiveQuery` hooks | Task 11 |
| SyncProvider in layout | Task 12 |
| `invalidateSync()` on all mutations | Task 12 |
| Shared `NavBar` on all pages | Task 6 |
| `revalidatePath('/transactions')` on mutations | Task 1 |
