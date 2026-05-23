'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Route } from 'next';
import { Menu, X } from 'lucide-react';
import { cn } from '@/core/lib/cn';

type NavLink = { href: Route; label: string };

const NAV_LINKS: NavLink[] = [
  { href: '/', label: 'Home' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/accounts', label: 'Accounts' },
  { href: '/categories', label: 'Categories' },
  { href: '/recurring' as Route, label: 'Recurring' },
  { href: '/exports', label: 'Exports' },
  { href: '/settings' as Route, label: 'Settings' },
];

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(href + '/');
}

export function NavBar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <nav className="mb-10 rounded-full border border-border bg-bg-elev-1/80 px-3 py-2 shadow-card backdrop-blur supports-[backdrop-filter]:bg-bg-elev-1/70">
      <div className="mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 rounded-full px-2 text-sm font-semibold tracking-normal text-foreground"
          onClick={() => setOpen(false)}
        >
          <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-hidden />
          Burnrate
        </Link>

        <ul className="hidden items-center gap-0.5 md:flex">
          {NAV_LINKS.map((link) => {
            const active = isActive(pathname, link.href);
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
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
        </ul>

        <button
          type="button"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground hover:bg-bg-elev-2 hover:text-foreground md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div className="mt-2 border-t border-border pt-2 md:hidden">
          <ul className="mx-auto flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = isActive(pathname, link.href);
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      'block rounded-full px-3 py-2 text-sm transition-colors',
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
          </ul>
        </div>
      ) : null}
    </nav>
  );
}
