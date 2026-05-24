# Wipe-by-Range + Onboarding Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development or executing-plans. Steps are bite-sized; each task ends with a commit.

**Goal:** Implement the two features in `docs/superpowers/specs/2026-05-24-data-wipe-and-onboarding-design.md`.

**Architecture:** Pure additive. No schema changes. New files in `src/features/account/` and `src/components/ui/`. Edits to Settings form, Home page, Account page, settings store.

**Tech Stack:** Next.js App Router · Drizzle ORM · Better Auth (already wired) · Zustand persist · Radix Dialog · Vitest.

---

## Task 1 — Add `hasSeenOnboarding` to settings store

**Files:** Modify `src/core/config/settings-store.ts`

- [ ] **1.1** Read the file to find the existing store shape.
- [ ] **1.2** Add the field. The store has a Zod schema; add `hasSeenOnboarding: z.boolean().default(false)` and a setter `setHasSeenOnboarding(value: boolean)`. Keep the existing `setSettings` partial setter.
- [ ] **1.3** Run `npm run typecheck`.
- [ ] **1.4** Commit:
  ```bash
  git add src/core/config/settings-store.ts
  git commit -m "feat(settings): add hasSeenOnboarding flag"
  ```

---

## Task 2 — Onboarding slide content

**Files:** Create `src/components/ui/onboarding-slides.tsx`

- [ ] **2.1** Create the file with the five-slide list from the spec, including the lucide icons.

```tsx
import { Plus, Wallet, TrendingUp, Sparkles, Shield } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type OnboardingSlide = {
  icon: LucideIcon;
  heading: string;
  body: string;
};

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    icon: Plus,
    heading: 'Log an expense in five seconds',
    body: 'Pick the kind (expense, income, transfer), enter the amount, save. Your spending stays current without spreadsheets.',
  },
  {
    icon: Wallet,
    heading: 'Tell Burnrate where money lives',
    body: 'Define your cash, bank, and card accounts. Sort spending into mandatory and discretionary categories so the dashboard knows what is essential.',
  },
  {
    icon: TrendingUp,
    heading: 'See your runway, not just your balance',
    body: 'Burnrate computes daily burn, monthly burn, runway months, and savings rate from your transactions — live, no manual maintenance.',
  },
  {
    icon: Sparkles,
    heading: 'Bring your own AI',
    body: 'Generate a Markdown or JSON snapshot of your spending. Paste it into Claude or ChatGPT for instant analysis. No in-app AI, ever.',
  },
  {
    icon: Shield,
    heading: 'Your data is yours',
    body: 'Export everything anytime. Wipe a date range or delete the whole account. We do not share your data and we do not analyze it on the server.',
  },
];
```

- [ ] **2.2** Typecheck.
- [ ] **2.3** Commit:
  ```bash
  git add src/components/ui/onboarding-slides.tsx
  git commit -m "feat(ui): onboarding slide content"
  ```

---

## Task 3 — Onboarding dialog component

**Files:** Create `src/components/ui/onboarding-dialog.tsx`

- [ ] **3.1** Create the dialog. Uses existing `Dialog`/`DialogContent`/`DialogHeader`/`DialogFooter`/`DialogTitle`/`DialogDescription` primitives. Props: `open: boolean`, `onOpenChange: (open: boolean) => void`. Internal state for `slideIndex`. On Finish/Skip/X, calls `onOpenChange(false)`.

```tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ONBOARDING_SLIDES } from './onboarding-slides';

export function OnboardingDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [index, setIndex] = useState(0);
  const total = ONBOARDING_SLIDES.length;
  const slide = ONBOARDING_SLIDES[index];
  const Icon = slide.icon;
  const isLast = index === total - 1;

  function close() {
    onOpenChange(false);
    setIndex(0);
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-lg">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
            <Icon className="h-6 w-6" aria-hidden />
          </div>
          <DialogHeader className="flex-1">
            <DialogTitle>{slide.heading}</DialogTitle>
            <DialogDescription>{slide.body}</DialogDescription>
          </DialogHeader>
        </div>

        <DialogFooter className="!justify-between sm:!justify-between">
          <Button type="button" variant="link" onClick={close} className="text-fg-muted">
            Skip
          </Button>
          <div className="flex items-center gap-3">
            <span className="text-xs text-fg-muted">
              {index + 1} / {total}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
            >
              Back
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => (isLast ? close() : setIndex((i) => i + 1))}
            >
              {isLast ? 'Finish' : 'Next'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
```

