# UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Apply the Premium Dark Fintech redesign defined in `docs/superpowers/specs/2026-05-23-ui-redesign-design.md` across all 9 routes without touching features, schemas, or data flow.

**Architecture:** Token-driven theme. New CSS variables in `globals.css` cascade through the existing Tailwind config (which already references `hsl(var(--token))`) so existing components keep working with only a stylesheet rewrite. New presentational components (`Money`, `KpiCard`, `StatPill`, `Skeleton`) are added under `src/components/ui/`. No new layers, no boundary changes.

**Tech Stack:** Next.js 15 (App Router), Tailwind v3, shadcn-style primitives over Radix, `next/font` for type, Recharts (already token-wired), Vitest for component tests.

---

## File map

**Modified:**

- `src/app/globals.css` — full token rewrite, add shadow / radius / `.numeric` utilities.
- `src/app/layout.tsx` — load Inter + JetBrains Mono via `next/font`, apply CSS variables on `<html>`, update `themeColor`.
- `tailwind.config.ts` — add color tokens (`bg-elev-1/2/3`, `fg-muted/subtle`, `accent-soft`), shadow utilities, radius scale.
- `src/components/ui/card.tsx` — switch to `shadow-card`, drop hard border, use `bg-elev-1`.
- `src/components/ui/button.tsx` — restyle variants, bump radius, inner highlight.
- `src/components/ui/input.tsx` — new background, no hard border, bump radius.
- `src/components/ui/select.tsx` — match Input.
- `src/components/ui/label.tsx` — uppercase variant via prop.
- `src/components/ui/dialog.tsx` — `bg-elev-3` background, `shadow-popover`, refined backdrop.
- `src/app/_components/NavBar.tsx` — new surface, `accent-soft` for active link.
- `src/features/expenses/components/server/TransactionTable.tsx` — use `<Money>`, hover row state.
- `src/app/dashboard/page.tsx` — replace inline KPI divs with `<KpiCard>`.
- `src/app/settings/_components/SettingsForm.tsx` — Theme picker becomes segmented control.

**Created:**

- `src/components/ui/money.tsx` — formatted monetary value, mono font, intent-colored.
- `src/components/ui/money.test.tsx` — Vitest tests for Money.
- `src/components/ui/stat-pill.tsx` — small chip for percentages / labels.
- `src/components/ui/skeleton.tsx` — pulsing skeleton block.
- `src/components/ui/kpi-card.tsx` — dashboard KPI tile component.

---

## Task 1: Add fonts via next/font

**Goal:** Make Inter + JetBrains Mono available as CSS variables before changing any styles.

**Files:**

- Modify: `src/app/layout.tsx`

- [ ] **Step 1.1: Add font imports and variables**

Replace the top imports of `src/app/layout.tsx` with this block (keeping the existing imports below):

```tsx
import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ThemeScript } from './_components/ThemeScript';
import { DevServiceWorkerCleanup } from './_components/DevServiceWorkerCleanup';
import { ThemeSync } from './_components/ThemeSync';
import { SyncProvider } from './_components/SyncProvider';
import { FlushProvider } from './_components/FlushProvider';
import { OutboxBadge } from '@/features/expenses/components/client/OutboxBadge';
import { dumpTransactions } from '@/features/expenses/sync-actions';
import { dumpAccounts } from '@/features/accounts/sync-actions';
import { dumpCategories } from '@/features/categories/sync-actions';
import { dumpRecurringRules } from '@/features/recurring/sync-actions';
import { applyOutboxCreate, updateTransaction, deleteTransaction } from '@/features/expenses/actions';

const fontSans = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
});
```

- [ ] **Step 1.2: Apply font variables to `<html>` and update themeColor**

Change the `<html>` opening tag inside `RootLayout` to:

```tsx
<html lang="en" className={`${fontSans.variable} ${fontMono.variable}`} suppressHydrationWarning>
```

And change the `viewport` export to use the new dark surface color (matches `--bg-base` HSL `230 14% 6%`):

```tsx
export const viewport: Viewport = {
  themeColor: '#0d0e12',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};
```

- [ ] **Step 1.3: Verify typecheck and build**

Run: `npm run typecheck`
Expected: no errors.

Run: `npm run build`
Expected: build succeeds. Fonts are downloaded by Next at build time on first run.

