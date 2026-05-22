import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Burnrate',
  description: 'Personal money management with AI-ready financial exports.',
  manifest: '/manifest.webmanifest',
  applicationName: 'Burnrate',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Burnrate',
  },
};

export const viewport: Viewport = {
  themeColor: '#10b981',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-background font-sans text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