- [ ] **3.2** Typecheck.
- [ ] **3.3** Commit:
  ```bash
  git add src/components/ui/onboarding-dialog.tsx
  git commit -m "feat(ui): onboarding dialog with 5-slide navigation"
  ```

---

## Task 4 — OnboardingProvider client component

**Files:** Create `src/app/_components/OnboardingProvider.tsx`

- [ ] **4.1** Create the provider. Reads `hasSeenOnboarding` from settings store; opens dialog on mount if false (deferred with a small setTimeout to avoid flicker). On close, sets the flag.

```tsx
'use client';

import { useEffect, useState } from 'react';
import { OnboardingDialog } from '@/components/ui/onboarding-dialog';
import { useSettingsStore } from '@/core/config/settings-store';

export function OnboardingProvider() {
  const hasSeen = useSettingsStore((s) => s.hasSeenOnboarding);
  const setHasSeen = useSettingsStore((s) => s.setHasSeenOnboarding);
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!hasSeen) {
      const id = setTimeout(() => setOpen(true), 0);
      return () => clearTimeout(id);
    }
  }, [hydrated, hasSeen]);

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) setHasSeen(true);
  }

  return <OnboardingDialog open={open} onOpenChange={handleOpenChange} />;
}
```

- [ ] **4.2** Typecheck.
- [ ] **4.3** Commit:
  ```bash
  git add src/app/_components/OnboardingProvider.tsx
  git commit -m "feat(onboarding): provider that auto-opens dialog on first visit"
  ```

---

## Task 5 — Mount OnboardingProvider on Home

**Files:** Modify `src/app/page.tsx`

- [ ] **5.1** Add import: `import { OnboardingProvider } from '@/app/_components/OnboardingProvider';`
- [ ] **5.2** Render `<OnboardingProvider />` inside the `<main>` (anywhere — it has no visual presence until the dialog opens). Place it right after `<NavBar />` for clarity.
- [ ] **5.3** Typecheck + build.
- [ ] **5.4** Commit:
  ```bash
  git add src/app/page.tsx
  git commit -m "feat(home): mount OnboardingProvider"
  ```

---

## Task 6 — Wipe server actions

**Files:** Create `src/features/account/wipe-actions.ts`

- [ ] **6.1** Create the file with `countTransactionsInRange` and `wipeTransactionsInRange`. Use `core/lib/periods.ts` for preset → date range conversion if applicable; otherwise hand-roll. The discriminated-union Zod schema is in the spec.

```ts
'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, gte, lte, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '@/core/db/client';
import { balanceSnapshots, transactions } from '@/core/db/schema';
import { requireActionUser } from '@/core/auth/session';

const WipeRangeSchema = z.discriminatedUnion('preset', [
  z.object({ preset: z.literal('last-7-days') }),
  z.object({ preset: z.literal('last-30-days') }),
  z.object({ preset: z.literal('this-year') }),
  z.object({ preset: z.literal('all') }),
  z.object({
    preset: z.literal('custom'),
    from: z.string().min(1),
    to: z.string().min(1),
  }),
]);

export type WipeRange = z.infer<typeof WipeRangeSchema>;

function resolveRange(range: WipeRange): { fromIso: string; toIso: string } | null {
  if (range.preset === 'all') return null;
  const now = new Date();
  const toIso = now.toISOString();
  if (range.preset === 'last-7-days') {
    const d = new Date(now);
    d.setDate(d.getDate() - 7);
    return { fromIso: d.toISOString(), toIso };
  }
  if (range.preset === 'last-30-days') {
    const d = new Date(now);
    d.setDate(d.getDate() - 30);
    return { fromIso: d.toISOString(), toIso };
  }
  if (range.preset === 'this-year') {
    const d = new Date(now.getFullYear(), 0, 1);
    return { fromIso: d.toISOString(), toIso };
  }
  // custom
  return {
    fromIso: new Date(range.from + 'T00:00:00.000Z').toISOString(),
    toIso: new Date(range.to + 'T23:59:59.999Z').toISOString(),
  };
}

export async function countTransactionsInRange(input: WipeRange): Promise<number> {
  const user = await requireActionUser();
  const parsed = WipeRangeSchema.parse(input);
  const r = resolveRange(parsed);
  const where = r
    ? and(
        eq(transactions.userId, user.id),
        gte(transactions.occurredAt, r.fromIso),
        lte(transactions.occurredAt, r.toIso),
      )
    : eq(transactions.userId, user.id);
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(transactions).where(where);
  return Number(row?.count ?? 0);
}

export async function wipeTransactionsInRange(input: WipeRange): Promise<{ deleted: number }> {
  const user = await requireActionUser();
  const parsed = WipeRangeSchema.parse(input);
  const r = resolveRange(parsed);
  const where = r
    ? and(
        eq(transactions.userId, user.id),
        gte(transactions.occurredAt, r.fromIso),
        lte(transactions.occurredAt, r.toIso),
      )
    : eq(transactions.userId, user.id);

  const deletedRows = await db.delete(transactions).where(where).returning({ id: transactions.id });
  // Invalidate balance snapshots — caches only.
  await db.delete(balanceSnapshots).where(eq(balanceSnapshots.userId, user.id));

  revalidatePath('/');
  revalidatePath('/transactions');
  revalidatePath('/dashboard');
  revalidatePath('/account');

  return { deleted: deletedRows.length };
}
```

