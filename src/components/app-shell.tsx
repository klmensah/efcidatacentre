
'use client';
import * as React from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  SidebarSeparator,
  SidebarInput,
  SidebarMenuButton
} from '@/components/ui/sidebar';
import { Nav } from './nav';
import { Church, Briefcase, Shield, Home, LogOut } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/hooks/use-store';
import { Label } from '@/components/ui/label';
import { useAuth, useUser } from '@/firebase';
import { signOut } from 'firebase/auth';
import { Button } from './ui/button';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = React.useState(true);
  const pathname = usePathname();
  const { profile } = useUser();
  const { branchName, setBranchName } = useAppStore();
  const auth = useAuth();
  const userRole = profile?.role;

  React.useEffect(() => {
    const getInitialSidebarState = () => {
      if (typeof window === 'undefined') return true;
      const cookie = document.cookie.split('; ').find(row => row.startsWith('sidebar_state='));
      return cookie ? cookie.split('=')[1] === 'true' : true;
    };
    setSidebarOpen(getInitialSidebarState());
  }, []);

  const handleSignOut = async () => {
    await signOut(auth);
    // User will be redirected to login page by AuthGuard
  };

  return (
    <SidebarProvider key={pathname} defaultOpen={isSidebarOpen} onOpenChange={setSidebarOpen}>
      <Sidebar collapsible="icon" variant="sidebar" className="border-sidebar-border">
        <SidebarHeader>
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Church className="h-5 w-5" />
            </div>
            <span className="font-headline text-lg font-bold text-primary">EFCI Data</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <div className='p-2 flex flex-col gap-2'>
            <Label htmlFor="branch-name" className='text-xs text-muted-foreground'>
              {userRole === 'admin' ? 'Viewing As' : 'Branch Name'}
            </Label>
            <div className='relative'>
              <div className='absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground'>
                {userRole === 'admin' ? <Shield /> : <Home />}
              </div>
              
              <SidebarInput 
                id="branch-name"
                className='pl-8'
                value={userRole === 'admin' ? 'Admin' : branchName}
                onChange={(e) => userRole === 'branch' && setBranchName(e.target.value)}
                readOnly={userRole === 'admin'}
              />
            </div>
          </div>
          <SidebarSeparator />
          <Nav />
        </SidebarContent>
        <SidebarFooter>
            <SidebarMenuButton onClick={handleSignOut} tooltip="Sign Out">
                <LogOut />
                <span>Sign Out</span>
            </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset className="max-w-full overflow-x-hidden p-4 md:p-6">
        <div className="flex items-center gap-2 pb-4 md:hidden">
          <SidebarTrigger />
          <div className="flex items-center gap-2">
             <div className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Church className="h-4 w-4" />
            </div>
            <span className="font-headline text-base font-bold text-primary">EFCI Data</span>
          </div>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}
