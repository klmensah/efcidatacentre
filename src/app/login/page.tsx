
'use client';

import { useAuth } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import Image from 'next/image';

export default function LoginPage() {
  const auth = useAuth();
  const { toast } = useToast();

  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');

  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [signUpBranch, setSignUpBranch] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('signin');

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      await signInWithEmailAndPassword(auth, signInEmail, signInPassword);
      toast({
        title: "Signed In",
        description: "You have successfully signed in.",
      });
      // AuthGuard will redirect
    } catch (error: any) {
      console.error("Sign-in error", error);
      toast({
        variant: "destructive",
        title: "Sign-in Failed",
        description: error.message || "An unexpected error occurred. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Temporarily store branch and display name for use after user creation
    localStorage.setItem('branchName', signUpBranch);
    localStorage.setItem('displayName', signUpName);

    try {
      const userCredential = await createUserWithEmailAndPassword(auth, signUpEmail, signUpPassword);
      
      // Update the new user's profile with their display name
      await updateProfile(userCredential.user, {
        displayName: signUpName,
      });

      toast({
        title: "Sign Up Successful",
        description: "Your account has been created and is pending approval.",
      });
      // The AuthGuard will handle redirection after the user object is processed
    } catch (error: any) {
      console.error("Sign-up error", error);
      // Clear storage on failure
      localStorage.removeItem('branchName');
      localStorage.removeItem('displayName');
      toast({
        variant: "destructive",
        title: "Sign-up Failed",
        description: error.message || "An unexpected error occurred. Please try again.",
      });
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
            <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Image src="/logo.png" width={28} height={28} alt="EFCI Logo" />
            </div>
          <CardTitle className="text-2xl font-headline">EFCI Data Centre</CardTitle>
          <CardDescription>Sign in or create an account</CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="signin">Sign In</TabsTrigger>
                    <TabsTrigger value="signup">Sign Up</TabsTrigger>
                </TabsList>
                <TabsContent value="signin">
                    <form onSubmit={handleSignIn} className="space-y-4 pt-4">
                        <div className="space-y-2">
                            <Label htmlFor="signin-email">Email</Label>
                            <Input 
                                id="signin-email" 
                                type="email"
                                placeholder="john@example.com"
                                value={signInEmail}
                                onChange={(e) => setSignInEmail(e.target.value)}
                                required
                            />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="signin-password">Password</Label>
                            <Input 
                                id="signin-password"
                                type="password" 
                                placeholder="••••••••"
                                value={signInPassword}
                                onChange={(e) => setSignInPassword(e.target.value)}
                                required
                            />
                        </div>
                        <Button type="submit" className="w-full" disabled={isLoading && activeTab === 'signin'}>
                            {isLoading && activeTab === 'signin' ? 'Signing In...' : 'Sign In'}
                        </Button>
                    </form>
                </TabsContent>
                <TabsContent value="signup">
                    <form onSubmit={handleSignUp} className="space-y-4 pt-4">
                        <div className="space-y-2">
                            <Label htmlFor="signup-name">Full Name</Label>
                            <Input 
                                id="signup-name" 
                                placeholder="John Doe"
                                value={signUpName}
                                onChange={(e) => setSignUpName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="signup-email">Email</Label>
                            <Input 
                                id="signup-email" 
                                type="email"
                                placeholder="john@example.com"
                                value={signUpEmail}
                                onChange={(e) => setSignUpEmail(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="signup-password">Password</Label>
                            <Input 
                                id="signup-password"
                                type="password" 
                                placeholder="••••••••"
                                value={signUpPassword}
                                onChange={(e) => setSignUpPassword(e.target.value)}
                                required
                            />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="signup-branch">Branch Name</Label>
                            <Input 
                                id="signup-branch" 
                                placeholder="e.g., Headquarters"
                                value={signUpBranch}
                                onChange={(e) => setSignUpBranch(e.target.value)}
                                required
                            />
                             <p className="text-xs text-muted-foreground">To create an admin account, sign up with the designated admin email and enter 'Admin' as the branch name.</p>
                        </div>
                        <Button type="submit" className="w-full" disabled={isLoading && activeTab === 'signup'}>
                             {isLoading && activeTab === 'signup' ? 'Creating Account...' : 'Sign Up'}
                        </Button>
                    </form>
                </TabsContent>
            </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