- [ ] **Step 1.4: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat(ui): load Inter + JetBrains Mono via next/font"
```

---

## Task 2: Rewrite globals.css with new tokens

**Goal:** Replace existing CSS variables with the spec's dark + light palettes, and add shadow / radius / `.numeric` utilities. Tailwind utility classes that consume these tokens (already wired) start picking up the new look immediately.

**Files:**

- Modify: `src/app/globals.css`

- [ ] **Step 2.1: Write the new stylesheet**

Replace the **entire contents** of `src/app/globals.css` with:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  /* Light theme — default */
  :root {
    --bg-base: 0 0% 99%;
    --bg-elev-1: 0 0% 100%;
    --bg-elev-2: 220 14% 96%;
    --bg-elev-3: 0 0% 100%;

    --fg: 220 14% 12%;
    --fg-muted: 220 9% 42%;
    --fg-subtle: 220 8% 58%;

    --border: 220 14% 90%;
    --ring: 160 84% 39%;

    --accent: 160 84% 39%;
    --accent-fg: 0 0% 100%;
    --accent-soft: 160 70% 94%;

    --positive: 160 84% 39%;
    --negative: 0 72% 51%;
    --warning: 38 92% 50%;
    --danger: 0 72% 51%;

    --chart-1: 160 84% 39%;
    --chart-2: 217 91% 55%;
    --chart-3: 38 92% 50%;
    --chart-4: 280 65% 55%;
    --chart-5: 220 14% 50%;

    --shadow-card: 0 1px 2px rgba(16, 24, 40, 0.04), 0 8px 24px -12px rgba(16, 24, 40, 0.12);
    --shadow-popover: 0 16px 48px -12px rgba(16, 24, 40, 0.18);
    --shadow-inset-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.6);

    --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
    --font-mono: 'JetBrains Mono', ui-monospace, 'SF Mono', monospace;
  }

  /* Dark theme — primary designed surface */
  .dark {
    --bg-base: 230 14% 6%;
    --bg-elev-1: 228 13% 10%;
    --bg-elev-2: 226 12% 14%;
    --bg-elev-3: 224 11% 18%;

    --fg: 220 14% 96%;
    --fg-muted: 220 9% 62%;
    --fg-subtle: 220 8% 48%;

    --border: 220 14% 18%;
    --ring: 160 70% 50%;

    --accent: 160 70% 45%;
    --accent-fg: 220 14% 8%;
    --accent-soft: 160 50% 18%;

    --positive: 160 70% 55%;
    --negative: 350 80% 65%;
    --warning: 38 92% 60%;
    --danger: 350 80% 65%;

    --chart-1: 160 70% 55%;
    --chart-2: 200 80% 60%;
    --chart-3: 38 92% 60%;
    --chart-4: 280 65% 65%;
    --chart-5: 220 14% 60%;

    --shadow-card: 0 4px 24px -8px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.04);
    --shadow-popover: 0 16px 48px -12px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(255, 255, 255, 0.05);
    --shadow-inset-highlight: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  }

  * {
    @apply border-border;
  }

  body {
    font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11';
    background: hsl(var(--bg-base));
    color: hsl(var(--fg));
  }

  table,
  .tabular {
    font-variant-numeric: tabular-nums;
  }

  /* Mono + tabular for monetary values, dates, counts. */
  .numeric {
    font-family: var(--font-mono);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
  }
}
```

- [ ] **Step 2.2: Run dev server and eyeball the home page**

Run: `npm run dev`
Open <http://localhost:3000>.

Expected: the app already looks visibly different — dark background, lighter card surfaces. Some components may look unbalanced because borders/shadows haven't been retuned yet (next tasks). That's expected.

- [ ] **Step 2.3: Run typecheck and tests**

```bash
npm run typecheck
npm run test
```

Expected: both pass.

- [ ] **Step 2.4: Commit**

```bash
git add src/app/globals.css
git commit -m "feat(ui): rewrite globals.css tokens for premium dark fintech"
```

---

## Task 3: Extend tailwind.config.ts with new tokens

**Goal:** Expose the new CSS variables as Tailwind utilities (`bg-elev-1`, `accent-soft`, `shadow-card`, new radius scale).

**Files:**

- Modify: `tailwind.config.ts`

- [ ] **Step 3.1: Replace the file contents**

Replace the entire contents of `tailwind.config.ts` with:

```ts
import type { Config } from 'tailwindcss';
import animate from 'tailwindcss-animate';

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/features/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        background: 'hsl(var(--bg-base))',
        foreground: 'hsl(var(--fg))',
        'fg-muted': 'hsl(var(--fg-muted))',
        'fg-subtle': 'hsl(var(--fg-subtle))',
        'bg-elev-1': 'hsl(var(--bg-elev-1))',
        'bg-elev-2': 'hsl(var(--bg-elev-2))',
        'bg-elev-3': 'hsl(var(--bg-elev-3))',
        muted: {
          DEFAULT: 'hsl(var(--bg-elev-1))',
          foreground: 'hsl(var(--fg-muted))',
        },
        card: {
          DEFAULT: 'hsl(var(--bg-elev-1))',
          foreground: 'hsl(var(--fg))',
        },
        popover: {
          DEFAULT: 'hsl(var(--bg-elev-3))',
          foreground: 'hsl(var(--fg))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--border))',
        ring: 'hsl(var(--ring))',
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-fg))',
          soft: 'hsl(var(--accent-soft))',
        },
        warning: 'hsl(var(--warning))',
        danger: 'hsl(var(--danger))',
        positive: 'hsl(var(--positive))',
        negative: 'hsl(var(--negative))',
        chart: {
          1: 'hsl(var(--chart-1))',
          2: 'hsl(var(--chart-2))',
          3: 'hsl(var(--chart-3))',
          4: 'hsl(var(--chart-4))',
          5: 'hsl(var(--chart-5))',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['2.25rem', { lineHeight: '2.5rem', fontWeight: '600' }],
      },
      borderRadius: {
        sm: '0.375rem', // 6px
        md: '0.625rem', // 10px — buttons, inputs
        lg: '0.875rem', // 14px — cards, dialogs
        xl: '1.25rem', // 20px — hero KPI card
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        popover: 'var(--shadow-popover)',
        'inset-highlight': 'var(--shadow-inset-highlight)',
      },
    },
  },
  plugins: [animate],
};

export default config;
```

