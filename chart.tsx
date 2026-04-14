'use client';

import { useAuthStore } from '@/lib/store/authStore';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  TrendingUp,
  FileText,
  Wallet,
  History,
  Settings,
} from 'lucide-react';

const navConfig = {
  admin: [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
    { name: 'Agents', href: '/admin/agents', icon: Users },
    { name: 'Transactions', href: '/admin/transactions', icon: History },
    { name: 'Reconciliation', href: '/admin/reconciliation', icon: FileText },
    { name: 'Reports', href: '/admin/reports', icon: TrendingUp },
  ],
  agent: [
    { name: 'Dashboard', href: '/agent', icon: LayoutDashboard },
    { name: 'Cash Position', href: '/agent/cash', icon: Wallet },
    { name: 'Transactions', href: '/agent/transactions', icon: History },
    { name: 'Reconciliation', href: '/agent/reconciliation', icon: FileText },
  ],
  customer: [
    { name: 'Dashboard', href: '/customer', icon: LayoutDashboard },
    { name: 'Transactions', href: '/customer/transactions', icon: History },
    { name: 'Profile', href: '/customer/profile', icon: Settings },
  ],
};

export function Navigation() {
  const { user } = useAuthStore();
  const pathname = usePathname();

  if (!user) return null;

  const navItems = navConfig[user.role as keyof typeof navConfig] || [];

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3 py-4 text-sm font-medium border-b-2 transition-colors ${
                  isActive
                    ? 'border-red-600 text-red-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.name}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
