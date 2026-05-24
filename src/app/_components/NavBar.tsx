import { eq } from 'drizzle-orm';
import { currentUser } from '@/core/auth/session';
import { db } from '@/core/db/client';
import { users } from '@/core/db/schema';
import { NavBarClient } from './NavBarClient';

/**
 * Server wrapper around NavBarClient. Reads role, name, and image from the DB
 * so the client navbar can render the avatar/dropdown and conditionally surface
 * the Admin link without an extra round trip.
 */
export async function NavBar() {
  const user = await currentUser();
  let profile: { name: string | null; image: string | null } | null = null;
  if (user) {
    const [row] = await db
      .select({ name: users.name, image: users.image })
      .from(users)
      .where(eq(users.id, user.id))
      .limit(1);
    profile = row ?? null;
  }
  return (
    <NavBarClient
      userRole={user?.role}
      userName={profile?.name ?? null}
      userImage={profile?.image ?? null}
      userEmail={user?.email}
    />
  );
}
