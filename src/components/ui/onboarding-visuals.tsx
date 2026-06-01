import {
  Wallet,
  Smartphone,
  Landmark,
  Check,
  ChevronDown,
  Target,
  PiggyBank,
  Repeat,
  CreditCard,
  Tag,
  TrendingUp,
  ShieldCheck,
} from 'lucide-react';
import type { ComponentType } from 'react';
import { cn } from '@/core/lib/cn';

/**
 * Small presentational mini-mockups that sit on top of each onboarding slide.
 * Theme tokens only — they adapt to light/dark. No interactivity, no hooks.
 */

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'flex min-h-[150px] flex-col justify-center rounded-xl border border-border bg-bg-elev-1 p-4',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function WelcomeVisual() {
  return (
    <Panel className="items-center gap-3 bg-accent-soft/50 text-center">
      <div className="flex items-center gap-2">
        <span className="h-3 w-3 rounded-full bg-accent" />
        <span className="text-base font-bold uppercase tracking-[0.22em] text-accent">Burnrate</span>
      </div>
      <p className="text-sm text-fg-muted">Know where your money goes. Make it last the month.</p>
    </Panel>
  );
}

const ACCOUNTS: { icon: ComponentType<{ className?: string }>; name: string; balance: string }[] = [
  { icon: Wallet, name: 'Cash', balance: 'BDT 12,000' },
  { icon: Smartphone, name: 'bKash', balance: 'BDT 3,450' },
  { icon: Landmark, name: 'City Bank', balance: 'BDT 60,000' },
];

export function AccountsVisual() {
  return (
    <Panel className="gap-2">
      {ACCOUNTS.map(({ icon: Icon, name, balance }) => (
        <div
          key={name}
          className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2"
        >
          <span className="flex items-center gap-2 text-sm text-foreground">
            <span className="grid h-7 w-7 place-items-center rounded-md bg-accent-soft text-accent">
              <Icon className="h-4 w-4" />
            </span>
            {name}
          </span>
          <span className="numeric text-sm font-medium text-foreground">{balance}</span>
        </div>
      ))}
    </Panel>
  );
}

export function QuickAddVisual() {
  return (
    <Panel className="gap-3">
      <div className="flex gap-2">
        <span className="flex items-center gap-1 rounded-md border border-border bg-card px-3 py-2 text-xs text-fg-muted">
          Expense <ChevronDown className="h-3 w-3" />
        </span>
        <span className="flex-1 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground">
          574
        </span>
        <span className="rounded-md border border-border bg-card px-3 py-2 text-xs text-fg-muted">Lunch</span>
      </div>
      <div className="flex items-center gap-2 self-start rounded-full bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
        <Check className="h-3.5 w-3.5" /> Added expense · BDT 574
      </div>
    </Panel>
  );
}

export function CategoriesVisual() {
  return (
    <Panel>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">Mandatory</div>
          {['Rent', 'Groceries', 'Utilities'].map((c) => (
            <div key={c} className="flex items-center gap-2 text-sm text-foreground">
              <span className="h-2 w-2 rounded-full bg-warning" />
              {c}
            </div>
          ))}
        </div>
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-fg-subtle">Discretionary</div>
          {['Eating out', 'Shopping', 'Streaming'].map((c) => (
            <div key={c} className="flex items-center gap-2 text-sm text-foreground">
              <span className="h-2 w-2 rounded-full bg-accent" />
              {c}
            </div>
          ))}
        </div>
      </div>
    </Panel>
  );
}

export function RunwayVisual() {
  return (
    <Panel className="gap-3">
      <div className="flex items-center justify-between text-xs uppercase tracking-wider">
        <span className="text-fg-subtle">Runway</span>
        <span className="font-semibold text-accent">30 days left</span>
      </div>
      <div className="h-3.5 w-full overflow-hidden rounded-full bg-bg-elev-2">
        <div className="h-full w-[38%] rounded-full bg-gradient-to-r from-warning to-accent" />
      </div>
      <div className="text-lg font-bold text-foreground">
        BDT 60,000 <span className="text-xs font-normal text-fg-muted">liquid</span>
      </div>
    </Panel>
  );
}

const TOOLS: { icon: ComponentType<{ className?: string }>; label: string }[] = [
  { icon: Target, label: 'Goals' },
  { icon: PiggyBank, label: 'Budgets' },
  { icon: Repeat, label: 'Recurring' },
  { icon: CreditCard, label: 'Subscriptions' },
  { icon: Tag, label: 'Tags' },
  { icon: TrendingUp, label: 'Projection' },
];

export function ToolkitVisual() {
  return (
    <Panel>
      <div className="grid grid-cols-3 gap-2">
        {TOOLS.map(({ icon: Icon, label }) => (
          <div
            key={label}
            className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card px-2 py-2.5 text-center"
          >
            <span className="grid h-7 w-7 place-items-center rounded-md bg-accent-soft text-accent">
              <Icon className="h-4 w-4" />
            </span>
            <span className="text-[11px] text-fg-muted">{label}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

export function PrivacyVisual() {
  return (
    <Panel className="gap-3">
      <div className="rounded-lg bg-bg-elev-2 p-3 font-mono text-[11px] leading-relaxed">
        <div className="text-fg-subtle"># Burnrate export</div>
        <div className="text-fg-muted">
          Total spend: <span className="text-foreground">BDT 18,450</span>
        </div>
        <div className="text-fg-muted">
          Runway: <span className="text-foreground">142 days</span>
        </div>
      </div>
      <div className="flex items-center gap-2 text-xs text-fg-muted">
        <ShieldCheck className="h-4 w-4 text-accent" /> Yours to export or delete — never analyzed on our servers.
      </div>
    </Panel>
  );
}