- [ ] **Step 3.2: Verify build picks up new tokens**

```bash
npm run typecheck
npm run build
```

Expected: both pass.

- [ ] **Step 3.3: Commit**

```bash
git add tailwind.config.ts
git commit -m "feat(ui): expose new tokens, shadows, radius scale in tailwind config"
```

---

## Task 4: Update Card primitive

**Goal:** Switch Card to floating-shadow style, drop the hard border, lift padding slightly.

**Files:**

- Modify: `src/components/ui/card.tsx`

- [ ] **Step 4.1: Replace file contents**

```tsx
import * as React from 'react';
import { cn } from '@/core/lib/cn';

export const Card = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-lg bg-card text-card-foreground shadow-card',
        className,
      )}
      {...props}
    />
  ),
);
Card.displayName = 'Card';

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col space-y-1.5 p-6 pb-3', className)} {...props} />
  ),
);
CardHeader.displayName = 'CardHeader';

export const CardTitle = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('text-base font-semibold leading-none tracking-tight', className)} {...props} />
  ),
);
CardTitle.displayName = 'CardTitle';

export const CardContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => <div ref={ref} className={cn('p-6 pt-3', className)} {...props} />,
);
CardContent.displayName = 'CardContent';
```

- [ ] **Step 4.2: Verify build**

```bash
npm run typecheck
```

Expected: passes.

- [ ] **Step 4.3: Commit**

```bash
git add src/components/ui/card.tsx
git commit -m "feat(ui): floating-shadow card, drop hard border"
```

---

## Task 5: Update Button primitive

**Goal:** Refined variants, bumped radius, inner highlight on solid buttons.

**Files:**

- Modify: `src/components/ui/button.tsx`

- [ ] **Step 5.1: Replace file contents**

```tsx
import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/core/lib/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-accent text-accent-foreground shadow-inset-highlight hover:bg-accent/90 active:bg-accent/80',
        secondary:
          'bg-bg-elev-2 text-foreground hover:bg-bg-elev-3 active:bg-bg-elev-2',
        outline:
          'border border-border bg-transparent text-foreground hover:bg-bg-elev-2 active:bg-bg-elev-1',
        ghost:
          'text-foreground hover:bg-accent-soft hover:text-foreground active:bg-bg-elev-2',
        danger:
          'bg-danger text-white shadow-inset-highlight hover:bg-danger/90 active:bg-danger/80',
        link:
          'text-accent underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 px-3 text-xs',
        lg: 'h-11 px-6',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = 'Button';
```

- [ ] **Step 5.2: Verify build**

```bash
npm run typecheck
```

Expected: passes.

- [ ] **Step 5.3: Commit**

```bash
git add src/components/ui/button.tsx
git commit -m "feat(ui): button variant refresh, radius bump, inset highlight"
```

---

## Task 6: Update Input, Select, Label primitives

**Goal:** Bring form inputs in line with the new card surfaces. No hard border, soft elevated background, larger radius.

**Files:**

- Modify: `src/components/ui/input.tsx`
- Modify: `src/components/ui/select.tsx`
- Modify: `src/components/ui/label.tsx`

- [ ] **Step 6.1: Replace Input contents**

```tsx
import * as React from 'react';
import { cn } from '@/core/lib/cn';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-md bg-bg-elev-2 px-3 py-2 text-sm text-foreground ring-1 ring-inset ring-border placeholder:text-fg-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
```

- [ ] **Step 6.2: Replace Select contents**

```tsx
import * as React from 'react';
import { cn } from '@/core/lib/cn';

/**
 * Native <select> styled to match Input.
 */
export type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement>;

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'flex h-10 w-full rounded-md bg-bg-elev-2 px-3 py-2 text-sm text-foreground ring-1 ring-inset ring-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
);
Select.displayName = 'Select';
```

- [ ] **Step 6.3: Replace Label contents**

