'use client';

import { useEffect } from 'react';
import { useCustomerStore } from '@/lib/store/customerStore';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/shared/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wallet, CheckCircle, Clock } from 'lucide-react';

export default function CustomerDashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { profile, transactions, isLoading, fetchProfile, fetchTransactions, error } =
    useCustomerStore();

  useEffect(() => {
    if (user?.role !== 'customer') {
      router.push('/');
      return;
    }
    fetchProfile();
    fetchTransactions();
  }, [user, router, fetchProfile, fetchTransactions]);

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
          <p className="text-gray-600 mt-2">Welcome back, {profile?.name}</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <Card className="border-l-4 border-l-red-600 bg-gradient-to-r from-white to-red-50">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle className="text-sm font-medium text-gray-600">Account Balance</CardTitle>
              <div className="text-3xl font-bold text-gray-900 mt-2">
                {profile?.accountBalance.toFixed(2) || '0.00'}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                KYC Status:{' '}
                <span className="font-semibold text-gray-700 capitalize">{profile?.kycStatus}</span>
              </p>
            </div>
            <Wallet className="w-12 h-12 text-red-600 opacity-20" />
          </CardHeader>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Button className="bg-red-600 hover:bg-red-700 text-white w-full py-6 text-base">
            Send Money
          </Button>
          <Button
            variant="outline"
            className="border-gray-300 text-gray-900 w-full py-6 text-base hover:bg-gray-50"
          >
            Receive
          </Button>
          <Button
            variant="outline"
            className="border-gray-300 text-gray-900 w-full py-6 text-base hover:bg-gray-50"
          >
            Request
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {transactions && transactions.length > 0 ? (
              <div className="space-y-4">
                {transactions.slice(0, 5).map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                        {transaction.status === 'completed' ? (
                          <CheckCircle className="w-5 h-5 text-green-600" />
                        ) : (
                          <Clock className="w-5 h-5 text-orange-600" />
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 capitalize">{transaction.type}</p>
                        <p className="text-sm text-gray-600">{transaction.description}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">
                        {transaction.type === 'deposit' || transaction.type === 'transfer'
                          ? '+'
                          : '-'}
                        {transaction.amount.toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">{transaction.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-600">No transactions yet</p>
                <a href="/customer/transactions" className="text-red-600 hover:text-red-700 text-sm mt-2">
                  View all transactions
                </a>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
