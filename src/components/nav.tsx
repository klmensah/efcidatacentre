'use client';

import {
  ArrowLeftRight,
  BookOpenText,
  BookUser,
  CalendarCheck,
  FileText,
  HandCoins,
  Landmark,
  LayoutDashboard,
  DollarSign,
} from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
} from '@/components/ui/sidebar';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: 'Dashboard', icon: <LayoutDashboard /> },
  { href: '/services', label: 'Service Data', icon: <CalendarCheck /> },
  { href: '/sermons', label: 'Sermon Logging', icon: <BookOpenText /> },
  { href: '/income', label: 'Income', icon: <DollarSign /> },
  { href: '/expenditures', label: 'Expenditures', icon: <ArrowLeftRight /> },
  { href: '/contributions', label: 'Monthly Contributions', icon: <Landmark /> },
  { href: '/tithers', label: 'Tither List', icon: <HandCoins /> },
  { href: '/members', label: 'Member Directory', icon: <BookUser /> },
  { href: '/reports', label: 'Reports', icon: <FileText /> },
];

export function Nav() {
  const pathname = usePathname();

  return (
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
  );
}
