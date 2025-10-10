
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
} from '@/components/ui/sidebar';
import { Nav } from './nav';
import { Church, Briefcase, Shield, Home } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/hooks/use-store';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = React.useState(true);
  const pathname = usePathname();
  const { userRole, setUserRole, branchName, setBranchName } = useAppStore();

  React.useEffect(() => {
    const getInitialSidebarState = () => {
      if (typeof window === 'undefined') return true;
      const cookie = document.cookie.split('; ').find(row => row.startsWith('sidebar_state='));
      return cookie ? cookie.split('=')[1] === 'true' : true;
    };
    setSidebarOpen(getInitialSidebarState());
  }, []);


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
            <Label htmlFor="branch-name" className='text-xs text-muted-foreground'>Branch Name</Label>
            <div className='relative'>
              <Home className='absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground' />
              <SidebarInput 
                id="branch-name"
                className='pl-8'
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
              />
            </div>
          </div>
          <SidebarSeparator />
          <Nav />
        </SidebarContent>
        <SidebarFooter>
          <div className="flex items-center gap-3 rounded-lg bg-sidebar-accent p-3 text-sidebar-accent-foreground">
            {userRole === 'admin' ? <Shield className="h-5 w-5" /> : <Briefcase className="h-5 w-5" />}
            <div className="flex-1 space-y-1">
                <Label htmlFor="role-switcher" className="text-sm font-medium">
                {userRole === 'admin' ? 'Admin View' : 'Branch View'}
                </Label>
                <p className="text-xs opacity-70">Toggle user role</p>
            </div>
            <Switch
              id="role-switcher"
              checked={userRole === 'admin'}
              onCheckedChange={(checked) => setUserRole(checked ? 'admin' : 'branch')}
              aria-label="Toggle user role"
            />
          </div>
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
