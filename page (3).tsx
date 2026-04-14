'use client';

import { useEffect, useState } from 'react';
import { useAdminStore } from '@/lib/store/adminStore';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/shared/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users } from 'lucide-react';

export default function AdminAgentsPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { agents, isLoading, fetchAgents, pagination, error } = useAdminStore();
  const [showNewAgentForm, setShowNewAgentForm] = useState(false);

  useEffect(() => {
    if (user?.role !== 'admin') {
      router.push('/');
      return;
    }
    fetchAgents();
  }, [user, router, fetchAgents]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'suspended':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Agents</h1>
            <p className="text-gray-600 mt-2">Manage agent accounts and permissions</p>
          </div>
          <Button
            className="bg-red-600 hover:bg-red-700 text-white"
            onClick={() => setShowNewAgentForm(!showNewAgentForm)}
          >
            + Add Agent
          </Button>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {showNewAgentForm && (
          <Card>
            <CardHeader>
              <CardTitle>Add New Agent</CardTitle>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Name</label>
                    <input
                      type="text"
                      placeholder="Agent name"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-700">Email</label>
                    <input
                      type="email"
                      placeholder="agent@example.com"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg mt-1"
                    />
                  </div>
                </div>
                <div className="flex gap-2 pt-4">
                  <Button className="bg-red-600 hover:bg-red-700 text-white">Create Agent</Button>
                  <Button
                    variant="outline"
                    onClick={() => setShowNewAgentForm(false)}
                    className="border-gray-300"
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle>Agent List</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-gray-600">Loading agents...</div>
            ) : agents.length > 0 ? (
              <div className="space-y-4">
                {agents.map((agent) => (
                  <div
                    key={agent.id}
                    className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-gray-900">{agent.name}</h3>
                        <p className="text-sm text-gray-600 mt-1">{agent.email}</p>
                        <div className="flex items-center gap-2 mt-3">
                          <Badge className={getStatusColor(agent.status)}>
                            {agent.status.charAt(0).toUpperCase() + agent.status.slice(1)}
                          </Badge>
                          <span className="text-xs text-gray-600">
                            Created {new Date(agent.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">Balance</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {agent.cashBalance.toFixed(2)}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">
                          {agent.totalTransactions} transactions
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4 pt-4 border-t border-gray-200">
                      <Button variant="outline" className="text-sm border-gray-300">
                        Edit
                      </Button>
                      <Button variant="outline" className="text-sm border-gray-300">
                        View Details
                      </Button>
                      <Button
                        variant="outline"
                        className="text-sm border-red-200 text-red-600 hover:bg-red-50"
                      >
                        Deactivate
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-600">No agents found</div>
            )}

            {pagination.total > 0 && (
              <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
                <span>
                  Page {pagination.page} of {Math.ceil(pagination.total / pagination.limit)}
                </span>
                <span>{pagination.total} total agents</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
