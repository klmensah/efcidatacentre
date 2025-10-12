
'use client';

import { useUser } from '@/firebase';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Loader2, ShieldQuestion, ShieldX } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { useAuth } from '@/firebase';
import { signOut } from 'firebase/auth';

function AuthMessagePage({ title, description, message, showSignOut = true }: { title: string, description: string, message: string, showSignOut?: boolean }) {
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
              {title === "Account Pending Approval" ? <ShieldQuestion className="h-7 w-7" /> : <ShieldX className="h-7 w-7" />}
            </div>
            <CardTitle className="text-2xl font-headline">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="mb-4 text-sm text-muted-foreground">{message}</p>
            {showSignOut && <Button onClick={handleSignOut} variant="outline">Sign Out</Button>}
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
    // If we're loading, don't do anything yet.
    if (isLoading) return;

    const isAuthPage = pathname === '/login';

    // If user is not logged in and not on an auth page, redirect to login.
    if (!user && !isAuthPage) {
      router.replace('/login');
    }

    // If user is logged in and on an auth page, redirect to home.
    if (user && isAuthPage) {
      router.replace('/');
    }

  }, [user, profile, isLoading, pathname, router]);

  // While initial user or profile is loading, show a global spinner.
  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // If we have a user but they don't have a profile yet (or it's loading),
  // they are likely in the process of being created. Show a loader.
  // This state is transient.
  if (user && !profile) {
     return (
        <div className="flex h-screen w-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p className="ml-4">Finalizing account setup...</p>
        </div>
      );
  }

  // If user has a profile, check their status.
  if (user && profile) {
    if (profile.status === 'pending') {
        return <AuthMessagePage 
            title="Account Pending Approval"
            description={`Thank you for signing up, ${user.displayName}. Your account is currently awaiting approval from an administrator.`}
            message="You will be able to log in once your account has been approved. Please check back later."
        />;
    }
    
    if (profile.status === 'rejected') {
        return <AuthMessagePage 
            title="Account Access Denied"
            description={`Unfortunately, your account request for ${user.email} could not be approved at this time.`}
            message="If you believe this is a mistake, please contact your administrator."
        />;
    }
    
    // If status is 'approved', allow them to see the content.
    if (profile.status === 'approved') {
        return <>{children}</>;
    }
  }
  
  // If no user and not on login, show loader during redirect.
  if (!user && pathname !== '/login') {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  // Render children for auth pages, or if user is fully approved.
  return <>{children}</>;
}
