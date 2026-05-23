import { desc, eq, gte, sql } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { NavBar } from '@/app/_components/NavBar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/core/auth/session';
import { db } from '@/core/db/client';
import { accounts, sessions, transactions, users } from '@/core/db/schema';
import { demoteUser, promoteUser, revokeUserSessions } from '@/features/admin/actions';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const current = await requireUser();
  if (current.role !== 'admin') notFound();

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [userRows, totalUsers, recentSignups] = await Promise.all([
    db.select().from(users).orderBy(desc(users.createdAt)),
    db.select({ count: sql<number>`count(*)` }).from(users),
    db.select({ count: sql<number>`count(*)` }).from(users).where(gte(users.createdAt, sevenDaysAgo)),
  ]);

  const rows = await Promise.all(
    userRows.map(async (user) => {
      const [txCount, accountCount, sessionCount, lastSession] = await Promise.all([
        db.select({ count: sql<number>`count(*)` }).from(transactions).where(eq(transactions.userId, user.id)),
        db.select({ count: sql<number>`count(*)` }).from(accounts).where(eq(accounts.userId, user.id)),
        db.select({ count: sql<number>`count(*)` }).from(sessions).where(eq(sessions.userId, user.id)),
        db.select({ updatedAt: sessions.updatedAt }).from(sessions).where(eq(sessions.userId, user.id)).orderBy(desc(sessions.updatedAt)).limit(1),
      ]);
      return {
        user,
        txCount: Number(txCount[0]?.count ?? 0),
        accountCount: Number(accountCount[0]?.count ?? 0),
        sessionCount: Number(sessionCount[0]?.count ?? 0),
        lastActivity: lastSession[0]?.updatedAt ?? null,
      };
    }),
  );

  return (
    <main className="container mx-auto max-w-6xl px-6 py-6 lg:py-8">
      <NavBar />
      <header className="mb-8 space-y-1">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Burnrate</p>
        <h1 className="text-3xl font-semibold text-foreground">Admin</h1>
        <p className="text-sm text-muted-foreground">Operational account metadata only. No user finance rows are exposed here.</p>
      </header>

      <section className="mb-6 grid gap-3 sm:grid-cols-3">
        <Stat label="Total users" value={String(totalUsers[0]?.count ?? 0)} />
        <Stat label="Signups 7d" value={String(recentSignups[0]?.count ?? 0)} />
        <Stat label="Active sessions" value={String(rows.reduce((sum, row) => sum + row.sessionCount, 0))} />
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border text-xs uppercase tracking-[0.14em] text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Signup</th>
                <th className="py-2 pr-4">Last activity</th>
                <th className="py-2 pr-4">Rows</th>
                <th className="py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.user.id} className="border-b border-border last:border-b-0">
                  <td className="py-3 pr-4 font-medium text-foreground">{row.user.email}</td>
                  <td className="py-3 pr-4">{row.user.role}</td>
                  <td className="py-3 pr-4">{row.user.createdAt.toISOString().slice(0, 10)}</td>
                  <td className="py-3 pr-4">{row.lastActivity ? row.lastActivity.toISOString().slice(0, 10) : 'Never'}</td>
                  <td className="py-3 pr-4 text-muted-foreground">
                    {row.txCount} tx / {row.accountCount} accounts
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-2">
                      <form action={revokeUserSessions.bind(null, row.user.id)}>
                        <Button size="sm" variant="outline" type="submit">Revoke sessions</Button>
                      </form>
                      {row.user.role === 'admin' ? (
                        <form action={demoteUser.bind(null, row.user.id)}>
                          <Button size="sm" variant="outline" type="submit">Demote</Button>
                        </form>
                      ) : (
                        <form action={promoteUser.bind(null, row.user.id)}>
                          <Button size="sm" variant="outline" type="submit">Promote</Button>
                        </form>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="py-4">
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}
