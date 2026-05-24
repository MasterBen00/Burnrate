'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { Route } from 'next';
import { Menu, X, ArrowUpRight, LogOut, ShieldCheck } from 'lucide-react';
import { cn } from '@/core/lib/cn';
import { authClient } from '@/core/auth/client';

type NavLink = { href: Route; label: string };

const WORKFLOW_LINKS: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/dashboard', label: 'Dashboard' },
];

const ORGANIZE_LINKS: NavLink[] = [
  { href: '/accounts', label: 'Accounts' },
  { href: '/categories', label: 'Categories' },
  { href: '/tags' as Route, label: 'Tags' },
  { href: '/goals' as Route, label: 'Goals' },
  { href: '/recurring' as Route, label: 'Recurring' },
  { href: '/subscriptions' as Route, label: 'Subscriptions' },
  { href: '/exports', label: 'Exports' },
  { href: '/settings' as Route, label: 'Settings' },
];

const ADMIN_LINK: NavLink = { href: '/admin' as Route, label: 'Admin' };

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

type Props = {
  userRole?: 'admin' | 'user';
};

export function NavBarClient({ userRole }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await authClient.signOut();
    setOpen(false);
    router.push('/login');
    router.refresh();
  }

  const isAdmin = userRole === 'admin';

  const mobileLinks: NavLink[] = [...WORKFLOW_LINKS, ...ORGANIZE_LINKS];
  if (isAdmin) mobileLinks.push(ADMIN_LINK);

  const desktopLinks: NavLink[] = [
    ...WORKFLOW_LINKS,
    ...ORGANIZE_LINKS,
    ...(isAdmin ? [ADMIN_LINK] : []),
  ];

  return (
    <nav className="mb-8 rounded-[1.35rem] border border-border bg-bg-elev-1/82 px-3 py-2 shadow-card backdrop-blur supports-[backdrop-filter]:bg-bg-elev-1/72">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2 rounded-full px-2 text-sm font-semibold tracking-normal text-foreground"
          onClick={() => setOpen(false)}
        >
          <span className="grid h-6 w-6 place-items-center rounded-full bg-foreground text-background" aria-hidden>
            <span className="h-2 w-2 rounded-full bg-accent" />
          </span>
          <span>Burnrate</span>
          <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
        </Link>

        {/* Desktop / tablet links — wraps to multiple rows when narrow */}
        <ul className="hidden min-w-0 flex-1 flex-wrap items-center gap-1 md:flex">
          {desktopLinks.map((link) => {
            const active = isActive(pathname, link.href);
            const isAdminLink = link.href === ADMIN_LINK.href;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? isAdminLink
                        ? 'bg-accent text-accent-foreground'
                        : 'bg-foreground text-background'
                      : isAdminLink
                        ? 'bg-accent-soft text-accent hover:brightness-110'
                        : 'text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground',
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  {isAdminLink ? <ShieldCheck className="h-3 w-3" aria-hidden /> : null}
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <button
            type="button"
            className="hidden h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground md:inline-flex"
            aria-label="Sign out"
            disabled={signingOut}
            onClick={signOut}
          >
            <LogOut className="h-4 w-4" />
          </button>

          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-foreground hover:bg-bg-elev-2 md:hidden"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <div className="mt-2 border-t border-border pt-2 md:hidden">
          <ul className="mx-auto flex flex-col gap-1">
            {mobileLinks.map((link) => {
              const active = isActive(pathname, link.href);
              const isAdminLink = link.href === ADMIN_LINK.href;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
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
                className="flex w-full items-center gap-2 rounded-full px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-bg-elev-2 hover:text-foreground"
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
