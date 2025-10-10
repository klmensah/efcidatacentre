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
  Shield,
} from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarSeparator,
} from '@/components/ui/sidebar';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: 'Dashboard', icon: <LayoutDashboard /> },
  { href: '/services', label: 'Service Logging', icon: <CalendarCheck /> },
  { href: '/income', label: 'Income', icon: <DollarSign /> },
  { href: '/expenditures', label: 'Expenditures', icon: <ArrowLeftRight /> },
  { href: '/contributions', label: 'Monthly Contributions', icon: <Landmark /> },
  { href: '/tithers', label: 'Tither List', icon: <HandCoins /> },
  { href: '/members', label: 'Member Directory', icon: <BookUser /> },
  { href: '/reports', label: 'Reports', icon: <FileText /> },
];

const adminNavItems = [
    { href: '/admin', label: 'Admin Dashboard', icon: <Shield /> },
]

export function Nav() {
  const pathname = usePathname();

  return (
    <>
    <SidebarMenu>
      {navItems.map((item) => (
        <SidebarMenuItem key={item.href}>
          <SidebarMenuButton
            asChild
            isActive={pathname === item.href}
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
         {adminNavItems.map((item) => (
        <SidebarMenuItem key={item.href}>
            <SidebarMenuButton
                asChild
                isActive={pathname === item.href}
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
    </>
  );
}
