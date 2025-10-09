'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { dashboardApi } from '@/lib/api';
import { 
  FileText, 
  Settings, 
  User, 
  Share2, 
  TrendingUp,
  Users,
  Bell,
  BarChart3,
  PieChart,
  Calendar
} from 'lucide-react';
import Image from 'next/image';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell
} from 'recharts';

interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    roleId: string;
    companyId: string;
  };
  notifications: {
    lastThree: Array<{
      id: number;
      message: string;
      createdAt: string;
      user: {
        name: string;
        email: string;
      };
    }>;
    todayCount: number;
  };
  totals: {
    users: number;
    shareHistory: number;
    apis: number;
    documents: number;
  };
  todayReports: {
    newUsers: number;
    newShareHistory: number;
    newApis: number;
    newDocuments: number;
    newNotifications: number;
    recentShareActivity: Array<{
      id: number;
      email: string;
      recipientName: string;
      noteTitle: string;
      status: string;
      documentsCount: number;
      attributesCount: number;
      createdAt: string;
      sender: {
        name: string;
        email: string;
      };
    }>;
  };
}

export default function DashboardPage() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Check if we have a token
        const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
        if (!token) {
          throw new Error('No authentication token found. Please login first.');
        }
        
        // Get dashboard data using the API service
        const response = await dashboardApi.getAllDashboardData();
        
        if (response.success === true) {
          setDashboardData(response.data);
        } else {
          throw new Error('Failed to load dashboard data');
        }
      } catch (error) {
        console.error('Failed to load dashboard data:', error);
        setError(error instanceof Error ? error.message : 'Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  // Chart data for today's reports
  const todayReportsData = dashboardData ? [
    { name: 'Users', value: dashboardData.todayReports.newUsers, color: '#3B82F6' },
    { name: 'Shares', value: dashboardData.todayReports.newShareHistory, color: '#10B981' },
    { name: 'APIs', value: dashboardData.todayReports.newApis, color: '#F59E0B' },
    { name: 'Documents', value: dashboardData.todayReports.newDocuments, color: '#EF4444' },
    { name: 'Notifications', value: dashboardData.todayReports.newNotifications, color: '#8B5CF6' },
  ] : [];


  // Total distribution data
  const totalDistributionData = dashboardData ? [
    { name: 'Users', value: dashboardData.totals.users, color: '#3B82F6' },
    { name: 'Share History', value: dashboardData.totals.shareHistory, color: '#10B981' },
    { name: 'APIs', value: dashboardData.totals.apis, color: '#F59E0B' },
    { name: 'Documents', value: dashboardData.totals.documents, color: '#EF4444' },
  ] : [];

  const statCards = dashboardData ? [
    {
      name: 'Total Users',
      value: dashboardData.totals.users,
      icon: Users,
      color: 'bg-blue-500',
      change: `+${dashboardData.todayReports.newUsers}`,
      changeType: 'positive' as const,
    },
    {
      name: 'Share History',
      value: dashboardData.totals.shareHistory,
      icon: Share2,
      color: 'bg-green-500',
      change: `+${dashboardData.todayReports.newShareHistory}`,
      changeType: 'positive' as const,
    },
    {
      name: 'APIs',
      value: dashboardData.totals.apis,
      icon: Settings,
      color: 'bg-yellow-500',
      change: `+${dashboardData.todayReports.newApis}`,
      changeType: 'positive' as const,
    },
    {
      name: 'Documents',
      value: dashboardData.totals.documents.toLocaleString(),
      icon: FileText,
      color: 'bg-red-500',
      change: `+${dashboardData.todayReports.newDocuments}`,
      changeType: 'positive' as const,
    },
  ] : [];

  if (isLoading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-red-500"></div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (error && !dashboardData) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center max-w-md">
              <div className="text-red-500 text-4xl mb-4">⚠️</div>
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Dashboard Error</h2>
              <p className="text-gray-600 mb-4">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-2xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold">Welcome to GMAXEPAY Admin</h1>
                <p className="text-red-100 mt-2">
                  Hello, {dashboardData?.user.name || 'Admin'} • Manage your application with ease
                </p>
                <div className="flex items-center mt-3 space-x-4 text-sm">
                  <div className="flex items-center">
                    <Bell className="h-4 w-4 mr-1" />
                    <span>{dashboardData?.notifications.todayCount || 0} notifications today</span>
                  </div>
                  <div className="flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    <span>{new Date().toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
              <div className="hidden md:block">
                <Image
                  src="/logo.png"
                  alt="GMAXEPAY Logo"
                  width={64}
                  height={64}
                  className="w-16 h-16 object-contain"
                  priority
                />
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat) => (
              <div
                key={stat.name}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
              >
                <div className="flex items-center">
                  <div className={`${stat.color} p-3 rounded-lg shadow-md`}>
                    <stat.icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="ml-4 flex-1">
                    <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                    <div className="flex items-baseline">
                      <p className="text-2xl font-semibold text-gray-900">{stat.value}</p>
                      <span
                        className={`ml-2 text-sm font-medium ${
                          stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {stat.change} today
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today's Activity Chart */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <BarChart3 className="h-5 w-5 mr-2 text-blue-500" />
                  Today&apos;s Activity
                </h2>
                <div className="text-sm text-gray-500">
                  {new Date().toLocaleDateString()}
                </div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={todayReportsData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="name" 
                    tick={{ fontSize: 12 }}
                    stroke="#6b7280"
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }}
                    stroke="#6b7280"
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                  <Bar 
                    dataKey="value" 
                    radius={[4, 4, 0, 0]}
                  >
                    {todayReportsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Recent Share Activity Summary */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <TrendingUp className="h-5 w-5 mr-2 text-green-500" />
                  Share Activity Summary
                </h2>
                <div className="text-sm text-gray-500">Today&apos;s activity</div>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center">
                    <Share2 className="h-6 w-6 text-blue-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">Total Shares Today</p>
                      <p className="text-sm text-gray-600">Active sharing activity</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-blue-600">
                    {dashboardData?.todayReports.newShareHistory || 0}
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-green-50 rounded-lg">
                  <div className="flex items-center">
                    <FileText className="h-6 w-6 text-green-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">Documents Shared</p>
                      <p className="text-sm text-gray-600">Total documents in shares</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-green-600">
                    {dashboardData?.todayReports.newDocuments || 0}
                  </div>
                </div>
                <div className="flex items-center justify-between p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center">
                    <Bell className="h-6 w-6 text-purple-600 mr-3" />
                    <div>
                      <p className="font-medium text-gray-900">Notifications Sent</p>
                      <p className="text-sm text-gray-600">System notifications</p>
                    </div>
                  </div>
                  <div className="text-2xl font-bold text-purple-600">
                    {dashboardData?.todayReports.newNotifications || 0}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Distribution Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                <PieChart className="h-5 w-5 mr-2 text-purple-500" />
                Total Distribution
              </h2>
              <div className="text-sm text-gray-500">Overall statistics</div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ResponsiveContainer width="100%" height={300}>
                <RechartsPieChart>
                  <Pie
                    data={totalDistributionData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(props: any) => `${props.name} ${Math.round(props.percent * 100)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {totalDistributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e5e7eb',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                    }}
                  />
                </RechartsPieChart>
              </ResponsiveContainer>
              <div className="space-y-4">
                {totalDistributionData.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <div 
                        className="w-4 h-4 rounded-full mr-3"
                        style={{ backgroundColor: item.color }}
                      ></div>
                      <span className="font-medium text-gray-900">{item.name}</span>
                    </div>
                    <span className="text-lg font-semibold text-gray-700">
                      {item.value.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <button
                onClick={() => router.push('/dashboard/notes')}
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <FileText className="h-8 w-8 text-red-500 mr-3" />
                <div className="text-left">
                  <p className="font-medium text-gray-900">Manage Notes</p>
                  <p className="text-sm text-gray-500">View and edit notes</p>
                </div>
              </button>
              
              <button
                onClick={() => router.push('/dashboard/api')}
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Settings className="h-8 w-8 text-blue-500 mr-3" />
                <div className="text-left">
                  <p className="font-medium text-gray-900">API Panel</p>
                  <p className="text-sm text-gray-500">Manage API settings</p>
                </div>
              </button>
              
              <button
                onClick={() => router.push('/dashboard/profile')}
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <User className="h-8 w-8 text-green-500 mr-3" />
                <div className="text-left">
                  <p className="font-medium text-gray-900">Profile</p>
                  <p className="text-sm text-gray-500">Update your profile</p>
                </div>
              </button>
              
              <button
                onClick={() => router.push('/dashboard/share-history')}
                className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Share2 className="h-8 w-8 text-purple-500 mr-3" />
                <div className="text-left">
                  <p className="font-medium text-gray-900">Share History</p>
                  <p className="text-sm text-gray-500">View sharing activity</p>
                </div>
              </button>
            </div>
          </div>

          {/* Notifications and Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Recent Notifications */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <Bell className="h-5 w-5 mr-2 text-yellow-500" />
                  Recent Notifications
                </h2>
                <span className="text-sm text-gray-500">
                  {dashboardData?.notifications.todayCount || 0} today
                </span>
              </div>
              <div className="space-y-3">
                {dashboardData?.notifications.lastThree.map((notification) => (
                  <div key={notification.id} className="flex items-start p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex-shrink-0 mt-1">
                      <div className="h-2 w-2 rounded-full bg-green-500"></div>
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-medium text-gray-900">{notification.message}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(notification.createdAt).toLocaleTimeString()} • {notification.user.name}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Share Activity */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center">
                  <Share2 className="h-5 w-5 mr-2 text-green-500" />
                  Recent Share Activity
                </h2>
                <span className="text-sm text-gray-500">
                  {dashboardData?.todayReports.newShareHistory || 0} today
                </span>
              </div>
              <div className="space-y-3">
                {dashboardData?.todayReports.recentShareActivity.map((activity) => (
                  <div key={activity.id} className="flex items-center p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className="flex-shrink-0">
                      <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
                        <Share2 className="h-4 w-4 text-green-600" />
                      </div>
                    </div>
                    <div className="ml-3 flex-1">
                      <p className="text-sm font-medium text-gray-900">
                        Shared &quot;{activity.noteTitle}&quot; with {activity.recipientName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(activity.createdAt).toLocaleTimeString()} • {activity.documentsCount} docs • {activity.attributesCount} attributes
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      <span className={`px-2 py-1 text-xs rounded-full ${
                        activity.status === 'sent' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {activity.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
