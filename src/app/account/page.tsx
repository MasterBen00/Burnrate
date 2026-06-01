import { desc, eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { NavBar } from '@/app/_components/NavBar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/core/auth/session';
import { getAuth } from '@/core/auth/server';
import { db } from '@/core/db/client';
import { sessions, users } from '@/core/db/schema';
import { AccountActions } from '@/features/account/components/AccountActions';
import { DangerZone } from '@/features/account/components/DangerZone';
import { DigestPreference } from '@/features/account/components/DigestPreference';
import { ProfileEditor } from '@/features/account/components/ProfileEditor';

export const dynamic = 'force-dynamic';

export default async function AccountPage() {
  const user = await requireUser();
  const [profile] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  const currentSession = await getAuth().api.getSession({ headers: await headers() });
  const currentSessionId = currentSession?.session?.id ?? null;
  const activeSessions = await db
    .select({
      id: sessions.id,
      userAgent: sessions.userAgent,
      ipAddress: sessions.ipAddress,
      updatedAt: sessions.updatedAt,
      expiresAt: sessions.expiresAt,
      createdAt: sessions.createdAt,
    })
    .from(sessions)
    .where(eq(sessions.userId, user.id))
    .orderBy(desc(sessions.updatedAt));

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
          <CardContent className="text-sm">
            <ProfileEditor
              email={profile?.email ?? user.email}
              initialName={profile?.name ?? null}
              initialImage={profile?.image ?? null}
              emailVerified={Boolean(profile?.emailVerified)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Notifications</CardTitle>
          </CardHeader>
          <CardContent className="text-sm">
            <DigestPreference initialEnabled={profile?.weeklyDigestEnabled ?? true} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-muted-foreground">
              {activeSessions.length} active session{activeSessions.length === 1 ? '' : 's'}.
              If you don&apos;t recognize one, sign out everywhere.
            </p>

            {activeSessions.length > 0 ? (
              <ul className="divide-y divide-border rounded-md border border-border bg-bg-elev-1/60">
                {activeSessions.map((session) => {
                  const isCurrent = session.id === currentSessionId;
                  return (
                    <li key={session.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-medium text-foreground">
                          {describeUserAgent(session.userAgent)}
                          {isCurrent ? (
                            <span className="ml-2 rounded-sm bg-accent-soft px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-accent">
                              This device
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {session.ipAddress ? <>IP {maskIp(session.ipAddress)} · </> : null}
                          Last active {relativeTime(session.updatedAt)}
                        </p>
                      </div>
                      <p className="text-xs text-muted-foreground numeric">
                        Expires {session.expiresAt.toISOString().slice(0, 10)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            ) : null}

            <AccountActions />
          </CardContent>
        </Card>

        <DangerZone />
      </div>
    </main>
  );
}

function describeUserAgent(ua: string | null): string {
  if (!ua) return 'Unknown device';
  const browser = /Firefox/i.test(ua)
    ? 'Firefox'
    : /Edg\//i.test(ua)
      ? 'Edge'
      : /Chrome/i.test(ua)
        ? 'Chrome'
        : /Safari/i.test(ua)
          ? 'Safari'
          : 'Browser';
  const os = /iPhone|iPad|iPod/i.test(ua)
    ? 'iOS'
    : /Android/i.test(ua)
      ? 'Android'
      : /Mac OS X/i.test(ua)
        ? 'macOS'
        : /Windows/i.test(ua)
          ? 'Windows'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Unknown OS';
  return `${browser} on ${os}`;
}

function maskIp(ip: string): string {
  if (ip.includes('.')) {
    const parts = ip.split('.');
    return parts.length === 4 ? `${parts[0]}.${parts[1]}.x.x` : ip;
  }
  if (ip.includes(':')) {
    const parts = ip.split(':').slice(0, 3);
    return parts.join(':') + ':…';
  }
  return ip;
}

function relativeTime(d: Date): string {
  const diff = Date.now() - d.getTime();
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  if (diff < minute) return 'just now';
  if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
  if (diff < day) return `${Math.floor(diff / hour)}h ago`;
  return `${Math.floor(diff / day)}d ago`;
}