```tsx
import * as React from 'react';
import * as LabelPrimitive from '@radix-ui/react-label';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/core/lib/cn';

const labelVariants = cva(
  'text-sm font-medium leading-none text-fg-muted peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
  {
    variants: {
      variant: {
        default: '',
        eyebrow: 'text-[10px] uppercase tracking-[0.1em] text-fg-muted',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

type LabelProps = React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
  VariantProps<typeof labelVariants>;

export const Label = React.forwardRef<React.ElementRef<typeof LabelPrimitive.Root>, LabelProps>(
  ({ className, variant, ...props }, ref) => (
    <LabelPrimitive.Root ref={ref} className={cn(labelVariants({ variant, className }))} {...props} />
  ),
);
Label.displayName = 'Label';
```

- [ ] **Step 6.4: Verify build**

```bash
npm run typecheck
```

Expected: passes.

- [ ] **Step 6.5: Commit**

```bash
git add src/components/ui/input.tsx src/components/ui/select.tsx src/components/ui/label.tsx
git commit -m "feat(ui): refresh input/select/label primitives"
```

---

## Task 7: Update Dialog primitive

**Goal:** Match new surfaces. Dialog uses `bg-popover` (which is now `--bg-elev-3`), `shadow-popover`, refined backdrop.

**Files:**

- Modify: `src/components/ui/dialog.tsx`

- [ ] **Step 7.1: Patch DialogOverlay and DialogContent classes**

In `src/components/ui/dialog.tsx`, find the `DialogOverlay` declaration and replace its `className` content with:

```tsx
className={cn(
  'fixed inset-0 z-50 bg-black/70 backdrop-blur-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
  className,
)}
```

Find the `DialogContent` declaration and replace its `className` content with:

```tsx
className={cn(
  'fixed left-1/2 top-1/2 z-50 grid w-full max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 rounded-lg bg-popover p-6 text-foreground shadow-popover duration-200',
  'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
  className,
)}
```

- [ ] **Step 7.2: Verify build**

```bash
npm run typecheck
```

Expected: passes.

- [ ] **Step 7.3: Smoke-test the delete dialog**

Run `npm run dev`, open <http://localhost:3000/transactions>, click a delete button.
Expected: dialog opens on the new popover surface with the blurred dark backdrop.

- [ ] **Step 7.4: Commit**

```bash
git add src/components/ui/dialog.tsx
git commit -m "feat(ui): dialog surfaces matched to popover token"
```

---

## Task 8: Create Money component (TDD)

**Goal:** Centralize money rendering — mono font, intent-colored, locale-aware.

**Files:**

- Create: `src/components/ui/money.tsx`
- Create: `src/components/ui/money.test.tsx`

- [ ] **Step 8.1: Write the failing test**

Create `src/components/ui/money.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import { Money } from './money';

describe('Money', () => {
  it('formats USD minor units as $X.XX', () => {
    render(<Money minor={123450} currency="USD" />);
    expect(screen.getByText('$1,234.50')).toBeInTheDocument();
  });

  it('renders a negative amount with leading minus', () => {
    render(<Money minor={-450} currency="USD" />);
    expect(screen.getByText('-$4.50')).toBeInTheDocument();
  });

  it('uses positive intent color class when intent="positive"', () => {
    const { container } = render(<Money minor={100} currency="USD" intent="positive" />);
    expect(container.firstChild).toHaveClass('text-positive');
  });

  it('uses negative intent color class when intent="negative"', () => {
    const { container } = render(<Money minor={100} currency="USD" intent="negative" />);
    expect(container.firstChild).toHaveClass('text-negative');
  });

  it('applies the numeric class for mono+tabular rendering', () => {
    const { container } = render(<Money minor={100} currency="USD" />);
    expect(container.firstChild).toHaveClass('numeric');
  });
});
```

- [ ] **Step 8.2: Install Vitest DOM matchers if not present**

Check `package.json` and `vitest.config.ts` for `@testing-library/react` and `@testing-library/jest-dom`. If missing, install:

```bash
npm install --save-dev @testing-library/react @testing-library/jest-dom jsdom
```

If `vitest.config.ts` lacks a `jsdom` environment, edit it so the test config includes:

```ts
test: {
  environment: 'jsdom',
  setupFiles: ['./vitest.setup.ts'],
},
```

And create `vitest.setup.ts` at project root:

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 8.3: Run the test and watch it fail**

```bash
npx vitest run src/components/ui/money.test.tsx
```

Expected: FAIL with "Cannot find module './money'".

- [ ] **Step 8.4: Implement Money**

Create `src/components/ui/money.tsx`:

