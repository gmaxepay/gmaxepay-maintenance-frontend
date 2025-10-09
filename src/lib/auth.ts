import api from './api';
import secureLocalStorage from 'react-secure-storage';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  data: {
    requiresPasswordReset?: boolean;
    requires2FA?: boolean;
    requiresSetup2FA?: boolean;
    message?: string;
    dataToken?: string;
    qrCode?: string;
    accessToken?: string;
    refreshToken?: string;
    secureToken?: string;
    user?: {
      userId: string;
      email: string;
      userRole: string;
      companyId: string;
    };
  };
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  dataToken: string;
  newPassword: string;
}

export interface Verify2FAData {
  token: string;
  dataToken: string;
}


export interface UserProfile {
  id: string;
  email: string;
  name: string;
  roleId: number;
  roleName?: string;
  status: 'active' | 'inactive' | 'suspended';
  companyId: string;
  isEmailVerified?: boolean;
  is2faEnabled?: boolean;
  is2faEnabledActive?: boolean;
  profileImage?: string;
  createdAt?: string;
  updatedAt?: string;
  updatedBy?: {
    id: string;
    roleId: number;
    companyId: string;
  };
}

export interface UserProfileResponse {
  success: boolean;
  message: string;
  data: UserProfile;
}

export interface UpdateProfileData {
  name?: string;
  email?: string;
  roleId?: number;
  status?: 'active' | 'inactive' | 'suspended';
  is2faEnabledActive?: boolean;
}

export class AuthService {
  static async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await api.post('/api/v1/auth/login', credentials);
    
    // If login is successful and we have tokens, try to get user data
    if (response.data.success && response.data.data?.accessToken) {
      // Store tokens first
      localStorage.setItem('accessToken', response.data.data.accessToken);
      localStorage.setItem('refreshToken', response.data.data.refreshToken || '');
      
      // If user data is not in the response, try to get it from the server
      if (!response.data.data.user) {
        try {
          // Wait a bit for the token to be set
          await new Promise(resolve => setTimeout(resolve, 100));
          
          // Try to get user profile
          const profileResponse = await api.get('/api/v1/auth/users/me');
          if (profileResponse.data.success && profileResponse.data.data) {
            // Add user data to the login response
            response.data.data.user = {
              userId: profileResponse.data.data.id,
              email: profileResponse.data.data.email,
              userRole: profileResponse.data.data.roleName || 'user',
              companyId: profileResponse.data.data.companyId
            };
          }
        } catch {
          // Silently handle error - user data will be fetched later if needed
        }
      }
    }
    
