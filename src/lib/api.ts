import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/api/v1/auth/refresh`, {
            refreshToken,
          });

          const { accessToken, refreshToken: newRefreshToken } = response.data.data;
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('refreshToken', newRefreshToken);

          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// Notes API service
export const notesApi = {
  // Search notes with filters
  search: async (params: {
    customSearch?: string;
  }) => {
    const response = await api.post('/api/v2/note/search', {customSearch: params.customSearch });
    return response.data;
  },

  // Get single note by ID
  getById: async (id: string) => {
    const response = await api.get(`/api/v2/notes/${id}`);
    return response.data;
  },

  // Create new note
  create: async (note: {
    name: string;
    title: string;
    description: string;
    attributes?: Array<{key: string; value: string}>;
  }) => {
    const response = await api.post('/api/v2/notes', note);
    return response.data;
  },

  // Update note
  update: async (id: string, note: {
    name?: string;
    title?: string;
    description?: string;
    attributes?: Array<{key: string; value: string}>;
  }) => {
    const response = await api.put(`/api/v2/notes/${id}`, note);
    return response.data;
  },

  // Delete note
  delete: async (id: string) => {
    const response = await api.delete(`/api/v2/notes/${id}`);
    return response.data;
  },

  // Share note
  share: async (id: string, email: string) => {
    const response = await api.post(`/api/v2/notes/${id}/share`, { email });
    return response.data;
  },

  // Upload images (standalone)
  uploadImages: async (files: File[]) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });

    const response = await fetch(`${API_BASE_URL}/api/v2/upload/images`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
      },
      body: formData,
    });

    return response.json();
  },

  // Upload images to a note
  uploadNoteImages: async (noteId: string, files: File[]) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('images', file);
    });

    const response = await fetch(`${API_BASE_URL}/api/v2/notes/${noteId}/images`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('accessToken')}`,
      },
      body: formData,
    });

    return response.json();
  },

  // Get images for a note
  getNoteImages: async (noteId: string) => {
    const response = await api.get(`/api/v2/notes/${noteId}/images`);
    return response.data;
  },

  // Get signed URL for an image
  getImageUrl: async (imageId: string, expiresIn: number = 3600) => {
    const response = await api.get(`/api/v2/images/${imageId}/url?expiresIn=${expiresIn}`);
    return response.data;
  },

  // Delete images
  deleteImages: async (imageIds: number[]) => {
    const response = await api.delete('/api/v2/images', {
      data: { imageIds }
    });
    return response.data;
  },

  // Add attributes to note
  addAttributes: async (noteId: string, attributes: Array<{key: string; value: string}>) => {
    const response = await api.post(`/api/v2/notes/${noteId}/attributes`, { attributes });
    return response.data;
  },

  // Update attributes for note
  updateAttributes: async (noteId: string, attributes: Array<{key: string; value: string}>) => {
    const response = await api.put(`/api/v2/notes/${noteId}/attributes`, { attributes });
    return response.data;
  },

  // Delete attributes from note
  deleteAttributes: async (noteId: string, keys: string[]) => {
    const response = await api.delete(`/api/v2/notes/${noteId}/attributes`, {
      data: { keys }
    });
    return response.data;
  },

  // Upload documents to note
  uploadDocuments: async (noteId: string, files: File[]) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    const response = await api.post(`/api/v2/notes/${noteId}/documents`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Update document
  updateDocument: async (documentId: number, name: string, file?: File) => {
    const formData = new FormData();
    formData.append('name', name);
    if (file) {
      formData.append('file', file);
    }

    const response = await api.put(`/api/v2/documents/${documentId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // Delete documents
  deleteDocuments: async (documentIds: number[]) => {
    const response = await api.delete('/api/v2/documents', {
      data: { documentIds }
    });
    return response.data;
  },

  // Download document
  downloadDocument: async (documentId: number) => {
    const response = await api.get(`/api/v2/documents/${documentId}/download`, {
      responseType: 'blob'
    });
    return response;
  },

  // Get document download URL
  getDocumentDownloadUrl: async (documentId: number) => {
    const response = await api.get(`/api/v2/documents/${documentId}/url`);
    return response.data;
  },

  // Download file with proper headers
  downloadFile: async (documentId: number) => {
    const response = await api.get(`/api/v2/documents/${documentId}/download`, {
      responseType: 'blob',
      headers: {
        'Accept': '*/*'
      }
    });
    return response;
  },

  // Verify email before sharing
  verifyEmail: async (email: string) => {
    const response = await api.post('/api/v1/auth/mail-checker', { email });
    return response.data;
  },

  // Verify multiple emails (for CC)
  verifyEmails: async (emails: string[]) => {
    const promises = emails.map(email => api.post('/api/v1/auth/mail-checker', { email }));
    const results = await Promise.allSettled(promises);
    return results.map((result, index) => ({
      email: emails[index],
      success: result.status === 'fulfilled' && result.value.data.success,
      message: result.status === 'fulfilled' ? result.value.data.message : 'Verification failed'
    }));
  },

  // Send email with CC support
  sendEmail: async (emailData: {
    email: string;
    name: string;
    cc?: string[];
    title: string;
    description: string;
    attributes?: Array<{key: string; value: string}>;
    documents?: Array<{
      id: number;
      name: string;
      type: string;
      s3Key: string;
      size: number;
      createdAt: string;
      updatedAt: string;
      url?: string;
    }>;
  }) => {
    const response = await api.post('/api/v1/auth/send-email', emailData);
    return response.data;
  }
};

// API Management service
export const apiManagementApi = {
  // Get all API management entries with search
  getAll: async (params: {
    customSearch?: string;
  }) => {
    const response = await api.post('/api/v4/api-management/search', { customSearch: params.customSearch });
    return response.data;
  },

  // Get API management by ID
  getById: async (id: string | number) => {
    const response = await api.get(`/api/v4/api-management/${id}`);
    return response.data;
  },

  // Create new API management entry
  create: async (data: {
    apiName: string;
    limit?: number;
    email: string;
    thirdPartyKey: string;
    apiUrl: string;
  }) => {
    const response = await api.post('/api/v4/api-management', data);
    return response.data;
  },

  // Update API management entry
  update: async (id: string | number, data: {
    apiName?: string;
    limit?: number;
    email?: string;
    thirdPartyKey?: string;
    apiUrl?: string;
    currentUsage?: number;
    isDeleted?: boolean;
    isActive?: boolean;
  }) => {
    const response = await api.put(`/api/v4/api-management/${id}`, data);
    return response.data;
  },


  // Get raw data for middleware usage
  getRaw: async () => {
    const response = await api.get('/api/v4/api-management/raw');
    return response.data;
  },

  // Get raw data by ID for middleware usage
  getRawById: async (id: string | number) => {
    const response = await api.get(`/api/v4/api-management/${id}/raw`);
    return response.data;
  },

  // External API call with usage tracking
  externalCall: async (apiName: string) => {
    const response = await api.get(`/api/v4/api-management/external/${apiName}`);
    return response.data;
  },

  // Get share history
  getShareHistory: async (params: {
    email: string;
    customSearch?: string;
  }) => {
    const response = await api.post('/api/v2/share', {customSearch: params.customSearch});
    return response.data;
  }
};

// API Switch service
export const apiSwitchApi = {
  // Get all API switches
  getAll: async (params: {
    customSearch?: string;
  }) => {
    const response = await api.post('/api/v4/api-switches/search', { customSearch: params.customSearch });
    return response.data;
  },

  // Get currently active API
  getActive: async () => {
    const response = await api.get('/api/v4/api-switches/active');
    return response.data;
  },

  // Activate/Deactivate an API
  updateStatus: async (id: string | number, isActive: boolean) => {
    const response = await api.patch(`/api/v4/api-switches/${id}/status`, { isActive });
    return response.data;
  }
};

// Dashboard API service
export const dashboardApi = {
  getAllDashboardData: async () => {
    const response = await api.get('/api/v1/dashboard/dashboard');
    return response.data;
  },
};

export default api;
