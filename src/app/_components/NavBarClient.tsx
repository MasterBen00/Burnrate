'use client';

import { useState } from 'react';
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

const PRIMARY_LINKS: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/dashboard', label: 'Dashboard' },
];

const MORE_LINKS: NavLink[] = [
  { href: '/accounts', label: 'Accounts' },
  { href: '/categories', label: 'Categories' },
  { href: '/tags' as Route, label: 'Tags' },
  { href: '/goals' as Route, label: 'Goals' },
  { href: '/recurring' as Route, label: 'Recurring' },
  { href: '/subscriptions' as Route, label: 'Subscriptions' },
  { href: '/exports', label: 'Exports' },
];

const SETTINGS_LINK: NavLink = { href: '/settings' as Route, label: 'Settings' };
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
  const anyMoreActive = MORE_LINKS.some((l) => isActive(pathname, l.href));
  const initials = (userName ?? userEmail ?? '?').trim().charAt(0).toUpperCase();

  const mobileLinks: NavLink[] = [...PRIMARY_LINKS, ...MORE_LINKS, SETTINGS_LINK, ACCOUNT_LINK];
  if (isAdmin) mobileLinks.push(ADMIN_LINK);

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

        {/* Desktop: primary links + More dropdown */}
        <ul className="hidden items-center gap-1 md:flex">
          {PRIMARY_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    active
                      ? 'bg-foreground text-background'
                      : 'text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground',
                  )}
                  aria-current={active ? 'page' : undefined}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}

          <li>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    anyMoreActive
                      ? 'bg-bg-elev-2 text-foreground'
                      : 'text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground',
                  )}
                >
                  More
                  <ChevronDown className="h-3 w-3" aria-hidden />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-[12rem]">
                {MORE_LINKS.map((link) => {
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

          <li>
            <Link
              href={SETTINGS_LINK.href}
              className={cn(
                'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                isActive(pathname, SETTINGS_LINK.href)
                  ? 'bg-foreground text-background'
                  : 'text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground',
              )}
              aria-current={isActive(pathname, SETTINGS_LINK.href) ? 'page' : undefined}
            >
              {SETTINGS_LINK.label}
            </Link>
          </li>

          {isAdmin ? (
            <li>
              <Link
                href={ADMIN_LINK.href}
                className={cn(
                  'inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                  isActive(pathname, ADMIN_LINK.href)
                    ? 'bg-accent text-accent-foreground'
                    : 'bg-accent-soft text-accent hover:brightness-110',
                )}
                aria-current={isActive(pathname, ADMIN_LINK.href) ? 'page' : undefined}
              >
                <ShieldCheck className="h-3 w-3" aria-hidden />
                {ADMIN_LINK.label}
              </Link>
            </li>
          ) : null}
        </ul>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {/* Desktop: avatar dropdown */}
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
                <DropdownMenuItem asChild>
                  <Link href={SETTINGS_LINK.href} className="cursor-pointer">
                    Settings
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
            {mobileLinks.map((link) => {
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
