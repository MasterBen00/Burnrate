import { NavBar } from '@/app/_components/NavBar';
import { SettingsForm } from './_components/SettingsForm';
import { listAccountsForSelector } from '@/features/accounts/queries';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const accounts = await listAccountsForSelector();
  return (
    <main className="container mx-auto max-w-4xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <h1 className="text-3xl font-semibold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Preferences are saved locally in your browser.</p>
      </header>
      <SettingsForm accounts={accounts.map((a) => ({ id: a.id, name: a.name }))} />
    </main>
  );
}
