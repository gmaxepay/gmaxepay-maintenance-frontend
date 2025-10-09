'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { apiManagementApi } from '@/lib/api';
import { toast } from 'react-hot-toast';
import { 
  Plus, 
  Search, 
  Edit, 
  Eye, 
  EyeOff,
  Globe,
  Mail,
  X,
  Save,
  RefreshCw
} from 'lucide-react';

interface ApiManagement {
  id: number;
  apiName: string;
  limit: number;
  currentUsage: number;
  email: string;
  thirdPartyKey: string;
  apiUrl: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ApiManagementResponse {
  success: boolean;
  message: string;
  data: {
    items: ApiManagement[];
  };
}

interface CreateApiData {
  apiName: string;
  limit: number;
  email: string;
  thirdPartyKey: string;
  apiUrl: string;
}

export default function ApiManagementPage() {
  const [apiEntries, setApiEntries] = useState<ApiManagement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingApi, setEditingApi] = useState<ApiManagement | null>(null);
  const [showKeys, setShowKeys] = useState<{ [key: number]: boolean }>({});
  const [togglingApi, setTogglingApi] = useState<{ [key: number]: boolean }>({});
  const [showKeysInPopup, setShowKeysInPopup] = useState<{ [key: number]: boolean }>({});

  // Form states
  const [createForm, setCreateForm] = useState<CreateApiData>({
    apiName: '',
    limit: 0,
    email: '',
    thirdPartyKey: '',
    apiUrl: ''
  });

  const [editForm, setEditForm] = useState<Partial<CreateApiData & { currentUsage: number }>>({});

  // Load API entries
  const loadApiEntries = async (search = '') => {
    try {
      setIsLoading(true);
      const response: ApiManagementResponse = await apiManagementApi.getAll({
        customSearch: search
      });
      
      if (response.success) {
        setApiEntries(response.data.items);
      } else {
        toast.error(response.message || 'Failed to load API entries');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || 'Failed to load API entries');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadApiEntries();
  }, []);