- [ ] **6.2** Typecheck.
- [ ] **6.3** Commit:
  ```bash
  git add src/features/account/wipe-actions.ts
  git commit -m "feat(account): wipe transactions by date range server action"
  ```

---

## Task 7 — DangerZone client component

**Files:** Create `src/features/account/components/DangerZone.tsx`

- [ ] **7.1** Create the component. Manages range chip state, custom date inputs, live count (calls `countTransactionsInRange` via server action), and the confirmation dialog.

```tsx
'use client';

import { useEffect, useState, useTransition } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/core/lib/cn';
import { countTransactionsInRange, wipeTransactionsInRange, type WipeRange } from '@/features/account/wipe-actions';

const PRESETS = [
  { id: 'last-7-days', label: 'Last 7 days' },
  { id: 'last-30-days', label: 'Last 30 days' },
  { id: 'this-year', label: 'This year' },
  { id: 'all', label: 'All transactions' },
  { id: 'custom', label: 'Custom' },
] as const;

type PresetId = (typeof PRESETS)[number]['id'];

export function DangerZone() {
  const [preset, setPreset] = useState<PresetId | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [count, setCount] = useState<number | null>(null);
  const [countErr, setCountErr] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [pending, startTransition] = useTransition();

  const range: WipeRange | null =
    preset === null
      ? null
      : preset === 'custom'
        ? from && to && from <= to
          ? { preset: 'custom', from, to }
          : null
        : { preset };

  useEffect(() => {
    setCount(null);
    setCountErr(null);
    if (!range) return;
    let cancelled = false;
    countTransactionsInRange(range)
      .then((n) => {
        if (!cancelled) setCount(n);
      })
      .catch((err) => {
        if (!cancelled) setCountErr(err instanceof Error ? err.message : 'Failed to count');
      });
    return () => {
      cancelled = true;
    };
  }, [range?.preset, preset === 'custom' ? from : '', preset === 'custom' ? to : '']);

  function onConfirm() {
    if (!range) return;
    startTransition(async () => {
      await wipeTransactionsInRange(range);
      setDialogOpen(false);
      setConfirmText('');
      setPreset(null);
      setFrom('');
      setTo('');
      setCount(null);
    });
  }

  const rangeLabelForDialog = (() => {
    if (!range) return '';
    if (range.preset === 'custom') return `From ${range.from} to ${range.to}`;
    return PRESETS.find((p) => p.id === range.preset)?.label ?? '';
  })();

  return (
    <>
      <Card id="danger-zone" className="border border-danger/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-danger">
            <AlertTriangle className="h-4 w-4" />
            Danger zone
          </CardTitle>
          <p className="text-xs text-fg-muted">These actions cannot be undone.</p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <p className="mb-2 text-sm font-medium text-foreground">Wipe transactions</p>
            <p className="mb-3 text-xs text-fg-muted">
              Permanently delete your transactions in a chosen range. Accounts, categories, and recurring rules stay.
            </p>

            <div className="flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPreset(p.id)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    preset === p.id
                      ? 'bg-foreground text-background'
                      : 'bg-bg-elev-2 text-fg-muted hover:bg-bg-elev-3 hover:text-foreground',
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {preset === 'custom' ? (
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="wipe-from">From</Label>
                  <Input id="wipe-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="wipe-to">To</Label>
                  <Input id="wipe-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
                </div>
                {from && to && from > to ? (
                  <p className="col-span-2 text-xs text-danger">From must be on or before To.</p>
                ) : null}
              </div>
            ) : null}

            {range ? (
              <p className="mt-3 text-sm">
                {countErr ? (
                  <span className="text-danger">{countErr}</span>
                ) : count === null ? (
                  <span className="text-fg-muted">Counting…</span>
                ) : count === 0 ? (
                  <span className="text-fg-muted">No transactions in this range.</span>
                ) : (
                  <span className="text-foreground">
                    <span className="numeric font-semibold">{count}</span> transaction{count === 1 ? '' : 's'} will be deleted.
                  </span>
                )}
              </p>
            ) : null}

            <div className="mt-4">
              <Button
                type="button"
                variant="danger"
                disabled={!range || count === null || count === 0}
                onClick={() => setDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                Wipe transactions
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(o) => { setDialogOpen(o); if (!o) setConfirmText(''); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {count ?? 0} transaction{count === 1 ? '' : 's'}?</DialogTitle>
            <DialogDescription>
              {rangeLabelForDialog}. This cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-1.5">
            <Label htmlFor="confirm-text">Type <span className="font-mono">DELETE</span> to confirm</Label>
            <Input
              id="confirm-text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              autoComplete="off"
              autoFocus
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={pending}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              disabled={confirmText !== 'DELETE' || pending}
              onClick={onConfirm}
            >
              {pending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
```

