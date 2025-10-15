
import type { Metadata } from 'next';
import './globals.css';
import { cn } from '@/lib/utils';
import { AppShell } from '@/components/app-shell';
import { Toaster } from '@/components/ui/toaster';
import { FirebaseClientProvider, FirebaseErrorListener } from '@/firebase';
import { AuthGuard } from '@/components/auth-guard';

export const metadata: Metadata = {
  title: 'EFCI Data Centre',
  description: 'Data Management for EFCI',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;700&family=Poppins:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className={cn('font-body antialiased')}>
        <FirebaseClientProvider>
          <AuthGuard>
            <FirebaseErrorListener />
            <AppShell>
              {children}
            </AppShell>
          </AuthGuard>
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
