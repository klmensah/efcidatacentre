
'use client';

import { useAuth } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { Church, Home } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useState } from 'react';

const GoogleIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" width="24px" height="24px" viewBox="0 0 48 48" {...props}>
        <g>
            <path fill="#FFC107" d="M43.6,20.1H42V20H24v8h11.3c-1.6,4.7-6.1,8-11.3,8c-6.6,0-12-5.4-12-12s5.4-12,12-12c3.1,0,5.8,1.2,7.9,3l5.7-5.7C34,6.1,29.3,4,24,4C13,4,4,13,4,24s9,20,20,20s20-9,20-20C44,22.7,43.9,21.4,43.6,20.1z"></path>
            <path fill="#FF3D00" d="M6.3,14.7l6.6,4.8C14.6,15.1,19,12,24,12c3.1,0,5.8,1.2,7.9,3l5.7-5.7C34,6.1,29.3,4,24,4C16.3,4,9.7,8.3,6.3,14.7z"></path>
            <path fill="#4CAF50" d="M24,44c5.2,0,9.9-2,13.4-5.2l-6.2-5.2C29.2,35.1,26.7,36,24,36c-5.2,0-9.6-3.3-11.3-7.9l-6.5,5C9.5,39.6,16.2,44,24,44z"></path>
            <path fill="#1976D2" d="M43.6,20.1H24v8h11.3c-0.8,2.7-2.6,4.9-5.1,6.4v4.2h5.9c3.4-3.2,5.5-7.8,5.5-13.1C44,22.7,43.9,21.4,43.6,20.1z"></path>
        </g>
    </svg>
);


export default function LoginPage() {
  const auth = useAuth();
  const { toast } = useToast();
  const [branchName, setBranchName] = useState('');

  const handleGoogleSignIn = async () => {
    if (!branchName) {
      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
      // This is a temporary check to see if the user might be an admin.
      // A better solution would involve a different sign-in flow for admins.
      // For now, if no branch is entered, we assume it might be an admin.
      console.log("Branch name is empty, proceeding for potential admin sign-in.");
    }

    localStorage.setItem('branchName', branchName);

    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast({
        title: "Signed In",
        description: "You have successfully signed in.",
      });
      // The AuthGuard will handle redirection
    } catch (error: any) {
      // Don't show an error toast if the user simply closes the popup
      if (error.code === 'auth/cancelled-popup-request') {
        console.log('Sign-in cancelled by user.');
        return;
      }

      console.error("Sign-in error", error);
      toast({
        variant: "destructive",
        title: "Sign-in Failed",
        description: error.message || "An unexpected error occurred. Please try again.",
      });
    } finally {
        // Clear the branch name from localStorage after sign-in attempt
        localStorage.removeItem('branchName');
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Church className="h-7 w-7" />
            </div>
          <CardTitle className="text-2xl font-headline">EFCI Data Centre</CardTitle>
          <CardDescription>Sign in to access your dashboard</CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
            <div className="space-y-2">
                <Label htmlFor="branch-name">Branch Name</Label>
                <div className="relative">
                    <Home className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input 
                        id="branch-name" 
                        placeholder="e.g., Headquarters"
                        className="pl-10"
                        value={branchName}
                        onChange={(e) => setBranchName(e.target.value)}
                    />
                </div>
                 <p className="text-xs text-muted-foreground">Admin users can leave this field blank.</p>
            </div>
          <Button onClick={handleGoogleSignIn} className="w-full">
            <GoogleIcon className="mr-2 h-5 w-5" />
            Sign in with Google
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
