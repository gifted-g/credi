'use client';

import { useEffect } from 'react';
import { useAgentStore } from '@/lib/store/agentStore';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/shared/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet, TrendingUp, TrendingDown } from 'lucide-react';

export default function AgentDashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { cashPosition, isLoading, fetchCashPosition, error } = useAgentStore();

  useEffect(() => {
    if (user?.role !== 'agent') {
      router.push('/');
      return;
    }
    fetchCashPosition();
  }, [user, router, fetchCashPosition]);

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
          <p className="text-gray-600 mt-2">Manage your cash and transactions</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="border-l-4 border-l-red-600">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-sm font-medium text-gray-600">Balance</CardTitle>
              <Wallet className="w-5 h-5 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {cashPosition?.currency} {cashPosition?.balance.toFixed(2) || '0.00'}
              </div>
              <p className="text-xs text-gray-500 mt-2">Total available</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-sm font-medium text-gray-600">Available</CardTitle>
              <TrendingUp className="w-5 h-5 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {cashPosition?.available.toFixed(2) || '0.00'}
              </div>
              <p className="text-xs text-gray-500 mt-2">Ready to use</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <CardTitle className="text-sm font-medium text-gray-600">Reserved</CardTitle>
              <TrendingDown className="w-5 h-5 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {cashPosition?.reserved.toFixed(2) || '0.00'}
              </div>
              <p className="text-xs text-gray-500 mt-2">Pending transactions</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button className="bg-red-600 hover:bg-red-700 text-white w-full">Deposit</Button>
              <Button
                variant="outline"
                className="border-gray-300 text-gray-900 w-full hover:bg-gray-50"
              >
                Withdraw
              </Button>
              <Button
                variant="outline"
                className="border-gray-300 text-gray-900 w-full hover:bg-gray-50"
              >
                Transfer
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <p className="text-gray-600">No transactions yet</p>
              <a href="/agent/transactions" className="text-red-600 hover:text-red-700 text-sm mt-2">
                View all transactions
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
