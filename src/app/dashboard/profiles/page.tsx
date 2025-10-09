'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';

export default function ProfilesRedirect() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the correct profile page
    router.replace('/dashboard/profile');
  }, [router]);

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto mb-4"></div>
            <p className="text-gray-600">Redirecting to profile page...</p>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