    return response.data;
  }

  static async forgotPassword(data: ForgotPasswordData): Promise<{ success: boolean; message: string }> {
    const response = await api.post('/api/v1/auth/forgot-password', data);
    return response.data;
  }

  static async resendPassword(userId: string): Promise<{ success: boolean; message: string }> {
    const response = await api.post(`/api/v1/auth/resend-password/${userId}`);
    return response.data;
  }

  static async resetPassword(data: ResetPasswordData): Promise<LoginResponse> {
    const response = await api.post('/api/v1/auth/reset-password', data);
    return response.data;
  }

  static async verify2FA(data: Verify2FAData): Promise<LoginResponse> {
    const response = await api.post('/api/v1/auth/verify-2fa', data);
    return response.data;
  }


  static async verifyOTP(data: Verify2FAData): Promise<LoginResponse> {
    const response = await api.post('/api/v1/auth/admin/user/verify-otp', data);
    return response.data;
  }

  static async getUserProfile(): Promise<UserProfileResponse> {
    // Check if user is authenticated first
    if (!this.isAuthenticated()) {
      throw new Error('User not authenticated. Please log in.');
    }

    // Get user ID from secure storage
    const userData = this.getCurrentUserFromSecureStorage();
    
    if (!userData?.userId) {
      // If no user data in secure storage, try to get it from the server
      // This might happen if the login response didn't include user data
      try {
        // Try to get current user profile without user ID (server should identify from token)
        const response = await api.get('/api/v1/auth/users/me');
        
        // Store user data in secure storage for future use
        if (response.data.success && response.data.data) {
          const userData = {
            userId: response.data.data.id,
            email: response.data.data.email,
            userRole: response.data.data.roleName || 'user',
            companyId: response.data.data.companyId
          };
          secureLocalStorage.setItem('user', JSON.stringify(userData));
        }
        
        return response.data;
      } catch (error) {
        
        // If the API server is not available, provide a fallback response
        if (error instanceof Error && 'response' in error) {
          const axiosError = error as { response?: { status: number }; code?: string };
          if (axiosError.response?.status === 500 || axiosError.code === 'ERR_NETWORK') {
            throw new Error('API server is not available. Please ensure the backend server is running on http://localhost:8000');
          }
        }
        
        throw new Error('User not authenticated or user ID not found');
      }
    }
    
    try {
      const response = await api.get(`/api/v1/auth/users/${userData.userId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to get profile with user ID:', error);
      
      // If the specific user endpoint fails, try the generic /me endpoint
      try {
        const response = await api.get('/api/v1/auth/users/me');
        return response.data;
      } catch (meError) {
        console.error('Failed to get profile from /me endpoint:', meError);
        throw new Error('Unable to fetch user profile. Please try logging in again.');
      }
    }
  }

  static async updateUserProfile(data: UpdateProfileData | FormData): Promise<UserProfileResponse> {
    // Get user ID from secure storage
    const userData = this.getCurrentUserFromSecureStorage();
    
    // If it's FormData, use fetch instead of axios to ensure proper multipart handling
    if (data instanceof FormData) {
      const token = localStorage.getItem('accessToken');
      const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
      
      let url;
      if (!userData?.userId) {
        url = `${baseURL}/api/v1/auth/update-details`;
      } else {
        url = `${baseURL}/api/v1/auth/update-details/${userData.userId}`;
      }
      
      try {
        const response = await fetch(url, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            // Don't set Content-Type for FormData, let browser set it with boundary
          },
          body: data
        });
        
        const result = await response.json();
        return result;
      } catch (error) {
        console.error('Failed to update profile with fetch:', error);
        throw new Error('User not authenticated or user ID not found');
      }
    }
    
    // For regular JSON data, use axios
    if (!userData?.userId) {
      // If no user data in secure storage, try to update profile without user ID
      // Server should identify user from token
      try {
        const response = await api.put('/api/v1/auth/update-details', data, {
          headers: { 'Content-Type': 'application/json' }
        });
        return response.data;
      } catch (error) {
        console.error('Failed to update profile from server:', error);
        throw new Error('User not authenticated or user ID not found');
      }
    }
    
    const response = await api.put(`/api/v1/auth/update-details/${userData.userId}`, data, {
      headers: { 'Content-Type': 'application/json' }
    });
    return response.data;
  }

  static logout(): void {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    
    // Remove user data from secure storage
    try {
      secureLocalStorage.removeItem('user');
    } catch (error) {
      console.error('Failed to remove user from secure storage:', error);
    }
    
    window.location.href = '/login';
  }

  static isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;
    return !!localStorage.getItem('accessToken');
  }

  static getCurrentUser() {
    // Return null since we're not storing user data in localStorage anymore
    // User data should be fetched from the server when needed
    return null;
  }

  static getCurrentUserFromSecureStorage() {
    if (typeof window === 'undefined') return null;
    
    try {
      const userData = secureLocalStorage.getItem('user');
      
      if (userData === null || userData === undefined) {
        return null;
      }
      
      if (typeof userData === 'string') {
        const parsed = JSON.parse(userData);
        return parsed;
      }
      
      return userData;
    } catch (error) {
      console.error('Failed to get user from secure storage:', error);
      return null;
    }
  }

}