```tsx
import * as React from 'react';
import { cn } from '@/core/lib/cn';
import { formatMoneyDisplay } from '@/core/lib/money';

type Intent = 'positive' | 'negative' | 'neutral' | 'muted';

type MoneyProps = {
  /** Amount in minor units (cents, paisa). */
  minor: number;
  /** ISO 4217 currency code (USD, BDT, EUR, GBP, INR, JPY). */
  currency: string;
  /** Color intent. Defaults to "neutral" (uses --fg). */
  intent?: Intent;
  /** Force a sign prefix even on zero / positive amounts. */
  signed?: boolean;
  className?: string;
};

const intentClass: Record<Intent, string> = {
  positive: 'text-positive',
  negative: 'text-negative',
  neutral: 'text-foreground',
  muted: 'text-fg-muted',
};

export function Money({ minor, currency, intent = 'neutral', signed = false, className }: MoneyProps) {
  const absDisplay = formatMoneyDisplay(Math.abs(minor), currency);
  const text =
    minor < 0 ? `-${absDisplay}` : signed && minor > 0 ? `+${absDisplay}` : absDisplay;

  return <span className={cn('numeric', intentClass[intent], className)}>{text}</span>;
}
```

- [ ] **Step 8.5: Run the test until it passes**

```bash
npx vitest run src/components/ui/money.test.tsx
```

Expected: 5 passing.

- [ ] **Step 8.6: Run the full suite**

```bash
npm run test
```

Expected: all existing tests still pass + 5 new.

- [ ] **Step 8.7: Commit**

```bash
git add src/components/ui/money.tsx src/components/ui/money.test.tsx vitest.setup.ts vitest.config.ts package.json package-lock.json
git commit -m "feat(ui): Money component with intent-colored mono rendering"
```

