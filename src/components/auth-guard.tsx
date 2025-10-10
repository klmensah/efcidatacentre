
'use client';

import { useUser } from '@/firebase';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2, ShieldQuestion } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';

function PendingApprovalPage() {
  const auth = useAuth();
  const { user } = useUser();

  const handleSignOut = async () => {
    await signOut(auth);
  };
  
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-yellow-100 text-yellow-600">
            <ShieldQuestion className="h-7 w-7" />
          </div>
          <CardTitle className="text-2xl font-headline">Account Pending Approval</CardTitle>
          <CardDescription>
            Thank you for signing up, {user?.displayName}. Your account is currently awaiting approval from an administrator.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">You will be able to log in once your account has been approved. Please check back later.</p>
          <Button onClick={handleSignOut} variant="outline">Sign Out</Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, profile, isUserLoading, isProfileLoading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  const isLoading = isUserLoading || isProfileLoading;

  useEffect(() => {
    if (isLoading) return;

    // If not logged in and not on the login page, redirect to login
    if (!user && pathname !== '/login') {
      router.replace('/login');
    }

    // If logged in and on the login page, redirect to home
    if (user && pathname === '/login') {
      router.replace('/');
    }

    // If user is logged in, but their profile isn't loaded or approved yet,
    // and they are on the login page, redirect to home.
    if (user && (!profile || profile.status !== 'approved') && pathname === '/login') {
      router.replace('/');
    }

  }, [user, profile, isLoading, pathname, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  if (user && profile?.status === 'pending') {
    return <PendingApprovalPage />;
  }
  
  if (user && profile?.status === 'rejected') {
    // In a real app you might want a more specific page for this.
    return <PendingApprovalPage />;
  }
  
  // If user is logged in, but their profile isn't loaded yet OR their profile is not approved,
  // we show a loader to prevent a flash of the login screen.
  if (user && (!profile || profile.status !== 'approved')) {
     return (
        <div className="flex h-screen w-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      );
  }

  // If there's no user and we are not on the login page, show a loader while redirecting.
  if (!user && pathname !== '/login') {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return <>{children}</>;
}
