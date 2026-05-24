'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { Route } from 'next';
import { Menu, X, ArrowUpRight, LogOut, ShieldCheck, ChevronDown, User } from 'lucide-react';
import { cn } from '@/core/lib/cn';
import { authClient } from '@/core/auth/client';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type NavLink = { href: Route; label: string };

/**
 * Ordered by importance. The first N that fit on screen render as pills;
 * everything past N folds into the More dropdown.
 */
const ALL_LINKS: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/accounts', label: 'Accounts' },
  { href: '/categories', label: 'Categories' },
  { href: '/budgets' as Route, label: 'Budgets' },
  { href: '/tags' as Route, label: 'Tags' },
  { href: '/goals' as Route, label: 'Goals' },
  { href: '/recurring' as Route, label: 'Recurring' },
  { href: '/subscriptions' as Route, label: 'Subscriptions' },
  { href: '/exports', label: 'Exports' },
  { href: '/settings' as Route, label: 'Settings' },
];

const ACCOUNT_LINK: NavLink = { href: '/account' as Route, label: 'Account' };
const ADMIN_LINK: NavLink = { href: '/admin' as Route, label: 'Admin' };

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

type Props = {
  userRole?: 'admin' | 'user';
  userImage?: string | null;
  userName?: string | null;
  userEmail?: string;
};

