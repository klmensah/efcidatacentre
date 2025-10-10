
'use client';
import * as React from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { Nav } from './nav';
import { Church } from 'lucide-react';
import { usePathname } from 'next/navigation';

export function AppShell({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setSidebarOpen] = React.useState(true);
  const pathname = usePathname();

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
          <Nav />
        </SidebarContent>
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
