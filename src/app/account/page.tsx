import { eq } from 'drizzle-orm';
import { NavBar } from '@/app/_components/NavBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/core/auth/session';
import { db } from '@/core/db/client';
import { sessions, users } from '@/core/db/schema';
import { AccountActions } from '@/features/account/components/AccountActions';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await requireUser();
  const [profile] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  const activeSessions = await db.select({ id: sessions.id, updatedAt: sessions.updatedAt, expiresAt: sessions.expiresAt }).from(sessions).where(eq(sessions.userId, user.id));

  return (
    <main className="container mx-auto max-w-4xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <h1 className="text-3xl font-semibold text-foreground">Account</h1>
        <p className="text-sm text-muted-foreground">Manage your profile, sessions, export, and deletion.</p>
      </header>

      <div className="grid gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 text-sm">
            <Row label="Email" value={profile?.email ?? user.email} />
            <Row label="Name" value={profile?.name ?? 'Not set'} />
            <Row label="Email verified" value={profile?.emailVerified ? 'Yes' : 'No'} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>{activeSessions.length} active session{activeSessions.length === 1 ? '' : 's'}.</p>
            <AccountActions />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border pb-2 last:border-b-0 last:pb-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium text-foreground">{value}</span>
    </div>
  );
}
