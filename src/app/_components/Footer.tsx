import Link from 'next/link';

export function Footer() {
  return (
    <footer className="border-t border-border px-6 py-6 text-xs text-muted-foreground">
      <div className="container mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
        <span>Burnrate stores data per account and exports only on request.</span>
        <nav className="flex items-center gap-4">
          <Link href="/account" className="hover:text-foreground">Account</Link>
          <Link href="/legal/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/legal/terms" className="hover:text-foreground">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}
