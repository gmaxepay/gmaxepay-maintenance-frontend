'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { AuthService } from '@/lib/auth';
import { ButtonLoader } from '@/components/ui/Loader';
import { toast } from 'react-hot-toast';
import Link from 'next/link';
import secureLocalStorage from 'react-secure-storage';

export default function Setup2FAPage() {
  const [token, setToken] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [qrCode, setQrCode] = useState<string>('');
  const router = useRouter();

  useEffect(() => {
    const dataToken = localStorage.getItem('dataToken');
    if (!dataToken) {
      router.push('/login');
    }
    
    // Get QR code from localStorage if available
    const storedQrCode = localStorage.getItem('qrCode');
    if (storedQrCode) {
      setQrCode(storedQrCode);
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (token.length !== 6) {
      toast.error('Please enter a valid 6-digit code');
      return;
    }

    setIsLoading(true);

    try {
      const dataToken = localStorage.getItem('dataToken');
      if (!dataToken) {
        toast.error('Invalid setup token');
        router.push('/login');
        return;
      }

      const response = await AuthService.verify2FA({
        token,
        dataToken,
      });

      if (response.success) {
        const { data } = response;
        
        if (data.accessToken) {
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken || '');
          localStorage.removeItem('qrCode'); // Clean up QR code
          
          // Store user data in secure storage if available
          if (data.user) {
            secureLocalStorage.setItem('user', JSON.stringify(data.user));
          }
          
          router.push('/dashboard');
          toast.success('2FA setup successful!');
        }
      }
    } catch (error) {
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || '2FA setup failed');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setToken(value);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-500 via-red-600 to-red-700 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/20"></div>
      
      <div className="relative w-full max-w-md">
        {/* Background decoration */}
        <div className="absolute -inset-4 bg-gradient-to-r from-red-400 to-red-600 rounded-3xl blur-xl opacity-75"></div>
        
        <div className="relative bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8 border border-white/20">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Setup 2FA</h1>
            <p className="text-gray-600">Set up two-factor authentication for your account</p>
          </div>

          {/* QR Code Display */}
          {qrCode ? (
            <div className="bg-white border border-gray-200 rounded-lg p-6 mb-6 text-center">
              <h3 className="font-medium text-gray-900 mb-4">Scan QR Code</h3>
              <div className="flex justify-center mb-4">
                <img 
                  src={qrCode} 
                  alt="2FA QR Code" 
                  className="w-48 h-48 border border-gray-300 rounded-lg"
                />
              </div>
              <p className="text-sm text-gray-600">
                Scan this QR code with your authenticator app
              </p>
            </div>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-center">
              <h3 className="font-medium text-yellow-800 mb-2">QR Code Not Available</h3>
              <p className="text-sm text-yellow-700">
                Please contact your administrator to get the QR code for 2FA setup.
              </p>
            </div>
          )}


          {/* 2FA Setup Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Token Field */}
            <div>
              <label htmlFor="token" className="block text-sm font-medium text-gray-700 mb-2">
                Verification Code
              </label>
              <input
                id="token"
                type="text"
                required
                value={token}
                onChange={handleInputChange}
                className="w-full text-center text-2xl font-mono tracking-widest py-3 px-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent transition-colors"
                placeholder=""
                maxLength={6}
              />
              <p className="text-sm text-gray-500 mt-2 text-center">
                Enter the 6-digit code from your authenticator app
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || token.length !== 6}
              className="w-full bg-gradient-to-r from-red-500 to-red-600 text-white py-3 px-4 rounded-lg font-medium hover:from-red-600 hover:to-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <ButtonLoader />
                  Setting up...
                </>
              ) : (
                'Complete Setup'
              )}
            </button>
          </form>

          {/* Back to Login */}
          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex items-center text-sm text-red-600 hover:text-red-700 font-medium"
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
