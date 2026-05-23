import { ensureDefaults } from '@/core/db/seed';
import { ExportsClient } from '@/features/exports/components/client/ExportsClient';
import { APP_NAME } from '@/core/config/constants';
import { NavBar } from '@/app/_components/NavBar';

export const dynamic = 'force-dynamic';

export default async function ExportsPage() {
  await ensureDefaults();

  return (
    <main className="container mx-auto max-w-3xl px-6 py-10">
      <NavBar />

      <header className="mb-8 space-y-1">
        <p className="text-xs uppercase tracking-widest text-muted-foreground">{APP_NAME}</p>
        <h1 className="font-display text-foreground">AI-ready exports</h1>
        <p className="text-sm text-muted-foreground">
          Generate a structured snapshot of your finances and paste it into Claude, ChatGPT, or Gemini.
        </p>
      </header>

      <ExportsClient />
    </main>
  );
}