(If Step 8.2 didn't change deps, drop the deps files from `git add`.)

---

## Task 9: Create StatPill and Skeleton

**Goal:** Two small presentational primitives needed by KpiCard and future loading states.

**Files:**

- Create: `src/components/ui/stat-pill.tsx`
- Create: `src/components/ui/skeleton.tsx`

- [ ] **Step 9.1: Create StatPill**

```tsx
import * as React from 'react';
import { cn } from '@/core/lib/cn';

type Tone = 'accent' | 'positive' | 'negative' | 'neutral' | 'warning';

const toneClass: Record<Tone, string> = {
  accent: 'bg-accent-soft text-accent',
  positive: 'bg-accent-soft text-positive',
  negative: 'bg-negative/10 text-negative',
  neutral: 'bg-bg-elev-2 text-fg-muted',
  warning: 'bg-warning/15 text-warning',
};

export function StatPill({
  children,
  tone = 'accent',
  className,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium',
        toneClass[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
```

- [ ] **Step 9.2: Create Skeleton**

```tsx
import * as React from 'react';
import { cn } from '@/core/lib/cn';

export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-bg-elev-2', className)}
      {...props}
    />
  );
}
```

- [ ] **Step 9.3: Verify build**

```bash
npm run typecheck
```

Expected: passes.

- [ ] **Step 9.4: Commit**

```bash
git add src/components/ui/stat-pill.tsx src/components/ui/skeleton.tsx
git commit -m "feat(ui): StatPill and Skeleton primitives"
```

---

## Task 10: Create KpiCard

**Goal:** Reusable dashboard KPI tile — eyebrow label, mono value, delta pill.

**Files:**

- Create: `src/components/ui/kpi-card.tsx`

- [ ] **Step 10.1: Create the component**

```tsx
import * as React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/core/lib/cn';
import { Card, CardContent } from '@/components/ui/card';
import { StatPill } from '@/components/ui/stat-pill';
import { Money } from '@/components/ui/money';

type KpiCardProps = {
  label: string;
  /** Either provide minor+currency for a money value, or pass a raw display string in `valueText`. */
  minor?: number;
  currency?: string;
  valueText?: string;
  /** Optional delta percentage, e.g. -12 or 2.7. Renders an arrow + pill. */
  deltaPercent?: number;
  /** Optional caption shown under the value. */
  caption?: string;
  className?: string;
};

export function KpiCard({
  label,
  minor,
  currency,
  valueText,
  deltaPercent,
  caption,
  className,
}: KpiCardProps) {
  const value =
    valueText !== undefined ? (
      <span className="numeric text-[28px] font-semibold leading-tight tracking-tight">{valueText}</span>
    ) : minor !== undefined && currency ? (
      <Money minor={minor} currency={currency} className="text-[28px] font-semibold leading-tight tracking-tight" />
    ) : null;

  const deltaTone: 'positive' | 'negative' | 'neutral' =
    deltaPercent === undefined || deltaPercent === 0
      ? 'neutral'
      : deltaPercent > 0
        ? 'positive'
        : 'negative';
  const DeltaIcon = deltaPercent !== undefined && deltaPercent < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="space-y-2 p-5">
        <p className="text-[10px] font-medium uppercase tracking-[0.1em] text-fg-muted">{label}</p>
        <div>{value}</div>
        <div className="flex items-center gap-2">
          {deltaPercent !== undefined && (
            <StatPill tone={deltaTone}>
              <DeltaIcon className="h-3 w-3" />
              {Math.abs(deltaPercent).toFixed(1)}%
            </StatPill>
          )}
          {caption && <span className="text-xs text-fg-muted">{caption}</span>}
        </div>
      </CardContent>
    </Card>
  );
}
```

- [ ] **Step 10.2: Verify build**

```bash
npm run typecheck
```

Expected: passes.

- [ ] **Step 10.3: Commit**

```bash
git add src/components/ui/kpi-card.tsx
git commit -m "feat(ui): KpiCard component for dashboard tiles"
```

---

## Task 11: Restyle NavBar

**Goal:** Update active-link treatment to use `accent-soft`, refine spacing, ensure it sits on `bg-base`.

**Files:**

- Modify: `src/app/_components/NavBar.tsx`

- [ ] **Step 11.1: Patch active-link classes**

Find the two `Link` blocks (desktop list and mobile list) in `src/app/_components/NavBar.tsx`. Replace the desktop link `className` with:

```tsx
className={cn(
  'rounded-md px-3 py-1.5 text-sm transition-colors',
  active
    ? 'bg-accent-soft text-accent'
    : 'text-fg-muted hover:bg-bg-elev-2 hover:text-foreground',
)}
```

Replace the mobile link `className` with:

```tsx
className={cn(
  'block rounded-md px-3 py-2 text-sm transition-colors',
  active
    ? 'bg-accent-soft text-accent'
    : 'text-fg-muted hover:bg-bg-elev-2 hover:text-foreground',
)}
```

Replace the hamburger button `className` with:

```tsx
className="inline-flex h-9 w-9 items-center justify-center rounded-md text-fg-muted hover:bg-bg-elev-2 hover:text-foreground md:hidden"
```

Replace the outer `<nav>` `className` with:

```tsx
className="-mx-6 mb-8 border-b border-border bg-bg-base/80 backdrop-blur-md supports-[backdrop-filter]:bg-bg-base/60"
```

- [ ] **Step 11.2: Verify**

```bash
npm run typecheck
npm run build
```

Expected: both pass.

- [ ] **Step 11.3: Commit**

```bash
git add src/app/_components/NavBar.tsx
git commit -m "feat(ui): navbar matched to new tokens, accent-soft active state"
```

---

## Task 12: Restyle TransactionTable to use Money

**Goal:** Replace the ad-hoc `row.currency major.toFixed(2)` rendering with `<Money>`. Add row hover.

**Files:**

- Modify: `src/features/expenses/components/server/TransactionTable.tsx`

- [ ] **Step 12.1: Replace file contents**

```tsx
import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { Money } from '@/components/ui/money';
import { DeleteTransactionButton } from '@/features/expenses/components/client/DeleteTransactionButton';
import { type TransactionKindSchema } from '@/core/domain/transaction';
import type { z } from 'zod';

type TransactionKind = z.infer<typeof TransactionKindSchema>;

export type TransactionRow = {
  id: string;
  kind: TransactionKind;
  amount: number;
  currency: string;
  accountName: string;
  categoryName: string | null;
  toAccountName: string | null;
  note: string | null;
  occurredAt: string;
};

type Props = {
  rows: TransactionRow[];
  emptyMessage?: string;
  showFilters?: boolean;
};

const intentByKind: Record<TransactionKind, 'positive' | 'negative' | 'neutral'> = {
  income: 'positive',
  expense: 'negative',
  transfer: 'neutral',
  recurring_instance: 'negative',
};

export function TransactionTable({ rows, emptyMessage, showFilters: _showFilters = false }: Props) {
  if (rows.length === 0) {
    return <p className="text-sm text-fg-muted">{emptyMessage ?? 'No transactions found.'}</p>;
  }

  return (
    <div className="overflow-x-auto rounded-lg bg-card shadow-card">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border">
            <th className="px-4 py-3 text-left text-[10px] font-medium uppercase tracking-[0.1em] text-fg-muted">Date</th>
            <th className="px-4 py-3 text-left text-[10px] font-medium uppercase tracking-[0.1em] text-fg-muted">Description</th>
            <th className="px-4 py-3 text-right text-[10px] font-medium uppercase tracking-[0.1em] text-fg-muted">Amount</th>
            <th className="px-4 py-3 text-left text-[10px] font-medium uppercase tracking-[0.1em] text-fg-muted">Account</th>
            <th className="px-4 py-3 text-right text-[10px] font-medium uppercase tracking-[0.1em] text-fg-muted">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const description =
              row.kind === 'transfer'
                ? `Transfer → ${row.toAccountName ?? '?'}`
                : row.categoryName ?? '—';
            const signedMinor = row.kind === 'income' ? row.amount : row.kind === 'transfer' ? row.amount : -row.amount;

            return (
              <tr
                key={row.id}
                className="border-t border-border transition-colors hover:bg-bg-elev-2"
              >
                <td className="px-4 py-3 align-top text-fg-muted numeric text-xs">
                  {new Date(row.occurredAt).toLocaleDateString('en-GB')}
                </td>
                <td className="px-4 py-3 align-top">
                  <span className="text-foreground">{description}</span>
                  {row.note && <span className="text-fg-muted"> · {row.note}</span>}
                </td>
                <td className="px-4 py-3 align-top text-right">
                  <Money minor={signedMinor} currency={row.currency} intent={intentByKind[row.kind]} />
                </td>
                <td className="px-4 py-3 align-top text-fg-muted">{row.accountName}</td>
                <td className="px-4 py-3 align-top">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={`/transactions/${row.id}/edit`}
                      aria-label="Edit transaction"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-bg-elev-2 hover:text-foreground"
                    >
                      <Pencil size={14} />
                    </Link>
                    <DeleteTransactionButton id={row.id} />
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

- [ ] **Step 12.2: Remove the unused import**

The new file doesn't import `toMajorUnits` anymore — that import is gone. Verify your editor's auto-formatter didn't re-add it.

- [ ] **Step 12.3: Verify**

```bash
npm run typecheck
npm run build
```

Expected: both pass.

- [ ] **Step 12.4: Smoke test**

`npm run dev`, visit `/transactions` and the home page Recent list.
Expected: amounts render in mono with proper signs and intent colors, row hover lights the background.

- [ ] **Step 12.5: Commit**

```bash
git add src/features/expenses/components/server/TransactionTable.tsx
git commit -m "feat(ui): transaction table uses Money, row hover, refined header"
```

---

## Task 13: Restyle Dashboard MetricsCards with KpiCard

**Goal:** The dashboard's KPI strip lives in `MetricsCards.tsx`. Replace its inline cards with `<KpiCard>`. (The `DashboardMetrics` type doesn't currently expose delta-vs-prior values per KPI, so we omit `deltaPercent` for now — it can be wired later when the analyzer exposes prior-period deltas.)

**Files:**

- Modify: `src/features/dashboard/components/server/MetricsCards.tsx`

- [ ] **Step 13.1: Replace file contents**

```tsx
import { KpiCard } from '@/components/ui/kpi-card';
import type { DashboardMetrics } from '@/features/dashboard/dto';

type Props = {
  metrics: DashboardMetrics;
  currency: string;
};

function pct(v: number | null): string {
  if (v === null) return '—';
  return `${Math.round(v * 100)}%`;
}

function months(v: number | null): string {
  if (v === null) return '∞';
  if (!Number.isFinite(v)) return '∞';
  return `${v.toFixed(1)} mo`;
}

export function MetricsCards({ metrics, currency }: Props) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      <KpiCard label="Daily burn" minor={metrics.dailyBurn} currency={currency} caption="avg / day" />
      <KpiCard label="Monthly burn" minor={metrics.monthlyBurn} currency={currency} caption="daily × 30" />
      <KpiCard label="Runway" valueText={months(metrics.runwayMonths)} caption="liquid ÷ burn" />
      <KpiCard label="Discretionary" valueText={pct(metrics.discretionaryRatio)} caption="of qualifying spend" />
      <KpiCard label="Savings rate" valueText={pct(metrics.savingsRate)} caption="(income − spend) / income" />
      <KpiCard label="Income" minor={metrics.income} currency={currency} caption="in range" />
    </div>
  );
}
```

- [ ] **Step 13.2: Verify**

```bash
npm run typecheck
npm run build
```

Expected: both pass. If typecheck flags one of the `DashboardMetrics` field accesses, open `src/features/dashboard/dto.ts` and confirm the exact field name — it should match the `metrics.dailyBurn` / `metrics.monthlyBurn` / `metrics.runwayMonths` / `metrics.discretionaryRatio` / `metrics.savingsRate` / `metrics.income` shape used by the existing file.

- [ ] **Step 13.3: Smoke test**

`npm run dev`, open `/dashboard`. The 6-tile metrics grid now renders as KpiCards: eyebrow label, mono value, caption underneath. Backgrounds use the new card shadow.

- [ ] **Step 13.4: Commit**

```bash
git add src/features/dashboard/components/server/MetricsCards.tsx
git commit -m "feat(ui): dashboard MetricsCards uses KpiCard"
```

---

## Task 14: Settings — segmented control for Theme

**Goal:** Replace the Theme Select dropdown with a 3-button segmented control (Light · Dark · System).

**Files:**

- Modify: `src/app/settings/_components/SettingsForm.tsx`

- [ ] **Step 14.1: Patch the Theme block**

In `src/app/settings/_components/SettingsForm.tsx`, replace the `<div className="space-y-1.5">` block that contains `<Label>Theme</Label>` and the Theme `<Select>` with this:

```tsx
<div className="space-y-1.5">
  <Label>Theme</Label>
  <div
    role="radiogroup"
    aria-label="Theme"
    className="inline-flex rounded-md bg-bg-elev-2 p-1 ring-1 ring-inset ring-border"
  >
    {(['light', 'dark', 'system'] as const).map((mode) => {
      const active = theme === mode;
      return (
        <button
          key={mode}
          type="button"
          role="radio"
          aria-checked={active}
          onClick={() => setSettings({ theme: mode })}
          className={
            'inline-flex h-8 min-w-[72px] items-center justify-center rounded-sm px-3 text-xs font-medium capitalize transition-colors ' +
            (active
              ? 'bg-card text-foreground shadow-inset-highlight'
              : 'text-fg-muted hover:text-foreground')
          }
        >
          {mode === 'system' ? 'System' : mode === 'light' ? 'Light' : 'Dark'}
        </button>
      );
    })}
  </div>
