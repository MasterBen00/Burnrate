import { ensureDefaults } from '@/core/db/seed';
import { ExportsClient } from '@/features/exports/components/client/ExportsClient';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';
import { requireUser } from '@/core/auth/session';

export const dynamic = 'force-dynamic';

export default async function ExportsPage() {
  const user = await requireUser();
  await ensureDefaults(user.id);

  return (
    <main className="container mx-auto max-w-6xl px-6 py-6 lg:py-8">
      <NavBar />

      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">{APP_NAME}</p>
        <h1 className="text-3xl font-semibold text-foreground">AI-ready exports</h1>
        <p className="text-sm text-muted-foreground">
          Generate a structured snapshot of your finances and paste it into Claude, ChatGPT, or Gemini.
        </p>
      </header>

      <ExportsClient />
    </main>
  );
}
