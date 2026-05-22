import Link from 'next/link';
import { ensureDefaults } from '@/core/db/seed';
import { ExportsClient } from '@/features/exports/components/client/ExportsClient';
import { APP_NAME } from '@/core/config/constants';

export const dynamic = 'force-dynamic';

export default async function ExportsPage() {
  await ensureDefaults();

  return (
    <main className="container mx-auto max-w-3xl px-6 py-10">
      <nav className="mb-6 flex flex-wrap items-center gap-4 text-sm">
        <Link href="/" className="text-muted-foreground hover:text-foreground">
          Home
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
          Dashboard
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/accounts" className="text-muted-foreground hover:text-foreground">
          Accounts
        </Link>
        <span className="text-muted-foreground">/</span>
        <Link href="/categories" className="text-muted-foreground hover:text-foreground">
          Categories
        </Link>
        <span className="text-muted-foreground">/</span>
        <span className="font-medium">Exports</span>
      </nav>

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
