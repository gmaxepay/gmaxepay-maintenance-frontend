'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { AuthService, UserProfile } from '@/lib/auth';
import { 
  User, 
  Mail, 
  Key, 
  Smartphone,
  Camera,
  Lock,
  Edit,
  Save,
  X,
  Send
} from 'lucide-react';
import { toast } from 'react-hot-toast';

// UserProfile interface is now imported from @/lib/auth

interface ApiError {
  response?: {
    data?: {
      message?: string;
    };
  };
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile>({
    id: '',
    email: '',
    name: '',
    roleId: 0,
    roleName: '',
    status: 'active',
    companyId: '',
    isEmailVerified: false,
    is2faEnabledActive: false
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showResetPasswordModal, setShowResetPasswordModal] = useState(false);
  const [isRequestingReset, setIsRequestingReset] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await AuthService.getUserProfile();
        if (response.success) {
          setProfile(response.data);
        } else {
          toast.error(response.message || 'Failed to load profile');
        }
      } catch (error: unknown) {
        console.error('Failed to load profile:', error);
        const errorMessage = error instanceof Error && 'response' in error 
          ? (error as ApiError).response?.data?.message || 'Failed to load profile'
          : 'Failed to load profile';
        toast.error(errorMessage);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfile();
  }, []);

  const validateAndSetImage = (file: File) => {
    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please select a valid image file (JPEG, PNG, GIF, or WebP)');
      return false;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size must be less than 5MB');
      return false;
    }

    setSelectedImage(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = (e) => {
      setImagePreview(e.target?.result as string);
    };
    reader.readAsDataURL(file);
    return true;
  };

  const handleImageSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      validateAndSetImage(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      const file = files[0];
      validateAndSetImage(file);
    }
  };

  const handleImageUpload = async () => {
    if (!selectedImage) return;

    setIsUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('profileImage', selectedImage);
      

      const response = await AuthService.updateUserProfile(formData);
      if (response.success) {
        setProfile(prev => ({ ...prev, ...response.data }));
        setSelectedImage(null);
        setImagePreview(null);
        toast.success('Profile image updated successfully');
      } else {
        toast.error(response.message || 'Failed to update profile image');
      }
    } catch (error: unknown) {
      console.error('Failed to update profile image:', error);
      const errorMessage = error instanceof Error && 'response' in error 
        ? (error as ApiError).response?.data?.message || 'Failed to update profile image'
        : 'Failed to update profile image';
      toast.error(errorMessage);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      let updateData;
      
      if (selectedImage) {
        // If there's a new image, use FormData
        const formData = new FormData();
        formData.append('name', profile.name);
        formData.append('profileImage', selectedImage);
        
        
        updateData = formData;
      } else {
        // Otherwise, use regular JSON
        updateData = {
          name: profile.name,
        };
      }

      const response = await AuthService.updateUserProfile(updateData);
      if (response.success) {
        setProfile(prev => ({ ...prev, ...response.data }));
        setIsEditing(false);
        setSelectedImage(null);
        setImagePreview(null);
        toast.success('Profile updated successfully');
      } else {
        toast.error(response.message || 'Failed to update profile');
      }
    } catch (error: unknown) {
      console.error('Failed to update profile:', error);
      const errorMessage = error instanceof Error && 'response' in error 
        ? (error as ApiError).response?.data?.message || 'Failed to update profile'
        : 'Failed to update profile';
      toast.error(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle2FA = async () => {
    try {
      const new2FAStatus = !profile.is2faEnabledActive;
      
      const response = await AuthService.updateUserProfile({
        is2faEnabledActive: new2FAStatus
      });
      
      if (response.success) {
        setProfile(prev => ({ ...prev, is2faEnabledActive: new2FAStatus }));
        toast.success(
          new2FAStatus 
            ? '2FA enabled successfully' 
            : '2FA disabled successfully'
        );
      } else {
        toast.error(response.message || 'Failed to update 2FA settings');
      }
    } catch (error: unknown) {
      console.error('Failed to update 2FA settings:', error);
      const errorMessage = error instanceof Error && 'response' in error 
        ? (error as ApiError).response?.data?.message || 'Failed to update 2FA settings'
        : 'Failed to update 2FA settings';
      toast.error(errorMessage);
    }
  };


  const handleRequestPasswordReset = async () => {
    setIsRequestingReset(true);
    try {
      const response = await AuthService.resendPassword(profile.id);
      
      if (response.success) {
        toast.success('Password has been resent to your email address');
        setShowResetPasswordModal(false);
      } else {
        toast.error(response.message || 'Failed to resend password');
      }
    } catch (error: unknown) {
      console.error('Failed to resend password:', error);
      const errorMessage = error instanceof Error && 'response' in error 
        ? (error as ApiError).response?.data?.message || 'Failed to resend password'
        : 'Failed to resend password';
      toast.error(errorMessage);
    } finally {
      setIsRequestingReset(false);
    }
  };




  if (isLoading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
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
          <div className="flex items-center space-x-4">
            <div className="h-16 w-16 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center overflow-hidden">
              {profile.profileImage ? (
                <img 
                  src={profile.profileImage} 
                  alt="Profile" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="h-8 w-8 text-white" />
              )}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
              <p className="text-gray-600 mt-1">Manage your account information and preferences</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profile Information */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>
                    <p className="text-sm text-gray-500 mt-1">You can edit your name, other fields are managed by administrators</p>
                  </div>
                  <button
                    onClick={() => setIsEditing(!isEditing)}
                    className="flex items-center px-3 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    {isEditing ? 'Cancel' : 'Edit'}
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Full Name
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={profile.name || ''}
                        onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                        placeholder="Enter your full name"
                      />
                    ) : (
                      <div className="flex items-center">
                        <User className="h-5 w-5 text-gray-400 mr-2" />
                        <p className="text-sm text-gray-900">{profile.name || 'Not set'}</p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Address
                    </label>
                    <div className="flex items-center">
                      <Mail className="h-5 w-5 text-gray-400 mr-2" />
                      <p className="text-sm text-gray-900">{profile.email}</p>
                      <span className="ml-2 text-xs text-gray-500">(Read-only)</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Role
                    </label>
                    <div className="flex items-center">
                      <Key className="h-5 w-5 text-gray-400 mr-2" />
                      <p className="text-sm text-gray-900">{profile.roleName || 'Admin'}</p>
                      <span className="ml-2 text-xs text-gray-500">(Read-only)</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Status
                    </label>
                    <div className="flex items-center">
                      <div className={`h-3 w-3 rounded-full mr-2 ${
                        profile.status === 'active' ? 'bg-green-500' :
                        profile.status === 'inactive' ? 'bg-gray-500' :
                        'bg-red-500'
                      }`}></div>
                      <p className="text-sm text-gray-900 capitalize">{profile.status}</p>
                      <span className="ml-2 text-xs text-gray-500">(Read-only)</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email Verification
                    </label>
                    <div className="flex items-center">
                      <div className={`h-3 w-3 rounded-full mr-2 ${
                        profile.isEmailVerified ? 'bg-green-500' : 'bg-red-500'
                      }`}></div>
                      <p className="text-sm text-gray-900">
                        {profile.isEmailVerified ? 'Verified' : 'Not Verified'}
                      </p>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="flex justify-end pt-4">
                      <button
                        onClick={handleSave}
                        disabled={isSaving}
                        className="flex items-center px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors disabled:opacity-50"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        {isSaving ? 'Saving...' : 'Save Changes'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Security Settings */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">Security Settings</h2>
                
                <div className="space-y-6">
                  {/* Two-Factor Authentication */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="p-2 bg-red-100 rounded-lg mr-3">
                        <Smartphone className="h-5 w-5 text-red-600" />
                      </div>
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">Two-Factor Authentication</h3>
                        <p className="text-sm text-gray-500">
                          {profile.is2faEnabledActive
                            ? '2FA is currently enabled for your account' 
                            : 'Add an extra layer of security to your account'
                          }
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={handleToggle2FA}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 ${
                        profile.is2faEnabledActive ? 'bg-red-600' : 'bg-gray-200'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          profile.is2faEnabledActive ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Password Reset */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="p-2 bg-blue-100 rounded-lg mr-3">
                        <Lock className="h-5 w-5 text-blue-600" />
                      </div>
                      <div>
                        <h3 className="text-sm font-medium text-gray-900">Password</h3>
                        <p className="text-sm text-gray-500">Request a password reset via email</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowResetPasswordModal(true)}
                      className="px-4 py-2 text-sm text-red-600 hover:text-red-700 font-medium"
                    >
                      Reset Password
                    </button>
                  </div>
                  
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Profile Picture */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Profile Picture</h3>
                <div className="text-center">
                  <div 
                    className={`mx-auto h-24 w-24 bg-gradient-to-br from-red-500 to-red-600 rounded-full flex items-center justify-center mb-4 overflow-hidden transition-all duration-200 ${
                      isDragOver ? 'ring-4 ring-red-300 ring-opacity-50 scale-105' : ''
                    }`}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                  >
                    {profile.profileImage || imagePreview ? (
                      <img 
                        src={imagePreview || profile.profileImage} 
                        alt="Profile" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="h-12 w-12 text-white" />
                    )}
                  </div>
                  
                  <div className="space-y-2">
                    <input
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                      onChange={handleImageSelect}
                      className="hidden"
                      id="profile-image-upload"
                    />
                    <label
                      htmlFor="profile-image-upload"
                      className={`flex items-center justify-center w-full px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors cursor-pointer border border-gray-200 rounded-lg hover:bg-gray-50 ${
                        isDragOver ? 'bg-red-50 border-red-300' : ''
                      }`}
                    >
                      <Camera className="h-4 w-4 mr-2" />
                      {selectedImage ? 'Change Photo' : 'Upload Photo'}
                    </label>
                    
                    {!selectedImage && (
                      <p className="text-xs text-gray-500">
                        Drag and drop an image here or click to browse
                      </p>
                    )}
                    
                    {selectedImage && (
                      <div className="space-y-2">
                        <button
                          onClick={handleImageUpload}
                          disabled={isUploadingImage}
                          className="w-full px-4 py-2 text-sm bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isUploadingImage ? 'Uploading...' : 'Save Photo'}
                        </button>
                        <button
                          onClick={() => {
                            setSelectedImage(null);
                            setImagePreview(null);
                          }}
                          className="w-full px-4 py-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Account Information */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Information</h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">User ID</span>
                    <span className="text-sm font-mono text-gray-900">{profile.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Role</span>
                    <span className="text-sm text-gray-900">{profile.roleName || 'Admin'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Status</span>
                    <span className={`text-sm capitalize ${
                      profile.status === 'active' ? 'text-green-600' :
                      profile.status === 'inactive' ? 'text-gray-600' :
                      'text-red-600'
                    }`}>{profile.status}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Member Since</span>
                    <span className="text-sm text-gray-900">
                      {profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : 'N/A'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Account Actions */}
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Account Actions</h3>
                <div className="space-y-3">
                  <button 
                    onClick={() => setShowResetPasswordModal(true)}
                    className="w-full px-4 py-2 text-sm text-red-600 hover:text-red-700 font-medium border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                  >
                    Reset Password
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Reset Password Modal */}
        {showResetPasswordModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h3 className="text-lg font-semibold text-gray-900">Reset Password</h3>
                <button
                  onClick={() => setShowResetPasswordModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <div className="p-6">
                <div className="mb-4">
                  <div className="flex items-center mb-3">
                    <div className="p-2 bg-red-100 rounded-lg mr-3">
                      <Lock className="h-5 w-5 text-red-600" />
                    </div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">Password Reset Request</h4>
                      <p className="text-sm text-gray-500">We&apos;ll send reset instructions to your email</p>
                    </div>
                  </div>
                </div>

                <div className="mb-6">
                  <div className="flex items-center p-3 bg-gray-50 rounded-lg">
                    <Mail className="h-4 w-4 text-gray-400 mr-2" />
                    <span className="text-sm text-gray-700">{profile.email}</span>
                  </div>
                </div>

                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowResetPasswordModal(false)}
                    className="flex-1 px-4 py-2 text-sm text-gray-600 hover:text-gray-900 font-medium border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleRequestPasswordReset}
                    disabled={isRequestingReset}
                    className="flex-1 flex items-center justify-center px-4 py-2 text-sm bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isRequestingReset ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Sending...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Send Reset Email
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </DashboardLayout>
    </ProtectedRoute>
  );
}
