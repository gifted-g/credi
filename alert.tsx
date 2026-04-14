'use client';

import { useEffect, useState } from 'react';
import { useCustomerStore } from '@/lib/store/customerStore';
import { useAuthStore } from '@/lib/store/authStore';
import { useRouter } from 'next/navigation';
import { AppLayout } from '@/components/shared/AppLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function CustomerProfilePage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { profile, isLoading, fetchProfile, updateProfile, error } = useCustomerStore();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
  });

  useEffect(() => {
    if (user?.role !== 'customer') {
      router.push('/');
      return;
    }
    fetchProfile();
  }, [user, router, fetchProfile]);

  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || '',
        email: profile.email || '',
        phone: profile.phone || '',
      });
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile(formData);
      setIsEditing(false);
    } catch {
      // Error handled by store
    }
  };

  const getKycStatusColor = (status: string) => {
    switch (status) {
      case 'verified':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-orange-100 text-orange-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Profile Settings</h1>
          <p className="text-gray-600 mt-2">Manage your account information</p>
        </div>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-600">Loading profile...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Account Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-gray-600 uppercase">KYC Status</p>
                  <Badge className={`mt-2 ${getKycStatusColor(profile?.kycStatus || '')}`}>
                    {profile?.kycStatus
                      ? profile.kycStatus.charAt(0).toUpperCase() + profile.kycStatus.slice(1)
                      : 'Unknown'}
                  </Badge>
                </div>

                <div>
                  <p className="text-xs text-gray-600 uppercase">Account Created</p>
                  <p className="text-sm font-medium text-gray-900 mt-1">
                    {profile?.createdAt
                      ? new Date(profile.createdAt).toLocaleDateString()
                      : 'N/A'}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-600 uppercase">Account Balance</p>
                  <p className="text-2xl font-bold text-gray-900 mt-1">
                    {profile?.accountBalance.toFixed(2) || '0.00'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Personal Information</CardTitle>
                  {!isEditing && (
                    <Button
                      variant="outline"
                      onClick={() => setIsEditing(true)}
                      className="text-sm border-gray-300"
                    >
                      Edit
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {isEditing ? (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="text-sm font-medium text-gray-700">Full Name</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mt-1"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-700">Email Address</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mt-1"
                        disabled
                      />
                      <p className="text-xs text-gray-600 mt-1">Email cannot be changed</p>
                    </div>

                    <div>
                      <label className="text-sm font-medium text-gray-700">Phone Number</label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg mt-1"
                      />
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button
                        type="submit"
                        disabled={isLoading}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        Save Changes
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setIsEditing(false)}
                        className="border-gray-300"
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-gray-600 uppercase">Full Name</p>
                      <p className="text-sm font-medium text-gray-900 mt-1">{profile?.name}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-600 uppercase">Email Address</p>
                      <p className="text-sm font-medium text-gray-900 mt-1">{profile?.email}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-600 uppercase">Phone Number</p>
                      <p className="text-sm font-medium text-gray-900 mt-1">
                        {profile?.phone || 'Not provided'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
