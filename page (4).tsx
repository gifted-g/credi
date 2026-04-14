'use client';

import { useEffect } from 'react';
import { useAdminStore } from '@/lib/store/adminStore';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/shared/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, TrendingUp, CreditCard, AlertTriangle } from 'lucide-react';

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { metrics, isLoading, fetchMetrics, error } = useAdminStore();

  useEffect(() => {
    if (user?.role !== 'admin') {
      router.push('/');
      return;
    }
    fetchMetrics();
  }, [user, router, fetchMetrics]);

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex items-center justify-center py-12">
          <div className="text-gray-600">Loading...</div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {user?.name}</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-sm font-medium text-gray-600">Total Agents</CardTitle>
              <Users className="w-5 h-5 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{metrics?.totalAgents || 0}</div>
              <p className="text-xs text-gray-500 mt-2">Active agents</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-sm font-medium text-gray-600">Total Customers</CardTitle>
              <Users className="w-5 h-5 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{metrics?.totalCustomers || 0}</div>
              <p className="text-xs text-gray-500 mt-2">Registered customers</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-sm font-medium text-gray-600">Transactions</CardTitle>
              <CreditCard className="w-5 h-5 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {metrics?.totalTransactions || 0}
              </div>
              <p className="text-xs text-gray-500 mt-2">Total processed</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-sm font-medium text-gray-600">System Health</CardTitle>
              <AlertTriangle
                className={`w-5 h-5 ${
                  metrics?.systemHealth === 'healthy' ? 'text-green-600' : 'text-red-600'
                }`}
              />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold capitalize text-gray-900">
                {metrics?.systemHealth || 'N/A'}
              </div>
              <p className="text-xs text-gray-500 mt-2">Current status</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <a
                href="/admin/agents"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <h3 className="font-semibold text-gray-900">Manage Agents</h3>
                <p className="text-sm text-gray-600 mt-1">Create and manage agent accounts</p>
              </a>
              <a
                href="/admin/transactions"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <h3 className="font-semibold text-gray-900">View Transactions</h3>
                <p className="text-sm text-gray-600 mt-1">Monitor all transactions</p>
              </a>
              <a
                href="/admin/reconciliation"
                className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <h3 className="font-semibold text-gray-900">Reconciliation</h3>
                <p className="text-sm text-gray-600 mt-1">Review reconciliation reports</p>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
