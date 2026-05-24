import { currentUser } from '@/core/auth/session';
import { NavBarClient } from './NavBarClient';

/**
 * Server wrapper around NavBarClient. Reads the user's role from the session so
 * the client navbar can conditionally surface the Admin link without an extra
 * round trip. Falls back to a userless navbar if the route is rendering for an
 * unauthenticated visitor (won't happen in practice — middleware redirects).
 */
export async function NavBar() {
  const user = await currentUser();
  return <NavBarClient userRole={user?.role} />;
}
