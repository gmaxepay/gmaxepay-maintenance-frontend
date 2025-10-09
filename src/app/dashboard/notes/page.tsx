'use client';

import React, { useState, useEffect } from 'react';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  Search, 
  Plus, 
  Trash2, 
  FileText, 
  Calendar,
  Filter,
  Share2,
  ExternalLink,
  Eye,
  EyeOff,
  Tag,
  X,
  Upload,
  Paperclip,
  Image
} from 'lucide-react';
import { debounce } from '@/lib/utils';
import { useCallback } from 'react';
import { formatDate } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { notesApi } from '@/lib/api';

interface Note {
  id: number;
  name: string;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
  Attributes: Array<{
    key: string;
    value: string;
  }>;
  Documents?: Array<{
    id: number;
    name: string;
    type: string;
    s3Key: string;
    size: number;
    url?: string;
  }>;
}

interface NotesResponse {
  success: boolean;
  data: {
    items: Note[];
    totalCount: number;
    searchParams: {
      customSearch: string | null;
      searchPattern: string | null;
    };
  };
  message: string;
}

export default function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareNote, setShareNote] = useState<Note | null>(null);
  const [shareEmail, setShareEmail] = useState('');
  const [ccEmails, setCcEmails] = useState<string[]>([]);
  const [newCcEmail, setNewCcEmail] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);
  const [emailVerificationStatus, setEmailVerificationStatus] = useState<'idle' | 'valid' | 'invalid' | 'error'>('idle');
  const [emailVerificationMessage, setEmailVerificationMessage] = useState('');
  const [ccVerificationStatus, setCcVerificationStatus] = useState<{[key: string]: 'idle' | 'valid' | 'invalid' | 'error'}>({});
  const [isVerifyingCc, setIsVerifyingCc] = useState(false);
  const [isLoadingNoteDetails, setIsLoadingNoteDetails] = useState(false);
  
  // Form state for create/edit modal
  const [formData, setFormData] = useState({
    name: '',
    title: '',
    description: '',
    attributes: [] as Array<{key: string; value: string}>
  });
  const [newAttribute, setNewAttribute] = useState({ key: '', value: '' });
  const [showAddAttribute, setShowAddAttribute] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [noteToDelete, setNoteToDelete] = useState<Note | null>(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });
  const [visibleAttributes, setVisibleAttributes] = useState<Set<string>>(new Set());
  const router = useRouter();

  // Load notes from API
  const loadNotes = async (customSearch?: string) => {
    try {
      setIsLoading(true);
      const response: NotesResponse = await notesApi.search({
        customSearch: customSearch || undefined
      });

      if (response.success) {
        setNotes(response.data.items || []);
        setPagination({
          page: 1, // Since pagination info is not in the new response structure
          limit: 10,
          total: response.data.totalCount || 0,
          totalPages: Math.ceil((response.data.totalCount || 0) / 10)
        });
      } else {
        toast.error(response.message || 'Failed to load notes');
        setNotes([]);
      }
    } catch (error) {
      console.error('Failed to load notes:', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to load notes');
      setNotes([]); // Ensure notes is always an array
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();
  }, [pagination.page]);

  // Handle search button click
  const handleSearch = async () => {
    if (searchQuery.trim()) {
      setIsSearching(true);
      try {
        await loadNotes(searchQuery.trim());
      } catch (error) {
        console.error('Search failed:', error);
      } finally {
        setIsSearching(false);
      }
    } else {
      // Reset to load all notes
      await loadNotes();
    }
  };

  // Handle search input enter key
  const handleSearchKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Filter notes based on visibility (using attributes for now)
  const filteredNotes = (notes || []).filter(note => {
    if (selectedFilter === 'public') {
      // Check if note has a public attribute
      return note.Attributes?.some(attr => attr.key === 'visibility' && attr.value === 'public');
    } else if (selectedFilter === 'private') {
      // Check if note has a private attribute or no visibility attribute
      return !note.Attributes?.some(attr => attr.key === 'visibility' && attr.value === 'public');
    }
    return true; // 'all'
  });

  const handleDeleteNote = (note: Note, e: React.MouseEvent) => {
    e.stopPropagation();
    setNoteToDelete(note);
    setShowDeleteModal(true);
  };

  const confirmDeleteNote = async () => {
    if (!noteToDelete) return;
    
    try {
      const response = await notesApi.delete(noteToDelete.id.toString());
      if (response.success) {
        setNotes(notes.filter(note => note.id !== noteToDelete.id));
        toast.success('Note deleted successfully');
      } else {
        toast.error(response.message || 'Failed to delete note');
      }
    } catch (error) {
      console.error('Failed to delete note:', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to delete note');
    } finally {
      setShowDeleteModal(false);
      setNoteToDelete(null);
    }
  };

  const handleCreateNote = () => {
    setFormData({
      name: '',
      title: '',
      description: '',
      attributes: []
    });
    setNewAttribute({ key: '', value: '' });
    setShowAddAttribute(false);
    setSelectedFiles([]);
    setSelectedImages([]);
    setShowCreateModal(true);
  };


  const handleShareNote = async (note: Note, e: React.MouseEvent) => {
    e.stopPropagation();
    
    setIsLoadingNoteDetails(true);
    setShowShareModal(true);
    setShareEmail('');
    setEmailVerificationStatus('idle');
    setEmailVerificationMessage('');
    
    try {
      // Fetch complete note details including attachments
      const response = await notesApi.getById(note.id.toString());
      if (response.success) {
        setShareNote(response.data);
      } else {
        toast.error('Failed to load note details');
        setShowShareModal(false);
      }
    } catch (error) {
      console.error('Failed to fetch note details:', error);
      toast.error('Failed to load note details');
      setShowShareModal(false);
    } finally {
      setIsLoadingNoteDetails(false);
    }
  };

  const handleEmailVerification = useCallback(async (email: string) => {
    if (!email.trim()) {
      setEmailVerificationStatus('idle');
      setEmailVerificationMessage('');
      return;
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setEmailVerificationStatus('invalid');
      setEmailVerificationMessage('Please enter a valid email address');
      return;
    }

    setIsVerifyingEmail(true);
    setEmailVerificationStatus('idle');
    setEmailVerificationMessage('');

    try {
      const response = await notesApi.verifyEmail(email);
      if (response.success) {
        setEmailVerificationStatus('valid');
        setEmailVerificationMessage('');
      } else {
        setEmailVerificationStatus('invalid');
        // Show the specific error message from the API response
        const errorMessage = response.errors || response.message || 'Email verification failed';
        setEmailVerificationMessage(errorMessage);
      }
    } catch (error) {
      console.error('Email verification failed:', error);
      setEmailVerificationStatus('invalid');
      const axiosError = error as { response?: { data?: { errors?: string; message?: string } } };
      const errorMessage = axiosError.response?.data?.errors || axiosError.response?.data?.message || 'Failed to verify email';
      setEmailVerificationMessage(errorMessage);
    } finally {
      setIsVerifyingEmail(false);
    }
  }, []);

  // Debounced email verification
  const debouncedEmailVerification = useCallback(
    debounce((email: string) => {
      handleEmailVerification(email);
    }, 1000),
    [handleEmailVerification]
  );

  // CC email verification
  const handleCcEmailVerification = useCallback(async (email: string) => {
    if (!email.trim()) {
      setCcVerificationStatus(prev => ({ ...prev, [email]: 'idle' }));
      return;
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setCcVerificationStatus(prev => ({ ...prev, [email]: 'invalid' }));
      return;
    }

    setIsVerifyingCc(true);
    setCcVerificationStatus(prev => ({ ...prev, [email]: 'idle' }));

    try {
      const response = await notesApi.verifyEmail(email);
      if (response.success) {
        setCcVerificationStatus(prev => ({ ...prev, [email]: 'valid' }));
      } else {
        setCcVerificationStatus(prev => ({ ...prev, [email]: 'invalid' }));
      }
    } catch (error) {
      console.error('CC email verification failed:', error);
      setCcVerificationStatus(prev => ({ ...prev, [email]: 'invalid' }));
    } finally {
      setIsVerifyingCc(false);
    }
  }, []);

  // Debounced CC email verification
  const debouncedCcEmailVerification = useCallback(
    debounce((email: string) => {
      handleCcEmailVerification(email);
    }, 1000),
    [handleCcEmailVerification]
  );

  // Add CC email
  const handleAddCcEmail = () => {
    if (!newCcEmail.trim()) {
      toast.error('Please enter an email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newCcEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    // Check if email is already in CC list
    if (ccEmails.includes(newCcEmail)) {
      toast.error('Email already added to CC list');
      return;
    }

    // Check if email is the same as the main email
    if (shareEmail.toLowerCase() === newCcEmail.toLowerCase()) {
      toast.error('CC email cannot be the same as the main email address');
      return;
    }

    setCcEmails(prev => [...prev, newCcEmail]);
    setNewCcEmail('');
    debouncedCcEmailVerification(newCcEmail);
  };

  // Remove CC email
  const handleRemoveCcEmail = (emailToRemove: string) => {
    setCcEmails(prev => prev.filter(email => email !== emailToRemove));
    setCcVerificationStatus(prev => {
      const newStatus = { ...prev };
      delete newStatus[emailToRemove];
      return newStatus;
    });
  };

  const handleShare = async () => {
    if (!shareEmail.trim() || !shareNote) {
      toast.error('Please enter an email address');
      return;
    }

    if (emailVerificationStatus !== 'valid') {
      toast.error('Please verify the email address before sharing');
      return;
    }

    // Check if all CC emails are valid
    const invalidCcEmails = ccEmails.filter(email => ccVerificationStatus[email] !== 'valid');
    if (invalidCcEmails.length > 0) {
      toast.error('Please verify all CC email addresses before sharing');
      return;
    }

    setIsSharing(true);
    try {
      // Prepare email data
      const emailData = {
        email: shareEmail,
        name: shareNote.name,
        cc: ccEmails.length > 0 ? ccEmails : undefined,
        title: shareNote.title || shareNote.name,
        description: shareNote.description,
        attributes: shareNote.Attributes || [],
        documents: shareNote.Documents?.map(doc => ({
          id: doc.id,
          name: doc.name,
          type: doc.type,
          s3Key: doc.s3Key,
          size: doc.size,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          url: doc.url
        })) || []
      };

      const response = await notesApi.sendEmail(emailData);
      if (response.success) {
        const ccText = ccEmails.length > 0 ? ` and CC'd to ${ccEmails.join(', ')}` : '';
        toast.success(`Note shared successfully with ${shareEmail}${ccText}`);
        setShowShareModal(false);
        setShareEmail('');
        setCcEmails([]);
        setNewCcEmail('');
        setShareNote(null);
        setEmailVerificationStatus('idle');
        setEmailVerificationMessage('');
        setCcVerificationStatus({});
      } else {
        toast.error(response.message || 'Failed to share note');
      }
    } catch (error) {
      console.error('Failed to share note:', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to share note');
    } finally {
      setIsSharing(false);
    }
  };

  const handleNoteClick = (noteId: number) => {
    router.push(`/dashboard/notes/${noteId}`);
  };

  const toggleAttributeVisibility = (noteId: number, attrKey: string) => {
    const key = `${noteId}-${attrKey}`;
    setVisibleAttributes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(key)) {
        newSet.delete(key);
      } else {
        newSet.add(key);
      }
      return newSet;
    });
  };

  const maskValue = (value: string) => {
    return '•'.repeat(Math.min(value.length, 8));
  };

  const handleSaveNote = async () => {
    if (!formData.name.trim() || !formData.title.trim() || !formData.description.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsUploading(true);
    try {
      if (editingNote) {
        // Update existing note
        const response = await notesApi.update(editingNote.id.toString(), formData);
        if (response.success) {
          toast.success('Note updated successfully');
          await loadNotes(); // Reload notes
        } else {
          toast.error(response.message || 'Failed to update note');
        }
      } else {
        // Create new note with file uploads
        const formDataToSend = new FormData();
        formDataToSend.append('name', formData.name);
        formDataToSend.append('title', formData.title);
        formDataToSend.append('description', formData.description);
        
        // Add attributes as JSON
        if (formData.attributes.length > 0) {
          formDataToSend.append('attributes', JSON.stringify(formData.attributes));
        }
        
        // Add documents
        selectedFiles.forEach((file) => {
          formDataToSend.append('files', file);
        });

        const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000';
        const token = localStorage.getItem('accessToken');
        
        const response = await fetch(`${apiBaseUrl}/api/v2/notes`, {
          method: 'POST',
          headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
          },
          body: formDataToSend,
        });

        const result = await response.json();
        
        if (result.success) {
          // Upload images if any
          if (selectedImages.length > 0) {
            try {
              const imageResult = await notesApi.uploadNoteImages(result.data.id.toString(), selectedImages);
              if (imageResult.success) {
                toast.success(`Note created successfully with ${selectedImages.length} image(s)`);
              } else {
                toast.success('Note created successfully, but some images failed to upload');
              }
            } catch (imageError) {
              console.error('Image upload failed:', imageError);
              toast.success('Note created successfully, but image upload failed');
            }
          } else {
            toast.success('Note created successfully');
          }
          await loadNotes(); // Reload notes
        } else {
          toast.error(result.message || 'Failed to create note');
        }
      }
      setShowCreateModal(false);
      setEditingNote(null);
      setFormData({
        name: '',
        title: '',
        description: '',
        attributes: []
      });
      setSelectedFiles([]);
      setSelectedImages([]);
    } catch (error) {
      console.error('Failed to save note:', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to save note');
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddAttribute = () => {
    if (!newAttribute.key.trim() || !newAttribute.value.trim()) {
      toast.error('Please fill in both key and value');
      return;
    }

    // Check if attribute key already exists
    if (formData.attributes.some(attr => attr.key === newAttribute.key)) {
      toast.error('Attribute key already exists');
      return;
    }

    setFormData({
      ...formData,
      attributes: [...formData.attributes, { ...newAttribute }]
    });
    setNewAttribute({ key: '', value: '' });
    setShowAddAttribute(false);
  };

  const handleRemoveAttribute = (key: string) => {
    setFormData({
      ...formData,
      attributes: formData.attributes.filter(attr => attr.key !== key)
    });
  };

  const handleUpdateAttribute = (key: string, newValue: string) => {
    setFormData({
      ...formData,
      attributes: formData.attributes.map(attr => 
        attr.key === key ? { ...attr, value: newValue } : attr
      )
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setSelectedFiles(prev => [...prev, ...files]);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    // Filter to only allow image files
    const imageFiles = files.filter(file => file.type.startsWith('image/'));
    setSelectedImages(prev => [...prev, ...imageFiles]);
  };

  const handleRemoveFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleRemoveImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };



  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Notes Management</h1>
              <p className="text-gray-600 mt-1">Manage and organize your notes</p>
            </div>
            <button
              onClick={handleCreateNote}
              className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Note
            </button>
          </div>

          {/* Search and Filter */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Search */}
              <div className="flex gap-2 w-full sm:w-4/5 md:w-4/5">
                <div className="relative flex-1">
                  <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 ${isSearching ? 'text-red-500 animate-pulse' : 'text-gray-400'}`} />
                  <input
                    type="text"
                    placeholder="Search notes by title or content..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyPress={handleSearchKeyPress}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                  />
                  {isSearching && (
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                    </div>
                  )}
                </div>
                <button
                  onClick={handleSearch}
                  disabled={isSearching}
                  className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {isSearching ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Searching...
                    </div>
                  ) : (
                    'Search'
                  )}
                </button>
              </div>

              {/* Filter */}
              <div className="w-full sm:w-1/5 md:w-1/5">
                <div className="relative">
                  <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  <select
                    value={selectedFilter}
                    onChange={(e) => setSelectedFilter(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent appearance-none bg-white"
                  >
                    <option value="all">All Notes</option>
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Notes Grid */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {isLoading ? (
              // Loading skeleton
              Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="bg-gradient-to-br from-white to-red-50 rounded-2xl shadow-lg border border-red-100 p-6 animate-pulse">
                  <div className="h-4 bg-red-200 rounded mb-3"></div>
                  <div className="h-3 bg-red-200 rounded mb-2"></div>
                  <div className="h-3 bg-red-200 rounded mb-4"></div>
                  <div className="flex justify-between items-center">
                    <div className="h-3 bg-red-200 rounded w-20"></div>
                    <div className="h-8 w-8 bg-red-200 rounded-full"></div>
                  </div>
                </div>
              ))
            ) : filteredNotes.length > 0 ? (
              filteredNotes.map((note) => (
                <div 
                  key={note.id} 
                  className="bg-gradient-to-br from-white via-red-50 to-white rounded-2xl shadow-lg border border-red-100 p-6 hover:shadow-xl hover:scale-105 transition-all duration-300 cursor-pointer group relative overflow-hidden"
                  onClick={() => handleNoteClick(note.id)}
                >
                  {/* Decorative gradient overlay */}
                  <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-red-100 to-transparent rounded-full opacity-50"></div>
                  
                  {/* Header with title and actions */}
                  <div className="flex items-start justify-between mb-4 relative z-10">
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-gray-900 line-clamp-2 group-hover:text-red-600 transition-colors duration-300">
                        {note.name}
                      </h3>
                      {note.title && note.title !== note.name && (
                        <p className="text-sm text-gray-600 mt-1 line-clamp-1">
                          {note.title}
                        </p>
                      )}
                      <div className="flex items-center mt-1">
                        <div className="w-2 h-2 bg-red-500 rounded-full mr-2"></div>
                        <span className="text-xs text-gray-500 font-medium">Note #{note.id}</span>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2 ml-3">
                      <button
                        onClick={(e) => handleShareNote(note, e)}
                        className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-full transition-all duration-200"
                        title="Share note"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={(e) => handleDeleteNote(note, e)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-all duration-200"
                        title="Delete note"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  
                  {/* Description */}
                  <div className="mb-4 relative z-10">
                    <p className="text-gray-700 text-sm line-clamp-3 leading-relaxed">
                      {note.description}
                    </p>
                  </div>
                  
                  {/* Attributes */}
                  <div className="flex flex-wrap gap-2 mb-4 relative z-10">
                    {note.Attributes?.map((attr) => {
                      const isVisible = visibleAttributes.has(`${note.id}-${attr.key}`);
                      return (
                        <div
                          key={attr.key}
                          className="flex items-center px-3 py-1 bg-gradient-to-r from-red-100 to-red-50 text-red-700 text-xs rounded-full border border-red-200 shadow-sm"
                        >
                          <span className="font-medium mr-1">{attr.key}:</span>
                          <span className="mr-1">
                            {isVisible ? attr.value : maskValue(attr.value)}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleAttributeVisibility(note.id, attr.key);
                            }}
                            className="p-0.5 text-red-500 hover:text-red-700 hover:bg-red-200 rounded transition-all duration-200"
                            title={isVisible ? "Hide value" : "Show value"}
                          >
                            {isVisible ? (
                              <EyeOff className="h-3 w-3" />
                            ) : (
                              <Eye className="h-3 w-3" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  
                  {/* Date information */}
                  <div className="flex items-center justify-between text-sm text-gray-600 mb-4 relative z-10">
                    <div className="flex items-center bg-white/70 px-2 py-1 rounded-lg">
                      <Calendar className="h-4 w-4 mr-1 text-red-500" />
                      <span className="font-medium">Updated: {formatDate(note.updatedAt)}</span>
                    </div>
                  </div>
                  
                  {/* Footer with status and view button */}
                  <div className="flex items-center justify-between relative z-10">
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full shadow-sm ${
                      note.Attributes?.some(attr => attr.key === 'visibility' && attr.value === 'public')
                        ? 'bg-gradient-to-r from-green-100 to-green-50 text-green-700 border border-green-200' 
                        : 'bg-gradient-to-r from-gray-100 to-gray-50 text-gray-700 border border-gray-200'
                    }`}>
                      {note.Attributes?.some(attr => attr.key === 'visibility' && attr.value === 'public') ? 'Public' : 'Private'}
                    </span>
                    <div className="flex items-center text-gray-500 group-hover:text-red-600 transition-colors duration-300">
                      <span className="text-xs font-medium mr-2">View Details</span>
                      <div className="p-1 bg-red-100 rounded-full group-hover:bg-red-200 transition-colors duration-300">
                        <ExternalLink className="h-3 w-3" />
                      </div>
                    </div>
                  </div>
                  
                  {/* Hover effect overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl"></div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No notes found</h3>
                <p className="text-gray-500">
                  {searchQuery ? 'Try adjusting your search terms' : 'Create your first note to get started'}
                </p>
              </div>
            )}
          </div>

          {/* Create/Edit Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <h2 className="text-xl font-semibold text-gray-900 mb-6">
                    {editingNote ? 'Edit Note' : 'Create New Note'}
                  </h2>
                  
                  <div className="space-y-6">
                    {/* Basic Information */}
                    <div className="space-y-4">
                      <h3 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-2">Basic Information</h3>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                          placeholder="Enter note name"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Title <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={formData.title}
                          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                          placeholder="Enter note title"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Description <span className="text-red-500">*</span>
                        </label>
                        <textarea
                          rows={6}
                          value={formData.description}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                          placeholder="Enter note description"
                        />
                      </div>
                    </div>

                    {/* File Upload Section */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-2">Documents</h3>
                        <div className="relative">
                          <input
                            type="file"
                            multiple
                            onChange={handleFileSelect}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            accept="image/*,.pdf,.doc,.docx,.txt"
                          />
                          <button className="flex items-center px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors">
                            <Upload className="h-4 w-4 mr-1" />
                            Upload Files
                          </button>
                        </div>
                      </div>
                      
                      {selectedFiles.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-gray-700">Selected files:</p>
                          <div className="space-y-2">
                            {selectedFiles.map((file, index) => (
                              <div key={index} className="flex items-center justify-between bg-gray-50 rounded-lg p-3 border border-gray-200">
                                <div className="flex items-center">
                                  <Paperclip className="h-4 w-4 text-gray-400 mr-2" />
                                  <div>
                                    <p className="text-sm font-medium text-gray-700 truncate max-w-xs">{file.name}</p>
                                    <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                                  </div>
                                </div>
                                <button
                                  onClick={() => handleRemoveFile(index)}
                                  className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                  title="Remove file"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {selectedFiles.length === 0 && (
                        <div className="text-center py-8 text-gray-500 border-2 border-dashed border-gray-200 rounded-lg">
                          <Paperclip className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                          <p>No files selected. Click &quot;Upload Files&quot; to add documents.</p>
                        </div>
                      )}
                    </div>

                    {/* Images Section */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-2">Images</h3>
                        <div className="relative">
                          <input
                            type="file"
                            multiple
                            onChange={handleImageSelect}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            accept="image/*"
                          />
                          <button className="flex items-center px-3 py-1 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors">
                            <Image className="h-4 w-4 mr-1" />
                            Upload Images
                          </button>
                        </div>
                      </div>
                      
                      {selectedImages.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm font-medium text-gray-700">Selected images:</p>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                            {selectedImages.map((file, index) => (
                              <div key={index} className="relative bg-gray-50 rounded-lg p-3 border border-gray-200">
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center">
                                    <Image className="h-4 w-4 text-gray-400 mr-2" />
                                    <span className="text-sm font-medium text-gray-700 truncate max-w-xs">{file.name}</span>
                                  </div>
                                  <button
                                    onClick={() => handleRemoveImage(index)}
                                    className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                    title="Remove image"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                                <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                                <div className="mt-2">
                                  <img 
                                    src={URL.createObjectURL(file)} 
                                    alt={file.name}
                                    className="w-full h-20 object-cover rounded border"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      {selectedImages.length === 0 && (
                        <div className="text-center py-8 text-gray-500 border-2 border-dashed border-gray-200 rounded-lg">
                          <Image className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                          <p>No images selected. Click &quot;Upload Images&quot; to add photos.</p>
                        </div>
                      )}
                    </div>

                    {/* Attributes Section */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-lg font-medium text-gray-900 border-b border-gray-200 pb-2">Attributes</h3>
                        <button
                          onClick={() => setShowAddAttribute(true)}
                          className="flex items-center px-3 py-1 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add Attribute
                        </button>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {formData.attributes.map((attr) => (
                          <div key={attr.key} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center">
                                <Tag className="h-4 w-4 text-gray-400 mr-2" />
                                <span className="text-sm font-medium text-gray-800 capitalize">{attr.key}</span>
                              </div>
                              <button
                                onClick={() => handleRemoveAttribute(attr.key)}
                                className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                title="Remove attribute"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                            <input
                              type="text"
                              value={attr.value}
                              onChange={(e) => handleUpdateAttribute(attr.key, e.target.value)}
                              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                              placeholder="Enter value"
                            />
                          </div>
                        ))}
                        
                        {/* Add New Attribute Card */}
                        {showAddAttribute && (
                          <div className="bg-blue-50 rounded-lg p-4 border-2 border-dashed border-blue-200">
                            <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-medium text-blue-800">New Attribute</span>
                                <button
                                  onClick={() => {
                                    setShowAddAttribute(false);
                                    setNewAttribute({ key: '', value: '' });
                                  }}
                                  className="p-1 text-blue-400 hover:text-blue-600 transition-colors"
                                >
                                  <X className="h-4 w-4" />
                                </button>
                              </div>
                              <input
                                type="text"
                                value={newAttribute.key}
                                onChange={(e) => setNewAttribute({ ...newAttribute, key: e.target.value })}
                                className="w-full px-3 py-2 text-sm border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                placeholder="Key (e.g., priority, status)"
                              />
                              <input
                                type="text"
                                value={newAttribute.value}
                                onChange={(e) => setNewAttribute({ ...newAttribute, value: e.target.value })}
                                className="w-full px-3 py-2 text-sm border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                placeholder="Value (e.g., high, active)"
                              />
                              <button
                                onClick={handleAddAttribute}
                                disabled={!newAttribute.key.trim() || !newAttribute.value.trim()}
                                className="w-full px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Add Attribute
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      
                      {formData.attributes.length === 0 && !showAddAttribute && (
                        <div className="text-center py-8 text-gray-500">
                          <Tag className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                          <p>No attributes added yet. Click &quot;Add Attribute&quot; to get started.</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex justify-end space-x-3 mt-6 pt-6 border-t border-gray-200">
                    <button
                      onClick={() => {
                        setShowCreateModal(false);
                        setEditingNote(null);
                        setFormData({
                          name: '',
                          title: '',
                          description: '',
                          attributes: []
                        });
                        setShowAddAttribute(false);
                        setSelectedFiles([]);
                        setSelectedImages([]);
                      }}
                      className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveNote}
                      disabled={isUploading}
                      className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isUploading ? 'Creating...' : (editingNote ? 'Update Note' : 'Create Note')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Share Modal */}
          {showShareModal && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Share Note</h3>
                  
                  {isLoadingNoteDetails ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500"></div>
                      <span className="ml-3 text-gray-600">Preparing note for sharing...</span>
                    </div>
                  ) : shareNote ? (
                    <>
                      <p className="text-sm text-gray-600 mb-6">
                        Share &quot;{shareNote.name}&quot; with another user via email.
                      </p>
                      
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Email Address <span className="text-red-500">*</span>
                          </label>
                          <div className="relative">
                            <input
                              type="email"
                              value={shareEmail}
                              onChange={(e) => {
                                const newEmail = e.target.value;
                                // Check if the new email is already in CC list
                                if (ccEmails.some(ccEmail => ccEmail.toLowerCase() === newEmail.toLowerCase())) {
                                  toast.error('Main email cannot be the same as any CC email');
                                  return;
                                }
                                setShareEmail(newEmail);
                                debouncedEmailVerification(newEmail);
                              }}
                              className={`w-full px-3 py-2 pr-10 border rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent ${
                                emailVerificationStatus === 'valid' ? 'border-green-300 bg-green-50' :
                                emailVerificationStatus === 'invalid' || emailVerificationStatus === 'error' ? 'border-red-300 bg-red-50' :
                                'border-gray-300'
                              }`}
                              placeholder="Enter email address"
                            />
                            {isVerifyingEmail && (
                              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                              </div>
                            )}
                            {emailVerificationStatus === 'valid' && !isVerifyingEmail && (
                              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                <svg className="h-4 w-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              </div>
                            )}
                            {(emailVerificationStatus === 'invalid' || emailVerificationStatus === 'error') && !isVerifyingEmail && (
                              <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                                <svg className="h-4 w-4 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                              </div>
                            )}
                          </div>
                          {emailVerificationMessage && (
                            <p className={`text-xs mt-1 ${
                              emailVerificationStatus === 'valid' ? 'text-green-600' :
                              emailVerificationStatus === 'invalid' || emailVerificationStatus === 'error' ? 'text-red-600' :
                              'text-gray-500'
                            }`}>
                              {emailVerificationMessage}
                            </p>
                          )}
                        </div>

                        {/* CC Emails Section */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            CC Emails (Optional)
                          </label>
                          <div className="space-y-2">
                            {/* Add CC Email Input */}
                            <div className="flex space-x-2">
                              <input
                                type="email"
                                value={newCcEmail}
                                onChange={(e) => setNewCcEmail(e.target.value)}
                                onKeyPress={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddCcEmail();
                                  }
                                }}
                                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                placeholder="Enter CC email address"
                              />
                              <button
                                onClick={handleAddCcEmail}
                                disabled={!newCcEmail.trim()}
                                className="px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                Add
                              </button>
                            </div>

                            {/* CC Emails List */}
                            {ccEmails.length > 0 && (
                              <div className="space-y-2">
                                {ccEmails.map((email, index) => (
                                  <div key={index} className="flex items-center justify-between bg-gray-50 rounded-lg p-2">
                                    <div className="flex items-center space-x-2">
                                      <span className="text-sm text-gray-700">{email}</span>
                                      {ccVerificationStatus[email] === 'valid' && (
                                        <svg className="h-4 w-4 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                      )}
                                      {ccVerificationStatus[email] === 'invalid' && (
                                        <svg className="h-4 w-4 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                        </svg>
                                      )}
                                      {ccVerificationStatus[email] === 'idle' && isVerifyingCc && (
                                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-red-500"></div>
                                      )}
                                    </div>
                                    <button
                                      onClick={() => handleRemoveCcEmail(email)}
                                      className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                                      title="Remove CC email"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <p className="text-sm text-blue-800">
                            <strong>Note:</strong> The recipient will receive an email with access to this note and all its attachments. Make sure the email address is correct before sharing.
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex justify-end space-x-3 mt-6">
                        <button
                          onClick={() => {
                            setShowShareModal(false);
                            setShareEmail('');
                            setCcEmails([]);
                            setNewCcEmail('');
                            setShareNote(null);
                            setEmailVerificationStatus('idle');
                            setEmailVerificationMessage('');
                            setCcVerificationStatus({});
                          }}
                          className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleShare}
                          disabled={isSharing || emailVerificationStatus !== 'valid' || ccEmails.some(email => ccVerificationStatus[email] === 'invalid')}
                          className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isSharing ? 'Sharing...' : 'Share Note'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <p>Failed to load note details</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Delete Confirmation Modal */}
          {showDeleteModal && noteToDelete && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
                <div className="p-6">
                  <div className="flex items-center mb-4">
                    <div className="p-2 bg-red-100 rounded-full mr-3">
                      <Trash2 className="h-6 w-6 text-red-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Delete Note</h3>
                  </div>
                  
                  <p className="text-gray-600 mb-6">
                    Are you sure you want to delete &quot;{noteToDelete.name}&quot;? This action cannot be undone.
                  </p>
                  
                  <div className="flex justify-end space-x-3">
                    <button
                      onClick={() => {
                        setShowDeleteModal(false);
                        setNoteToDelete(null);
                      }}
                      className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmDeleteNote}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                    >
                      Yes, Delete
                    </button>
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
