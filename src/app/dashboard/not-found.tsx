'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { Home, ArrowLeft, Search } from 'lucide-react';

export default function DashboardNotFound() {
  const router = useRouter();

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="text-center max-w-md mx-auto">
            {/* 404 Icon */}
            <div className="mb-8">
              <div className="mx-auto h-24 w-24 bg-gradient-to-br from-red-100 to-red-200 rounded-full flex items-center justify-center">
                <Search className="h-12 w-12 text-red-500" />
              </div>
            </div>

            {/* Error Message */}
            <div className="mb-8">
              <h1 className="text-6xl font-bold text-gray-900 mb-4">404</h1>
              <h2 className="text-2xl font-semibold text-gray-700 mb-2">Page Not Found</h2>
              <p className="text-gray-500">
                The page you&apos;re looking for doesn&apos;t exist or has been moved.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-4">
              <button
                onClick={() => router.push('/dashboard')}
                className="w-full flex items-center justify-center px-6 py-3 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors"
              >
                <Home className="h-5 w-5 mr-2" />
                Go to Dashboard
              </button>
              
              <button
                onClick={() => router.back()}
                className="w-full flex items-center justify-center px-6 py-3 text-gray-600 hover:text-gray-900 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <ArrowLeft className="h-5 w-5 mr-2" />
                Go Back
              </button>
            </div>

            {/* Help Text */}
            
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