</div>
```

- [ ] **Step 14.2: Verify**

```bash
npm run typecheck
```

Expected: passes.

- [ ] **Step 14.3: Smoke test**

`npm run dev`, open `/settings`. Click each of the three buttons — the app theme should change immediately on click and the active button should highlight.

- [ ] **Step 14.4: Commit**

```bash
git add src/app/settings/_components/SettingsForm.tsx
git commit -m "feat(ui): theme selector is a segmented control"
```

---

## Task 15: Light mode polish pass

**Goal:** Walk every page in light mode, fix any contrast or color regression introduced by the redesign.

**Files:** any page or component that needs tweaks.

- [ ] **Step 15.1: Open the app in light mode**

`npm run dev`, open `/settings`, click **Light**.

- [ ] **Step 15.2: Walk each route**

Visit, in order:

1. `/` — Quick add card, Recent list
2. `/transactions` — table, filters, pagination
3. `/dashboard` — KPI strip, both charts
4. `/accounts` — cards, edit forms
5. `/categories` — cards, edit forms, color picker
6. `/recurring` — rule list, add form
7. `/exports` — format selector, preview pane, download card
8. `/settings` — segmented control, dropdowns
9. `/transactions/[id]/edit` — full edit form (need at least one transaction created)

- [ ] **Step 15.3: For each visible defect, capture and fix**

Common defects to look for and their fixes:

| Symptom | Likely fix |
|---|---|
| White-on-white text or invisible card edges | The component is using a dark-only color like `text-white` or `bg-bg-elev-2` where `bg-elev-1` is needed. Swap to a token-driven class. |
| Charts unreadable | Update the relevant chart's grid/axis stroke to `hsl(var(--border))` (these already use the token; if they don't render, check the chart's container background). |
| Buttons illegible on hover | The hover state may use `accent-soft` which is very pale in light. Verify the text color stays readable — if not, swap hover to `bg-bg-elev-2`. |
| Dialog backdrop too transparent | Bump backdrop in `dialog.tsx` from `bg-black/70` to `bg-foreground/40` if testing in light shows contrast loss. Re-test dark. |

Make changes file-by-file. For each fix, commit with the message `fix(ui): light-mode contrast on <component>`.

- [ ] **Step 15.4: Toggle back to dark and re-walk**

Switch theme to **Dark**, re-visit the same 9 routes. Verify no regression from the light-pass fixes.

- [ ] **Step 15.5: Verify**

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

Expected: all pass.

- [ ] **Step 15.6: Final commit**

```bash
git status   # list any remaining changes
git add -A
git commit -m "chore(ui): light-mode polish pass complete"
```

---

## Task 16: Final verification and push

**Goal:** Confirm the acceptance criteria in §7 of the spec are met, then push.

- [ ] **Step 16.1: Acceptance walk**

Open the spec at `docs/superpowers/specs/2026-05-23-ui-redesign-design.md` §7 and check each item:

1. All 9 routes render in both modes — verified in Task 15.
2. Every monetary amount uses `<Money>` — grep:

   ```bash
   git grep -nE '\$[0-9]|toFixed\(2\)' src/app src/features
   ```

   For each hit, decide whether it should use `<Money>`. If yes, swap, commit, retest.

3. Recharts uses palette tokens — grep:

   ```bash
   git grep -nE 'stroke="#|fill="#' src/features/dashboard
   ```

   Expected: no matches.

4. `npm run typecheck`, `npm run lint`, `npm run test`, `npm run build` all pass.

5. Open the live dev server, manually visit each route in both themes (already done in Task 15).

6. Lighthouse: in Chrome DevTools, run a Lighthouse audit on `/dashboard` against the production build (`npm run build && npm run start`). Compare to the pre-redesign baseline. No more than a 2-point regression on Performance or Accessibility.

- [ ] **Step 16.2: Push**

```bash
git push
```

Vercel will auto-deploy. After the deploy goes green, repeat Task 15.2 against the production URL to confirm.

- [ ] **Step 16.3: Update progress doc**

Open `docs/progress/CURRENT_STATE.md` and add a new "Completed" entry summarizing the redesign. Commit:

```bash
git add docs/progress/CURRENT_STATE.md
git commit -m "docs: ui redesign shipped"
git push
```

Done.