- [ ] **7.2** Typecheck.
- [ ] **7.3** Commit:
  ```bash
  git add src/features/account/components/DangerZone.tsx
  git commit -m "feat(account): DangerZone card with range picker + wipe dialog"
  ```

---

## Task 8 — Mount DangerZone on Account page

**Files:** Modify `src/app/account/page.tsx`

- [ ] **8.1** Import and render `<DangerZone />` after the Sessions card.

```tsx
import { DangerZone } from '@/features/account/components/DangerZone';
// ...
<DangerZone />
```

- [ ] **8.2** Typecheck + build.
- [ ] **8.3** Commit:
  ```bash
  git add src/app/account/page.tsx
  git commit -m "feat(account): mount DangerZone after Sessions"
  ```

---

## Task 9 — Settings Data card with wipe link + tour relaunch

**Files:** Modify `src/app/settings/_components/SettingsForm.tsx`

- [ ] **9.1** Add a new `<Card>` after the existing Defaults card titled "Data". Inside it:
  - A small descriptive paragraph.
  - A `<Link>` (or anchor) to `/account#danger-zone` labeled "Wipe transactions →".
  - A "Show tour again" `<Button variant="outline">` that opens the onboarding dialog inline (manage `[tourOpen, setTourOpen]` local state in SettingsForm; render `<OnboardingDialog open={tourOpen} onOpenChange={setTourOpen} />`).

```tsx
import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { OnboardingDialog } from '@/components/ui/onboarding-dialog';

// ...inside SettingsForm function:
const [tourOpen, setTourOpen] = useState(false);

// ...add new <Card> after the existing Defaults card:
<Card>
  <CardHeader>
    <CardTitle>Data</CardTitle>
  </CardHeader>
  <CardContent className="space-y-3">
    <p className="text-sm text-fg-muted">
      Replay the welcome tour or permanently delete a range of your transactions.
    </p>
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" onClick={() => setTourOpen(true)}>
        <BookOpen className="h-4 w-4" />
        Show tour again
      </Button>
      <Button asChild variant="outline">
        <Link href="/account#danger-zone">
          Wipe transactions
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </Button>
    </div>
  </CardContent>
</Card>

<OnboardingDialog open={tourOpen} onOpenChange={setTourOpen} />
```

- [ ] **9.2** Typecheck + build.
- [ ] **9.3** Commit:
  ```bash
  git add src/app/settings/_components/SettingsForm.tsx
  git commit -m "feat(settings): Data card with wipe link + show tour button"
  ```

---

## Task 10 — Verification

- [ ] **10.1** `npm run typecheck` — clean.
- [ ] **10.2** `npm run lint` — clean (pre-existing warnings OK).
- [ ] **10.3** `npm run test` — all tests pass.
- [ ] **10.4** `npm run build` — succeeds.
- [ ] **10.5** Manual smoke (only if dev environment available):
  - Visit `/` as a fresh user → onboarding opens automatically.
  - Click through Skip / Back / Next / Finish — flag persists.
  - Refresh `/` — onboarding does NOT re-open.
  - Visit `/settings` → click "Show tour again" → onboarding opens.
  - Visit `/account` → scroll to Danger zone → pick "Last 30 days" → see count → click Wipe → dialog opens → type wrong text → Delete disabled → type DELETE → Delete enabled → click → rows deleted → count resets.
- [ ] **10.6** Final commit only if any tweaks needed during smoke testing.

---

## Out of scope

- Tests for the new server action (could add later — pattern matches existing `expenses` actions which also lack direct tests).
- Anchor smooth-scroll behavior to `#danger-zone` (browser default jump is fine).
- Tour analytics (not in spec).
