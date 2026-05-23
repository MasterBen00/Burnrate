import { NavBar } from '@/app/_components/NavBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SettingsForm } from './_components/SettingsForm';
import { listAccountsForSelector } from '@/features/accounts/queries';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const accounts = await listAccountsForSelector();
  return (
    <main className="container mx-auto max-w-4xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-6 space-y-1 md:mb-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <h1 className="text-2xl font-semibold text-foreground md:text-3xl">Settings</h1>
        <p className="hidden text-sm text-muted-foreground md:block">Preferences are saved locally in your browser.</p>
      </header>
      <SettingsForm accounts={accounts.map((a) => ({ id: a.id, name: a.name }))} />
      <div className="mt-6">
        <DataPrivacyCard />
      </div>
    </main>
  );
}

function DataPrivacyCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Data &amp; privacy</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        <p>
          Burnrate runs entirely on your data. Transactions, accounts, and categories live in your own database; preferences live in your browser&apos;s local storage.
        </p>
        <p>
          <span className="font-medium text-foreground">No in-app AI.</span> Burnrate generates structured exports you take to the AI of your choice — Claude, GPT, Gemini, or a local model. We don&apos;t send your finances anywhere.
        </p>
        <p className="text-xs text-fg-subtle">
          Want to wipe local preferences? Clear site data for this origin in your browser.
        </p>
      </CardContent>
    </Card>
  );
}

