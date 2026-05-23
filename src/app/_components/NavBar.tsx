import React from 'react';
import Link from 'next/link';
import type { Route } from 'next';

const NAV_LINKS: { href: Route; label: string }[] = [
  { href: '/', label: 'Home' },
  { href: '/transactions', label: 'Transactions' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/accounts', label: 'Accounts' },
  { href: '/categories', label: 'Categories' },
  { href: '/recurring' as Route, label: 'Recurring' },
  { href: '/exports', label: 'Exports' },
  { href: '/settings' as Route, label: 'Settings' },
];

export function NavBar() {
  return (
    <nav className="mb-6 flex items-center gap-4 text-sm">
      {NAV_LINKS.map((link, i) => (
        <React.Fragment key={link.href}>
          {i > 0 && <span className="text-muted-foreground">/</span>}
          <Link href={link.href} className="text-muted-foreground hover:text-foreground">
            {link.label}
          </Link>
        </React.Fragment>
      ))}
    </nav>
  );
}
