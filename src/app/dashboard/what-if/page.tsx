import Link from 'next/link';
import type { Route } from 'next';
import { NavBar } from '@/app/_components/NavBar';
import { Button } from '@/components/ui/button';
import { APP_NAME } from '@/core/config/constants';
import { requireUser } from '@/core/auth/session';
import { endOfDayIso, formatDateOnly, nowIso, startOfDayIso, type DateRange } from '@/core/lib/dates';
import { humanLabel, resolvePeriod } from '@/core/lib/periods';
import { WhatIfSimulator } from '@/features/dashboard/components/client/WhatIfSimulator';
import { DEFAULT_PERIOD, PeriodPresetSchema } from '@/features/dashboard/dto';
import { loadWhatIfBasis } from '@/features/dashboard/queries';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<{ range?: string; from?: string; to?: string }>;

function parseCustom(from: string | undefined, to: string | undefined): DateRange | undefined {
  if (!from || !to) return undefined;
  try {
    return { start: startOfDayIso(`${from}T00:00:00Z`), end: endOfDayIso(`${to}T00:00:00Z`) };
  } catch {
    return undefined;
  }
}

export default async function WhatIfPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser();
  const sp = await searchParams;

  const parsed = PeriodPresetSchema.safeParse(sp.range);
  const custom = parseCustom(sp.from, sp.to);
  const requested = parsed.success ? parsed.data : DEFAULT_PERIOD;
  const preset = requested === 'custom' && !custom ? DEFAULT_PERIOD : requested;
  const range = resolvePeriod(preset, custom);
  const basis = await loadWhatIfBasis(user.id, range, nowIso());

  const back = new URLSearchParams({ range: preset });
  if (preset === 'custom' && sp.from && sp.to) {
    back.set('from', sp.from);
    back.set('to', sp.to);
  }
  const periodLabel =
    preset === 'custom'
      ? `${formatDateOnly(range.start)} to ${formatDateOnly(range.end)}`
      : humanLabel(preset).toLowerCase();

  return (
    <main className="container mx-auto max-w-5xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{APP_NAME}</p>
          <h1 className="text-3xl font-semibold text-foreground">What if</h1>
          <p className="text-sm text-muted-foreground">
            Try a change and see how your runway moves. Based on {periodLabel}. Nothing here is saved.
          </p>
        </div>
        <Button asChild variant="outline" size="sm" className="h-11 shrink-0 sm:h-9">
          <Link href={`/dashboard?${back.toString()}` as Route}>Back to dashboard</Link>
        </Button>
      </header>
      <WhatIfSimulator basis={basis} />
    </main>
  );
}
