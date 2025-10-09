'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { apiSwitchApi } from '@/lib/api';
import { toast } from 'react-hot-toast';
import { 
  Globe,
  RefreshCw,
  Search
} from 'lucide-react';

interface ApiManagement {
  apiName: string;
  isDeleted: boolean;
}

interface ApiSwitch {
  id: number;
  apiManagementId: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  ApiManagement: ApiManagement;
}


export default function ApiSwitchPage() {
  const [apiSwitches, setApiSwitches] = useState<ApiSwitch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [switchingApi, setSwitchingApi] = useState<{ [key: number]: boolean }>({});
  const [searchTerm, setSearchTerm] = useState('');

  // Load API switches and active API
  const loadApiSwitches = async (searchTerm?: string) => {
    try {
      setIsLoading(true);
      const switchesResponse = await apiSwitchApi.getAll({ customSearch: searchTerm || '' });
      
      if (switchesResponse.success) {
        // Extract items from the response data
        const apiData = switchesResponse.data?.items || [];
        setApiSwitches(apiData);
      } else {
        toast.error(switchesResponse.message || 'Failed to load API switches');
        setApiSwitches([]);
      }
    } catch (err) {
      console.error('API Switch Error:', err);
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to load API switches');
      setApiSwitches([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApiSwitches();
  }, []);

  // Handle API switch
  const handleApiSwitch = async (selectedApi: ApiSwitch) => {
    try {
      setSwitchingApi(prev => ({ ...prev, [selectedApi.id]: true }));
      
      // If the API is currently active, deactivate it
      if (selectedApi.isActive) {
        const response = await apiSwitchApi.updateStatus(selectedApi.id, false);
        if (response.success) {
          toast.success(response.message || `${selectedApi.ApiManagement.apiName} deactivated successfully`);
        } else {
          toast.error(response.message || 'Failed to deactivate API');
        }
      } else {
        // If the API is inactive, activate it (this will automatically deactivate others)
        const response = await apiSwitchApi.updateStatus(selectedApi.id, true);
        if (response.success) {
          toast.success(response.message || `${selectedApi.ApiManagement.apiName} activated successfully`);
        } else {
          toast.error(response.message || 'Failed to activate API');
        }
      }
      
      loadApiSwitches();
    } catch (err) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to switch API');
    } finally {
      setSwitchingApi(prev => ({ ...prev, [selectedApi.id]: false }));
    }
  };

  // Handle search
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadApiSwitches(searchTerm);
  };

  // Use the API switches directly since search is now server-side
  const filteredApiSwitches = Array.isArray(apiSwitches) ? apiSwitches : [];

  // Format date
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">API Switch</h1>
              <p className="text-gray-600 mt-1">Manage which API is currently active for your application</p>
            </div>
          </div>


          {/* Search and API Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">All Available APIs</h2>
              
              {/* Search */}
              <form onSubmit={handleSearch} className="flex items-center space-x-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by API name..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-medium"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    loadApiSwitches('');
                  }}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </form>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      API Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Active
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {isLoading ? (
                    // Loading skeleton
                    Array.from({ length: 3 }).map((_, index) => (
                      <tr key={index} className="animate-pulse">
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-6 bg-gray-200 rounded-full w-11"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                        </td>
                      </tr>
                    ))
                  ) : filteredApiSwitches.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-12 text-center">
                        <div className="text-gray-500">
                          <Globe className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                          <p className="text-lg font-medium">No APIs found</p>
                          <p className="text-sm">
                            {searchTerm ? 'Try adjusting your search terms' : 'No APIs available'}
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    filteredApiSwitches.map((api) => (
                      <tr key={api.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <Globe className="h-5 w-5 text-blue-500 mr-3" />
                            <div>
                              <div className="text-sm font-medium text-gray-900">{api.ApiManagement.apiName}</div>
                              <div className="text-sm text-gray-500">ID: {api.apiManagementId}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleApiSwitch(api)}
                            disabled={switchingApi[api.id]}
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                              api.isActive ? 'bg-red-600' : 'bg-gray-200'
                            }`}
                            title={api.isActive ? 'Click to deactivate' : 'Click to activate'}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                api.isActive ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                            {switchingApi[api.id] && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin"></div>
                              </div>
                            )}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {formatDate(api.createdAt)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}