export function NavBarClient({ userRole, userImage, userName, userEmail }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    setMobileOpen(false);
    router.push('/login');
    router.refresh();
  }

  const isAdmin = userRole === 'admin';
  const initials = (userName ?? userEmail ?? '?').trim().charAt(0).toUpperCase();

  return (
    <nav className="mb-8 rounded-[1.35rem] border border-border bg-bg-elev-1/82 px-3 py-2 shadow-card backdrop-blur supports-[backdrop-filter]:bg-bg-elev-1/72">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2 rounded-full px-2 text-sm font-semibold tracking-normal text-foreground"
          onClick={() => setMobileOpen(false)}
        >
          <span className="grid h-6 w-6 place-items-center rounded-full bg-foreground text-background" aria-hidden>
            <span className="h-2 w-2 rounded-full bg-accent" />
          </span>
          <span>Burnrate</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
        </Link>

        {/* Desktop dynamic-overflow nav */}
        <div className="hidden min-w-0 flex-1 md:block">
          <ResponsiveNavLinks links={ALL_LINKS} pathname={pathname} />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {isAdmin ? (
            <Link
              href={ADMIN_LINK.href}
              className={cn(
                'hidden items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors md:inline-flex',
                isActive(pathname, ADMIN_LINK.href)
                  ? 'bg-accent text-accent-foreground'
                  : 'bg-accent-soft text-accent hover:brightness-110',
              )}
              aria-current={isActive(pathname, ADMIN_LINK.href) ? 'page' : undefined}
            >
              <ShieldCheck className="h-3 w-3" aria-hidden />
              {ADMIN_LINK.label}
            </Link>
          ) : null}

          {/* Desktop avatar dropdown */}
          <div className="hidden md:block">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-bg-elev-2 text-xs font-semibold text-foreground transition-colors hover:bg-bg-elev-3"
                  aria-label="Profile menu"
                >
                  {userImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={userImage} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[12rem]">
                <div className="px-2 py-1.5 text-xs text-fg-muted">
                  Signed in as
                  <div className="truncate text-sm font-medium text-foreground">
                    {userName || userEmail}
                  </div>
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={ACCOUNT_LINK.href} className="cursor-pointer">
                    <User className="h-4 w-4" aria-hidden />
                    Account
                  </Link>
                </DropdownMenuItem>
                {isAdmin ? (
                  <DropdownMenuItem asChild>
                    <Link href={ADMIN_LINK.href} className="cursor-pointer text-accent">
                      <ShieldCheck className="h-4 w-4" aria-hidden />
                      Admin
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={(e) => {
                    e.preventDefault();
                    void signOut();
                  }}
                  className="cursor-pointer text-danger focus:bg-danger/10 focus:text-danger"
                >
                  <LogOut className="h-4 w-4" aria-hidden />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground hover:bg-bg-elev-2 md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="mt-2 border-t border-border pt-2 md:hidden">
          <div className="flex items-center gap-3 px-2 pb-2">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-bg-elev-2 text-xs font-semibold">
              {userImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={userImage} alt="" className="h-full w-full object-cover" />
              ) : (
                <span>{initials}</span>
              )}
            </span>
            <div className="min-w-0 text-xs">
              <div className="truncate font-medium text-foreground">{userName || userEmail}</div>
              <div className="truncate text-fg-muted">{userEmail}</div>
            </div>
          </div>
          <ul className="mx-auto flex flex-col gap-1">
            {[...ALL_LINKS, ACCOUNT_LINK, ...(isAdmin ? [ADMIN_LINK] : [])].map((link) => {
              const active = isActive(pathname, link.href);
              const isAdminLink = link.href === ADMIN_LINK.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      'flex items-center gap-2 rounded-full px-3 py-2 text-sm transition-colors',
                      active
                        ? isAdminLink
                          ? 'bg-accent text-accent-foreground'
                          : 'bg-foreground text-background'
                        : isAdminLink
                          ? 'bg-accent-soft text-accent'
                          : 'text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground',
                    )}
                    aria-current={active ? 'page' : undefined}
                  >
                    {isAdminLink ? <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> : null}
                    {link.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <button
                type="button"
                className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-sm text-danger transition-colors hover:bg-danger/10"
                disabled={signingOut}
                onClick={signOut}
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </li>
          </ul>
        </div>
      ) : null}
    </nav>
  );
}

/**
 * Pill row that pushes overflow links into a "More" dropdown based on actual
 * viewport width. Re-measures on container resize via ResizeObserver.
 *
 * How it works:
 *   - An invisible "measurement strip" renders every candidate link at its
 *     natural width (off-screen, height 0).
 *   - We walk the strip left-to-right, summing widths plus the gap, and stop
 *     when adding the next item would push us past the container width minus
 *     a reserved chunk for the "More" button.
 *   - Items 0..N-1 render as pills; items N..end go in the dropdown.
 */
function ResponsiveNavLinks({ links, pathname }: { links: NavLink[]; pathname: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(links.length);
  const [measured, setMeasured] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    const measureEl = measureRef.current;
    if (!container || !measureEl) return;

    // Approximate width of the "More ▾" button at default font/size.
    const MORE_BUTTON_WIDTH = 78;
    const GAP = 4; // matches gap-1

    function remeasure() {
      if (!container || !measureEl) return;
      const containerWidth = container.clientWidth;
      const items = Array.from(measureEl.children) as HTMLElement[];

      let cumulative = 0;
      let count = 0;

      for (let i = 0; i < items.length; i++) {
        const itemWidth = items[i]!.offsetWidth + (i > 0 ? GAP : 0);
        // Reserve room for the More button unless this is the last item.
        const reserveForMore = i === items.length - 1 ? 0 : MORE_BUTTON_WIDTH + GAP;
        if (cumulative + itemWidth + reserveForMore > containerWidth) break;
        cumulative += itemWidth;
        count = i + 1;
      }

      setVisibleCount(count);
      setMeasured(true);
    }

    remeasure();

    const observer = new ResizeObserver(() => remeasure());
    observer.observe(container);
    return () => observer.disconnect();
  }, [links.length]);

  const visible = useMemo(() => links.slice(0, visibleCount), [links, visibleCount]);
  const overflow = useMemo(() => links.slice(visibleCount), [links, visibleCount]);
  const anyOverflowActive = overflow.some((l) => isActive(pathname, l.href));

  const pillClass = (active: boolean) =>
    cn(
      'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
      active
        ? 'bg-foreground text-background'
        : 'text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground',
    );

  return (
    <div ref={containerRef} className="relative">
      {/* Hidden measurement strip. Each item carries the exact class the
          visible pill uses so widths match. */}
      <div
        ref={measureRef}
        aria-hidden
        className="pointer-events-none invisible absolute left-0 top-0 flex h-0 items-center gap-1 overflow-hidden whitespace-nowrap"
      >
        {links.map((link) => (
          <span key={link.href} className={pillClass(false)}>
            {link.label}
          </span>
        ))}
      </div>

      {/* Visible row */}
      <ul
        className={cn(
          'flex items-center gap-1 overflow-hidden',
          // Hide visually until first measurement so we don't flash full-then-collapsed
          !measured && 'invisible',
        )}
      >
        {visible.map((link) => {
          const active = isActive(pathname, link.href);
          return (
            <li key={link.href}>
              <Link href={link.href} className={pillClass(active)} aria-current={active ? 'page' : undefined}>
                {link.label}
              </Link>
            </li>
          );
        })}
        {overflow.length > 0 ? (
          <li>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    anyOverflowActive
                      ? 'bg-bg-elev-2 text-foreground'
                      : 'text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground',
                  )}
                >
                  More
                  <ChevronDown className="h-3 w-3" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-[12rem]">
                {overflow.map((link) => {
                  const active = isActive(pathname, link.href);
                  return (
                    <DropdownMenuItem key={link.href} asChild>
                      <Link
                        href={link.href}
                        className={cn(active ? 'bg-bg-elev-2 text-foreground' : '')}
                        aria-current={active ? 'page' : undefined}
                      >
                        {link.label}
                      </Link>
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </li>
        ) : null}
      </ul>
    </div>
  );
}
