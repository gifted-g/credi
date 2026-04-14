'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
import { Header } from '@/components/shared/Header';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

export default function Home() {
  const router = useRouter();
  const { user, isAuthenticated, initializeAuth } = useAuthStore();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    if (isAuthenticated && user) {
      // Redirect to appropriate dashboard based on role
      router.push(`/${user.role}`);
    }
  }, [isAuthenticated, user, router]);

  if (isAuthenticated) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="flex items-center justify-center py-12">
          <div className="text-gray-600">Redirecting...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center space-y-8">
          <div className="space-y-4">
            <h1 className="text-5xl font-bold text-gray-900">Agent360</h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Modern fintech platform for managing agents, customers, and transactions with ease.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/auth/login">
              <Button className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 text-base">
                Sign in
              </Button>
            </Link>
            <Link href="/auth/signup">
              <Button
                variant="outline"
                className="border-gray-300 text-gray-900 px-8 py-3 text-base hover:bg-gray-50"
              >
                Create account
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-16">
            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center text-red-600 font-bold mb-4">
                👥
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Admin Dashboard</h3>
              <p className="text-gray-600 text-sm">
                Manage agents, monitor transactions, and track system health
              </p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center text-red-600 font-bold mb-4">
                💼
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Agent Portal</h3>
              <p className="text-gray-600 text-sm">
                Manage cash position, handle transactions, and reconcile accounts
              </p>
            </div>

            <div className="p-6 border border-gray-200 rounded-lg">
              <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center text-red-600 font-bold mb-4">
                💳
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Customer App</h3>
              <p className="text-gray-600 text-sm">
                View balance, send money, and track transaction history
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-200 bg-gray-50 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center text-gray-600 text-sm">
          © 2024 Agent360. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