  // Handle search
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadApiEntries(searchTerm);
  };

  // Handle create
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await apiManagementApi.create(createForm);
      if (response.success) {
        toast.success('API entry created successfully');
        setShowCreateModal(false);
        setCreateForm({
          apiName: '',
          limit: 0,
          email: '',
          thirdPartyKey: '',
          apiUrl: ''
        });
        loadApiEntries(searchTerm);
      } else {
        toast.error(response.message || 'Failed to create API entry');
      }
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error.response?.data?.message || 'Failed to create API entry');
    }
  };

  // Handle edit
  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApi) return;
    
    try {
      const response = await apiManagementApi.update(editingApi.id, editForm);
      if (response.success) {
        toast.success('API entry updated successfully');
        setShowEditModal(false);
        setEditingApi(null);
        setEditForm({});
        loadApiEntries(searchTerm);
      } else {
        toast.error(response.message || 'Failed to update API entry');
      }
    } catch (err) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to update API entry');
    }
  };


  // Handle toggle delete status
  const handleToggleDelete = async (api: ApiManagement) => {
    try {
      setTogglingApi(prev => ({ ...prev, [api.id]: true }));
      const response = await apiManagementApi.update(api.id, { isDeleted: !api.isDeleted });
      if (response.success) {
        toast.success(response.message || 'API entry updated successfully');
        loadApiEntries(searchTerm);
      } else {
        toast.error(response.message || 'Failed to update API entry status');
      }
    } catch (err) {
      const axiosError = err as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to update API entry status');
    } finally {
      setTogglingApi(prev => ({ ...prev, [api.id]: false }));
    }
  };

  // Open edit modal
  const openEditModal = (api: ApiManagement) => {
    setEditingApi(api);
    setEditForm({
      apiName: api.apiName,
      limit: api.limit,
      email: api.email,
      thirdPartyKey: api.thirdPartyKey,
      apiUrl: api.apiUrl,
      currentUsage: api.currentUsage
    });
    setShowEditModal(true);
  };

  // Toggle key visibility
  const toggleKeyVisibility = (id: number) => {
    setShowKeys(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
    // Initialize popup key visibility state when opening popup
    if (!showKeys[id]) {
      setShowKeysInPopup(prev => ({
        ...prev,
        [id]: false
      }));
    }
  };


  // Get usage percentage
  const getUsagePercentage = (current: number, limit: number) => {
    if (limit === 0) return 0;
    return Math.min((current / limit) * 100, 100);
  };

  // Get usage color
  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-yellow-500';
    return 'bg-green-500';
  };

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
              <h1 className="text-3xl font-bold text-gray-900">API Management</h1>
              <p className="text-gray-600 mt-1">Manage your API endpoints, keys, and usage limits</p>
            </div>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Plus className="h-5 w-5 mr-2" />
              API
            </button>
          </div>

          {/* Search and Filters */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <form onSubmit={handleSearch} className="flex items-center space-x-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by API name or email..."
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
                  loadApiEntries('');
                }}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* API Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      API Details
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Usage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Contact
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Delete
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {isLoading ? (
                    // Loading skeleton
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={index} className="animate-pulse">
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-20"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-32"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-6 bg-gray-200 rounded-full w-11"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-4 bg-gray-200 rounded w-24"></div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="h-8 bg-gray-200 rounded w-20"></div>
                        </td>
                      </tr>
                    ))
                  ) : apiEntries.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <div className="text-gray-500">
                          <Globe className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                          <p className="text-lg font-medium">No API entries found</p>
                          <p className="text-sm">Create your first API entry to get started</p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    apiEntries.map((api) => (
                      <tr key={api.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <div className="flex items-center">
                              <Globe className="h-5 w-5 text-blue-500 mr-2" />
                              <div className="text-sm font-medium text-gray-900">{api.apiName}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <div className="flex-1">
                              <div className="flex justify-between text-sm">
                                <span className="text-gray-900">{api.currentUsage.toLocaleString()}</span>
                                <span className="text-gray-500">/ {api.limit === 0 ? '∞' : api.limit.toLocaleString()}</span>
                              </div>
                              {api.limit > 0 && (
                                <div className="w-full bg-gray-200 rounded-full h-2 mt-1">
                                  <div
                                    className={`h-2 rounded-full ${getUsageColor(getUsagePercentage(api.currentUsage, api.limit))}`}
                                    style={{ width: `${getUsagePercentage(api.currentUsage, api.limit)}%` }}
                                  ></div>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center">
                            <Mail className="h-4 w-4 text-gray-400 mr-2" />
                            <span className="text-sm text-gray-900">{api.email}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <button
                            onClick={() => handleToggleDelete(api)}
                            disabled={togglingApi[api.id]}
                            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                              api.isDeleted ? 'bg-red-600' : 'bg-gray-200'
                            }`}
                            title={api.isDeleted ? 'Click to reactivate' : 'Click to delete'}
                          >
                            <span
                              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                api.isDeleted ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                            {togglingApi[api.id] && (
                              <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-3 h-3 border border-white border-t-transparent rounded-full animate-spin"></div>
                              </div>
                            )}
                          </button>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {formatDate(api.createdAt)}
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <button
                              onClick={() => toggleKeyVisibility(api.id)}
                              className="p-1 text-gray-400 hover:text-gray-600 transition-colors"
                              title="Toggle key visibility"
                            >
                              {showKeys[api.id] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                            {!api.isDeleted && (
                              <button
                                onClick={() => openEditModal(api)}
                                className="p-1 text-blue-600 hover:text-blue-800 transition-colors"
                                title="Edit API"
                              >
                                <Edit className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </div>

          {/* Create Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-gray-900">Create New API Entry</h2>
                    <button
                      onClick={() => setShowCreateModal(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                  
                  <form onSubmit={handleCreate} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        API Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={createForm.apiName}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, apiName: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter API name"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        API URL *
                      </label>
                      <input
                        type="url"
                        required
                        value={createForm.apiUrl}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, apiUrl: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="https://api.example.com"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={createForm.email}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="admin@example.com"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Third Party Key *
                      </label>
                      <input
                        type="text"
                        required
                        value={createForm.thirdPartyKey}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, thirdPartyKey: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter third party API key"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Usage Limit
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={createForm.limit || ''}
                        onChange={(e) => setCreateForm(prev => ({ ...prev, limit: parseInt(e.target.value) || 0 }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter usage limit (0 for unlimited)"
                      />
                    </div>
                    
                    <div className="flex justify-end space-x-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setShowCreateModal(false)}
                        className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        Create API
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Edit Modal */}
          {showEditModal && editingApi && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-semibold text-gray-900">Edit API Entry</h2>
                    <button
                      onClick={() => setShowEditModal(false)}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                  
                  <form onSubmit={handleEdit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        API Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.apiName || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, apiName: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter API name"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        API URL *
                      </label>
                      <input
                        type="url"
                        required
                        value={editForm.apiUrl || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, apiUrl: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="https://api.example.com"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={editForm.email || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, email: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="admin@example.com"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Third Party Key *
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.thirdPartyKey || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, thirdPartyKey: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter third party API key"
                      />
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Usage Limit
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editForm.limit || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, limit: parseInt(e.target.value) || 0 }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter usage limit (0 for unlimited)"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Current Usage
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={editForm.currentUsage || ''}
                        onChange={(e) => setEditForm(prev => ({ ...prev, currentUsage: parseInt(e.target.value) || 0 }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter current usage count"
                      />
                    </div>
                    
                    <div className="flex justify-end space-x-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setShowEditModal(false)}
                        className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        Update API
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}


          {/* Key Display Modal */}
          {Object.keys(showKeys).some(id => showKeys[parseInt(id)]) && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center space-x-3">
                      <h2 className="text-xl font-semibold text-gray-900">API Keys</h2>
                      <button
                        onClick={() => {
                          const visibleApiIds = Object.keys(showKeys).filter(id => showKeys[parseInt(id)]);
                          const allHidden = visibleApiIds.every(id => !showKeysInPopup[parseInt(id)]);
                          visibleApiIds.forEach(id => {
                            setShowKeysInPopup(prev => ({
                              ...prev,
                              [parseInt(id)]: allHidden
                            }));
                          });
                        }}
                        className="inline-flex items-center px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                      >
                        {Object.keys(showKeys).filter(id => showKeys[parseInt(id)]).every(id => showKeysInPopup[parseInt(id)]) ? (
                          <>
                            <EyeOff className="h-4 w-4 mr-1" />
                            Hide
                          </>
                        ) : (
                          <>
                            <Eye className="h-4 w-4 mr-1" />
                            Show
                          </>
                        )}
                      </button>
                    </div>
                    <button
                      onClick={() => setShowKeys({})}
                      className="text-gray-400 hover:text-gray-600"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>
                  
                  <div className="space-y-4">
                    {apiEntries
                      .filter(api => showKeys[api.id])
                      .map(api => (
                        <div key={api.id} className="border border-gray-200 rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="font-medium text-gray-900">{api.apiName}</h3>
                          </div>
                          <div className="bg-gray-50 rounded p-3 font-mono text-sm break-all">
                            {showKeysInPopup[api.id] ? api.thirdPartyKey : '••••••••••••••••••••••••••••••••'}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}