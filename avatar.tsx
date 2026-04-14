'use client';

import { useEffect } from 'react';
import { useCustomerStore } from '@/lib/store/customerStore';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/shared/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, Clock, XCircle } from 'lucide-react';

export default function CustomerTransactionsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { transactions, isLoading, fetchTransactions, pagination, error } = useCustomerStore();

  useEffect(() => {
    if (user?.role !== 'customer') {
      router.push('/');
      return;
    }
    fetchTransactions();
  }, [user, router, fetchTransactions]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-orange-600" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
          <p className="text-gray-600 mt-2">Your complete transaction history</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-600">Loading transactions...</div>
            ) : transactions.length > 0 ? (
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                        {getStatusIcon(transaction.status)}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 capitalize">{transaction.type}</p>
                        <p className="text-sm text-gray-600">{transaction.description}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(transaction.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-semibold text-lg ${
                          transaction.type === 'deposit' || transaction.type === 'transfer'
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {transaction.type === 'deposit' || transaction.type === 'transfer'
                          ? '+'
                          : '-'}
                        {transaction.amount.toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-600 capitalize mt-1">
                        Balance: {transaction.balance.toFixed(2)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-600">No transactions found</div>
            )}

            {pagination.total > 0 && (
              <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
                <span>
                  Page {pagination.page} of {Math.ceil(pagination.total / pagination.limit)}
                </span>
                <span>{pagination.total} total transactions</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
