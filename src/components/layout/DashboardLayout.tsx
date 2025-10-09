'use client';

import React, { useState, useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { 
  FileText, 
  Settings, 
  User, 
  Share2, 
  LogOut, 
  Menu, 
  X,
  ChevronDown,
  Activity
} from 'lucide-react';
import Image from 'next/image';
import { AuthService, UserProfile } from '@/lib/auth';
import { cn } from '@/lib/utils';
import { toast } from 'react-hot-toast';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const navigation = [
  { name: 'Notes', href: '/dashboard/notes', icon: FileText },
  { name: 'API Panel', href: '/dashboard/api', icon: Settings },
  { name: 'API Switch', href: '/dashboard/api-switch', icon: Activity },
  { name: 'Profile', href: '/dashboard/profile', icon: User },
  { name: 'Share History', href: '/dashboard/share-history', icon: Share2 },
];

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const pathname = usePathname();
  const userMenuRef = useRef<HTMLDivElement>(null);

  const handleLogout = () => {
    AuthService.logout();
    toast.success('Logged out successfully');
    setUserMenuOpen(false);
  };

  // Fetch user profile data
  useEffect(() => {
    const fetchUserProfile = async () => {
      try {
        if (AuthService.isAuthenticated()) {
          const response = await AuthService.getUserProfile();
          if (response.success) {
            setUserProfile(response.data);
          }
        }
      } catch (error) {
        console.error('Failed to fetch user profile:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, []);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Generate user initials for fallback avatar
  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-red-100">
      {/* Top Navigation */}
      <nav className="bg-white shadow-lg border-b border-gray-200 fixed top-0 left-0 right-0 z-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 justify-between">
            {/* Logo and Brand */}
            <div className="flex items-center">
              <button
                onClick={() => window.location.href = '/dashboard'}
                className="flex items-center hover:opacity-80 transition-opacity"
              >
                <div className="flex h-8 w-8 items-center justify-center">
                  <Image
                    src="/logo.png"
                    alt="GMAXEPAY Logo"
                    width={32}
                    height={32}
                    className="w-full h-full object-contain"
                    priority
                  />
                </div>
                <span className="ml-2 text-xl font-bold text-gray-900 hidden sm:block">GMAXEPAY</span>
              </button>
            </div>

            {/* Desktop Navigation */}
            <div className="hidden md:flex md:items-center md:space-x-8">
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    className={cn(
                      'flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors',
                      isActive
                        ? 'bg-red-100 text-red-700'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    )}
                  >
                    <item.icon
                      className={cn(
                        'mr-2 h-4 w-4 flex-shrink-0',
                        isActive ? 'text-red-500' : 'text-gray-400'
                      )}
                    />
                    {item.name}
                  </a>
                );
              })}
            </div>

            {/* User Menu */}
            <div className="flex items-center">
              <div className="relative" ref={userMenuRef}>
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center text-sm rounded-full focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                >
                  {loading ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-200 animate-pulse">
                      <div className="h-4 w-4 bg-gray-300 rounded-full"></div>
                    </div>
                  ) : userProfile?.profileImage ? (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full overflow-hidden border-2 border-red-200">
                      <Image
                        src={userProfile.profileImage}
                        alt={`${userProfile.name} profile`}
                        width={32}
                        height={32}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-white text-xs font-semibold">
                      {userProfile?.name ? getUserInitials(userProfile.name) : <User className="h-4 w-4" />}
                    </div>
                  )}
                  <ChevronDown className="ml-1 h-4 w-4 text-gray-400" />
                </button>

                {/* User Dropdown Menu */}
                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5 focus:outline-none">
                    {/* User Info Section */}
                    {userProfile && (
                      <div className="px-4 py-3 border-b border-gray-100">
                        <div className="flex items-center">
                          {userProfile.profileImage ? (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full overflow-hidden border-2 border-red-200">
                              <Image
                                src={userProfile.profileImage}
                                alt={`${userProfile.name} profile`}
                                width={40}
                                height={40}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-white text-sm font-semibold">
                              {getUserInitials(userProfile.name)}
                            </div>
                          )}
                          <div className="ml-3">
                            <p className="text-sm font-medium text-gray-900">{userProfile.name}</p>
                            <p className="text-xs text-gray-500">{userProfile.email}</p>
                            {userProfile.roleName && (
                              <p className="text-xs text-red-600 font-medium">{userProfile.roleName}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Menu Items */}
                    <div className="py-1">
                      <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <LogOut className="mr-3 h-4 w-4" />
                        Logout
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mobile menu button */}
              <button
                type="button"
                className="ml-4 inline-flex items-center justify-center rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-red-500 md:hidden"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              >
                {mobileMenuOpen ? (
                  <X className="block h-6 w-6" />
                ) : (
                  <Menu className="block h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden">
            <div className="space-y-1 px-2 pb-3 pt-2 bg-white border-t border-gray-200">
              {/* Mobile User Info */}
              {userProfile && (
                <div className="px-3 py-3 border-b border-gray-100 mb-2">
                  <div className="flex items-center">
                    {userProfile.profileImage ? (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full overflow-hidden border-2 border-red-200">
                        <Image
                          src={userProfile.profileImage}
                          alt={`${userProfile.name} profile`}
                          width={48}
                          height={48}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-red-600 text-white text-sm font-semibold">
                        {getUserInitials(userProfile.name)}
                      </div>
                    )}
                    <div className="ml-3">
                      <p className="text-base font-medium text-gray-900">{userProfile.name}</p>
                      <p className="text-sm text-gray-500">{userProfile.email}</p>
                      {userProfile.roleName && (
                        <p className="text-sm text-red-600 font-medium">{userProfile.roleName}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
              
              {navigation.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    className={cn(
                      'flex items-center px-3 py-2 text-base font-medium rounded-md transition-colors',
                      isActive
                        ? 'bg-red-100 text-red-700'
                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    )}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <item.icon
                      className={cn(
                        'mr-3 h-5 w-5 flex-shrink-0',
                        isActive ? 'text-red-500' : 'text-gray-400'
                      )}
                    />
                    {item.name}
                  </a>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex items-center w-full px-3 py-2 text-base font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 rounded-md"
              >
                <LogOut className="mr-3 h-5 w-5 flex-shrink-0 text-gray-400" />
                Logout
              </button>
            </div>
          </div>
        )}
      </nav>

      {/* Main content */}
      <main className="flex-1 pt-16">
        <div className="py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
