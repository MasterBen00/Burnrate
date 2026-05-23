import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ThemeScript } from './_components/ThemeScript';
import { DevServiceWorkerCleanup } from './_components/DevServiceWorkerCleanup';
import { ThemeSync } from './_components/ThemeSync';
import { SyncProvider } from './_components/SyncProvider';
import { FlushProvider } from './_components/FlushProvider';
import { OutboxBadge } from '@/features/expenses/components/client/OutboxBadge';
import { dumpTransactions } from '@/features/expenses/sync-actions';
import { dumpAccounts } from '@/features/accounts/sync-actions';
import { dumpCategories } from '@/features/categories/sync-actions';
import { dumpRecurringRules } from '@/features/recurring/sync-actions';
import { applyOutboxCreate, updateTransaction, deleteTransaction } from '@/features/expenses/actions';
import { currentUser } from '@/core/auth/session';
import { Footer } from './_components/Footer';

const fontSans = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-sans',
});

const fontMono = JetBrains_Mono({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Burnrate',
  description: 'Personal money management with AI-ready financial exports.',
  manifest: '/manifest.webmanifest',
  applicationName: 'Burnrate',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
    shortcut: ['/favicon.svg'],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Burnrate',
  },
};

export const viewport: Viewport = {
  themeColor: '#0d0e12',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser().catch(() => null);

  return (
    <html lang="en" className={`${fontSans.variable} ${fontMono.variable}`} suppressHydrationWarning>
      <head>
        <DevServiceWorkerCleanup />
        <ThemeScript />
      </head>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        <ThemeSync />
        <SyncProvider
          userId={user?.id ?? null}
          dumpTransactions={dumpTransactions}
          dumpAccounts={dumpAccounts}
          dumpCategories={dumpCategories}
          dumpRecurringRules={dumpRecurringRules}
        />
        <FlushProvider
          applyOutboxCreate={applyOutboxCreate}
          updateTransaction={updateTransaction}
          deleteTransaction={deleteTransaction}
        />
        <OutboxBadge />
        {children}
        <Footer />
      </body>
    </html>
  );
}
