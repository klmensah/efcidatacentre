
'use client';

import {
  ArrowLeftRight,
  BookUser,
  CalendarCheck,
  FileText,
  HandCoins,
  Landmark,
  LayoutDashboard,
  DollarSign,
  UserCog,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUser } from '@/firebase';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard /> },
  { href: '/services', label: 'Service Logging', icon: <CalendarCheck /> },
  { href: '/income', label: 'Income', icon: <DollarSign /> },
  { href: '/expenditures', label: 'Expenditures', icon: <ArrowLeftRight /> },
  { href: '/contributions', label: 'Monthly Contributions', icon: <Landmark /> },
  { href: '/tithers', label: 'Tither List', icon: <HandCoins /> },
  { href: '/members', label: 'Member Directory', icon: <BookUser /> },
  { href: '/reports', label: 'Reports', icon: <FileText /> },
];

const adminNavItems = [
    { href: '/admin/users', label: 'User Management', icon: <Users /> },
    { href: '/admin/approvals', label: 'User Approvals', icon: <UserCheck /> },
]

export function Nav() {
  const pathname = usePathname();
  const { profile, isProfileLoading } = useUser();
  
  if (isProfileLoading) {
    // Do not render anything until the user profile and role are loaded.
    // This prevents race conditions where components might try to render
    // admin-only content before the role is confirmed.
    return null;
  }
  
  const userRole = profile?.role;

  const getIsActive = (href: string) => {
    if (href === '/dashboard') return pathname === '/' || pathname === '/dashboard' || pathname === '/admin';
    return pathname.startsWith(href);
  }

  // Branch users see the standard navigation items
  if (userRole === 'branch') {
    return (
      <SidebarMenu>
        {navItems.map((item) => (
          <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
              asChild
              isActive={getIsActive(item.href)}
              tooltip={item.label}
            >
              <Link href={item.href}>
                {item.icon}
                <span>{item.label}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    );
  }

  // Admin users see a different, consolidated navigation
  if (userRole === 'admin') {
    return (
       <>
        <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={getIsActive('/dashboard')} tooltip={'Dashboard'}>
                    <Link href={'/dashboard'}><LayoutDashboard /><span>Dashboard</span></Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
        </SidebarMenu>
        <SidebarSeparator />
        <SidebarMenu>
            {adminNavItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <SidebarMenuButton
                  asChild
                  isActive={getIsActive(item.href)}
                  tooltip={item.label}
                >
                  <Link href={item.href}>
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
        </SidebarMenu>
        <SidebarSeparator />
         <SidebarMenu>
            <SidebarMenuItem>
                <SidebarMenuButton
                asChild
                isActive={pathname === '/reports'}
                tooltip={'Reports'}
                >
                <Link href={'/reports'}>
                    <FileText />
                    <span>Reports</span>
                </Link>
                </SidebarMenuButton>
            </SidebarMenuItem>
         </SidebarMenu>
      </>
    );
  }

  // Fallback for loading state or other roles
  return null;
}
