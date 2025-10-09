'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import DashboardLayout from '@/components/layout/DashboardLayout';
import { 
  ArrowLeft, 
  Edit, 
  Trash2, 
  Share2, 
  Calendar,
  Tag,
  Eye,
  EyeOff,
  Save,
  X,
  Plus,
  Upload,
  FileText,
  Download,
  Paperclip,
  Image
} from 'lucide-react';
import { formatDate, debounce } from '@/lib/utils';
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
    createdAt: string;
    updatedAt: string;
    url?: string;
  }>;
}

interface Image {
  id: number;
  name: string;
  type: string;
  s3Key: string;
  size: number;
  createdAt: string;
  updatedAt: string;
  url?: string;
}

interface Document {
  id: number;
  name: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
  updatedAt: string;
}

export default function NoteDetailPage() {
  const [note, setNote] = useState<Note | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedNote, setEditedNote] = useState<Partial<Note>>({});
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareEmail, setShareEmail] = useState('');
  const [ccEmails, setCcEmails] = useState<string[]>([]);
  const [newCcEmail, setNewCcEmail] = useState('');
  const [isSharing, setIsSharing] = useState(false);
  const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);
  const [emailVerificationStatus, setEmailVerificationStatus] = useState<'idle' | 'valid' | 'invalid' | 'error'>('idle');
  const [emailVerificationMessage, setEmailVerificationMessage] = useState('');
  const [ccVerificationStatus, setCcVerificationStatus] = useState<{[key: string]: 'idle' | 'valid' | 'invalid' | 'error'}>({});
  const [isVerifyingCc, setIsVerifyingCc] = useState(false);
  
  // Attributes management state
  const [showAttributeModal, setShowAttributeModal] = useState(false);
  const [newAttribute, setNewAttribute] = useState({ key: '', value: '' });
  const [isManagingAttributes, setIsManagingAttributes] = useState(false);
  const [editingAttribute, setEditingAttribute] = useState<string | null>(null);
  const [editingAttributeValue, setEditingAttributeValue] = useState('');
  const [showAddAttribute, setShowAddAttribute] = useState(false);
  const [visibleAttributes, setVisibleAttributes] = useState<Set<string>>(new Set());
  
  // Documents management state
  const [showDocumentModal, setShowDocumentModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [selectedImageFiles, setSelectedImageFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [editingDocument, setEditingDocument] = useState<Document | null>(null);
  const [showEditDocumentModal, setShowEditDocumentModal] = useState(false);
  const [editingImage, setEditingImage] = useState<{ id: number; name: string; url?: string } | null>(null);
  const [showEditImageModal, setShowEditImageModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDeleteDocumentModal, setShowDeleteDocumentModal] = useState(false);
  const [showDeleteImageModal, setShowDeleteImageModal] = useState(false);
  const [showDeleteAttributeModal, setShowDeleteAttributeModal] = useState(false);
  const [documentsToDelete, setDocumentsToDelete] = useState<number[]>([]);
  const [imagesToDelete, setImagesToDelete] = useState<number[]>([]);
  const [attributeToDelete, setAttributeToDelete] = useState<string>('');
  // Remove separate images state as we'll use Documents array
  
  const router = useRouter();
  const params = useParams();

  // Helper function to categorize files from Documents array
  const getImagesFromDocuments = (documents: Note['Documents']) => {
    return documents?.filter(doc => doc.type.startsWith('image/')) || [];
  };

  const getDocumentsFromDocuments = (documents: Note['Documents']) => {
    return documents?.filter(doc => !doc.type.startsWith('image/')) || [];
  };

  useEffect(() => {
    const loadNote = async () => {
      try {
        setIsLoading(true);
        const response = await notesApi.getById(params.id as string);
        // Convert string ID to number if needed
        if (response.data && typeof response.data.id === 'string') {
          response.data.id = parseInt(response.data.id);
        }
        
        if (response.success) {
          setNote(response.data);
          setEditedNote(response.data);
        } else {
          toast.error(response.message || 'Note not found');
          router.push('/dashboard/notes');
        }
      } catch (error) {
        console.error('Failed to load note:', error);
        const axiosError = error as { response?: { data?: { message?: string } } };
        toast.error(axiosError.response?.data?.message || 'Failed to load note');
        router.push('/dashboard/notes');
      } finally {
        setIsLoading(false);
      }
    };

    if (params.id) {
      loadNote();
    }
  }, [params.id, router]);

  const handleSave = async () => {
    if (!note || !editedNote) return;
    
    try {
      const response = await notesApi.update(note.id.toString(), editedNote);
      
      if (response.success) {
        setNote({ ...note, ...editedNote });
        setIsEditing(false);
        toast.success('Note updated successfully');
      } else {
        toast.error(response.message || 'Failed to update note');
      }
    } catch (error) {
      console.error('Failed to update note:', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to update note');
    }
  };

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!note) return;
    
    try {
      const response = await notesApi.delete(note.id.toString());
      
      if (response.success) {
        toast.success('Note deleted successfully');
        router.push('/dashboard/notes');
      } else {
        toast.error(response.message || 'Failed to delete note');
      }
    } catch (error) {
      console.error('Failed to delete note:', error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      toast.error(axiosError.response?.data?.message || 'Failed to delete note');
    } finally {
      setShowDeleteModal(false);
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
    if (!shareEmail.trim() || !note) {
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
        name: note.name,
        cc: ccEmails.length > 0 ? ccEmails : undefined,
        title: note.title || note.name,
        description: note.description,
        attributes: note.Attributes || [],
        documents: note.Documents?.map(doc => ({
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

  // Attribute management functions
  const handleAddAttribute = async () => {
    if (!newAttribute.key.trim() || !newAttribute.value.trim() || !note) {
      toast.error('Please fill in both key and value');
      return;
    }

    setIsManagingAttributes(true);
    try {
      const response = await notesApi.addAttributes(note.id.toString(), [
        { key: newAttribute.key, value: newAttribute.value }
      ]);

      if (response.success) {
        toast.success('Attribute added successfully');
        setNewAttribute({ key: '', value: '' });
        setShowAttributeModal(false);
        setShowAddAttribute(false);
        // Reload note to get updated attributes
        const noteResponse = await notesApi.getById(note.id.toString());
        if (noteResponse.success) {
          setNote(noteResponse.data);
        }
      } else {
        toast.error('Failed to add attribute');
      }
    } catch (error) {
      console.error('Failed to add attribute:', error);
      toast.error('Failed to add attribute');
    } finally {
      setIsManagingAttributes(false);
    }
  };

  const handleUpdateAttribute = async (key: string, newValue: string) => {
    if (!note) return;

    setIsManagingAttributes(true);
    try {
      const response = await notesApi.updateAttributes(note.id.toString(), [
        { key, value: newValue }
      ]);

      if (response.success) {
        toast.success('Attribute updated successfully');
        setEditingAttribute(null);
        setEditingAttributeValue('');
        // Reload note to get updated attributes
        const noteResponse = await notesApi.getById(note.id.toString());
        if (noteResponse.success) {
          setNote(noteResponse.data);
        }
      } else {
        toast.error('Failed to update attribute');
      }
    } catch (error) {
      console.error('Failed to update attribute:', error);
      toast.error('Failed to update attribute');
    } finally {
      setIsManagingAttributes(false);
    }
  };

  const handleStartEditAttribute = (key: string, currentValue: string) => {
    setEditingAttribute(key);
    setEditingAttributeValue(currentValue);
  };

  const handleCancelEditAttribute = () => {
    setEditingAttribute(null);
    setEditingAttributeValue('');
  };

  const handleSaveEditAttribute = (key: string) => {
    if (editingAttributeValue.trim() && editingAttributeValue !== note?.Attributes?.find(attr => attr.key === key)?.value) {
      handleUpdateAttribute(key, editingAttributeValue);
    } else {
      handleCancelEditAttribute();
    }
  };

  const toggleAttributeVisibility = (key: string) => {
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

  const handleDeleteAttribute = (key: string) => {
    if (!note) return;
    setAttributeToDelete(key);
    setShowDeleteAttributeModal(true);
  };

  const confirmDeleteAttribute = async () => {
    if (!note || !attributeToDelete) return;

    setIsManagingAttributes(true);
    try {
      const response = await notesApi.deleteAttributes(note.id.toString(), [attributeToDelete]);

      if (response.success) {
        toast.success('Attribute deleted successfully');
        // Reload note to get updated attributes
        const noteResponse = await notesApi.getById(note.id.toString());
        if (noteResponse.success) {
          setNote(noteResponse.data);
        }
      } else {
        toast.error('Failed to delete attribute');
      }
    } catch (error) {
      console.error('Failed to delete attribute:', error);
      toast.error('Failed to delete attribute');
    } finally {
      setIsManagingAttributes(false);
      setShowDeleteAttributeModal(false);
      setAttributeToDelete('');
    }
  };

  // Document management functions
  const handleUploadDocuments = async () => {
    if (selectedFiles.length === 0 || !note) {
      toast.error('Please select files to upload');
      return;
    }

    setIsUploading(true);
    try {
      const response = await notesApi.uploadDocuments(note.id.toString(), selectedFiles);

      if (response.success) {
        toast.success('Documents uploaded successfully');
        setSelectedFiles([]);
        setShowDocumentModal(false);
        // Reload note to get updated documents
        const noteResponse = await notesApi.getById(note.id.toString());
        if (noteResponse.success) {
          setNote(noteResponse.data);
        }
      } else {
        toast.error('Failed to upload documents');
      }
    } catch (error) {
      console.error('Failed to upload documents:', error);
      toast.error('Failed to upload documents');
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadImages = async () => {
    if (selectedImageFiles.length === 0 || !note) {
      toast.error('Please select images to upload');
      return;
    }

    setIsUploading(true);
    try {
      const response = await notesApi.uploadDocuments(note.id.toString(), selectedImageFiles);

      if (response.success) {
        toast.success('Images uploaded successfully');
        setSelectedImageFiles([]);
        setShowImageModal(false);
        // Reload note to get updated documents
        const noteResponse = await notesApi.getById(note.id.toString());
        if (noteResponse.success) {
          setNote(noteResponse.data);
        }
      } else {
        toast.error('Failed to upload images');
      }
    } catch (error) {
      console.error('Failed to upload images:', error);
      toast.error('Failed to upload images');
    } finally {
      setIsUploading(false);
    }
  };

  const handleEditDocument = async (documentId: number, newName: string, newFile?: File) => {
    setIsUploading(true);
    try {
      const response = await notesApi.updateDocument(documentId, newName, newFile);

      if (response.success) {
        toast.success('Document updated successfully');
        setEditingDocument(null);
        setShowEditDocumentModal(false);
        // Reload note to get updated documents
        if (note) {
          const noteResponse = await notesApi.getById(note.id.toString());
          if (noteResponse.success) {
            setNote(noteResponse.data);
          }
        }
      } else {
        toast.error('Failed to update document');
      }
    } catch (error) {
      console.error('Failed to update document:', error);
      toast.error('Failed to update document');
    } finally {
      setIsUploading(false);
    }
  };

  const handleEditImage = async (imageId: number, newName: string, newFile?: File) => {
    setIsUploading(true);
    try {
      const response = await notesApi.updateDocument(imageId, newName, newFile);

      if (response.success) {
        toast.success('Image updated successfully');
        setEditingImage(null);
        setShowEditImageModal(false);
        // Reload note to get updated documents
        if (note) {
          const noteResponse = await notesApi.getById(note.id.toString());
          if (noteResponse.success) {
            setNote(noteResponse.data);
          }
        }
      } else {
        toast.error('Failed to update image');
      }
    } catch (error) {
      console.error('Failed to update image:', error);
      toast.error('Failed to update image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocuments = async (documentIds: number[]) => {
    if (documentIds.length === 0) return;
    setDocumentsToDelete(documentIds);
    setShowDeleteDocumentModal(true);
  };

  const confirmDeleteDocuments = async () => {
    if (documentsToDelete.length === 0) return;

    setIsUploading(true);
    try {
      const response = await notesApi.deleteDocuments(documentsToDelete);

      if (response.success) {
        toast.success('Documents deleted successfully');
        // Reload note to get updated documents
        if (note) {
          const noteResponse = await notesApi.getById(note.id.toString());
          if (noteResponse.success) {
            setNote(noteResponse.data);
          }
        }
      } else {
        toast.error('Failed to delete documents');
      }
    } catch (error) {
      console.error('Failed to delete documents:', error);
      toast.error('Failed to delete documents');
    } finally {
      setIsUploading(false);
      setShowDeleteDocumentModal(false);
      setDocumentsToDelete([]);
    }
  };

  const handleDeleteImages = async (imageIds: number[]) => {
    if (imageIds.length === 0) return;
    setImagesToDelete(imageIds);
    setShowDeleteImageModal(true);
  };

  const confirmDeleteImages = async () => {
    if (imagesToDelete.length === 0) return;

    setIsUploading(true);
    try {
      const response = await notesApi.deleteDocuments(imagesToDelete);

      if (response.success) {
        toast.success('Images deleted successfully');
        // Reload note to get updated documents
        if (note) {
          const noteResponse = await notesApi.getById(note.id.toString());
          if (noteResponse.success) {
            setNote(noteResponse.data);
          }
        }
      } else {
        toast.error('Failed to delete images');
      }
    } catch (error) {
      console.error('Failed to delete images:', error);
      toast.error('Failed to delete images');
    } finally {
      setIsUploading(false);
      setShowDeleteImageModal(false);
      setImagesToDelete([]);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDownloadDocument = async (documentId: number, fileName: string, fileUrl?: string) => {
    try {
      // First try to use the direct URL if available
      if (fileUrl) {
        const link = document.createElement('a');
        link.href = fileUrl;
        link.download = fileName;
        link.target = '_blank';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success('Download started');
        return;
      }

      // Try to get the download URL from API
      try {
        const response = await notesApi.getDocumentDownloadUrl(documentId);
        if (response.success && response.data.url) {
          const link = document.createElement('a');
          link.href = response.data.url;
          link.download = fileName;
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          toast.success('Download started');
          return;
        }
      } catch {
        // URL method failed, trying direct download
      }

      // Fallback: try direct blob download
      const response = await notesApi.downloadFile(documentId);
      
      // Determine content type based on file extension
      const getContentType = (filename: string) => {
        const ext = filename.toLowerCase().split('.').pop();
        const contentTypes: { [key: string]: string } = {
          'pdf': 'application/pdf',
          'jpg': 'image/jpeg',
          'jpeg': 'image/jpeg',
          'png': 'image/png',
          'gif': 'image/gif',
          'webp': 'image/webp',
          'svg': 'image/svg+xml',
          'doc': 'application/msword',
          'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'xls': 'application/vnd.ms-excel',
          'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'ppt': 'application/vnd.ms-powerpoint',
          'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'txt': 'text/plain'
        };
        return contentTypes[ext || ''] || 'application/octet-stream';
      };
      
      // Create blob from response
      const blob = new Blob([response.data], { 
        type: response.headers['content-type'] || getContentType(fileName)
      });
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Download started');
    } catch (error) {
      console.error('Download failed:', error);
      toast.error('Failed to download file');
    }
  };

  if (isLoading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="animate-pulse space-y-6">
            <div className="h-8 bg-gray-200 rounded w-1/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="space-y-4">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              <div className="h-4 bg-gray-200 rounded w-4/6"></div>
            </div>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  if (!note) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <div className="text-center py-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Note not found</h2>
            <button
              onClick={() => router.push('/dashboard/notes')}
              className="text-red-600 hover:text-red-700"
            >
              Back to Notes
            </button>
          </div>
        </DashboardLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <div className="max-w-6xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.push('/dashboard/notes')}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeft className="h-5 w-5 mr-2" />
                Back to Notes
              </button>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowShareModal(true)}
                className="flex items-center px-3 py-2 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
              >
                <Share2 className="h-4 w-4 mr-2" />
                Share
              </button>
              
              {!isEditing ? (
                <>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="flex items-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex items-center px-3 py-2 text-sm bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      setEditedNote(note);
                    }}
                    className="flex items-center px-3 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex items-center px-3 py-2 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Note Content */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            {/* Title */}
            <div className="mb-6">
              {isEditing ? (
                <input
                  type="text"
                  value={editedNote.name || ''}
                  onChange={(e) => setEditedNote({ ...editedNote, name: e.target.value })}
                  className="w-full text-3xl font-bold text-gray-900 border-none outline-none focus:ring-0"
                  placeholder="Note name"
                />
              ) : (
                <h1 className="text-3xl font-bold text-gray-900">{note.name}</h1>
              )}
            </div>

            {/* Subtitle */}
            <div className="mb-6">
              {isEditing ? (
                <input
                  type="text"
                  value={editedNote.title || ''}
                  onChange={(e) => setEditedNote({ ...editedNote, title: e.target.value })}
                  className="w-full text-xl text-gray-600 border-none outline-none focus:ring-0"
                  placeholder="Note title/subtitle"
                />
              ) : (
                note.title && (
                  <h2 className="text-xl text-gray-600 font-medium">{note.title}</h2>
                )
              )}
            </div>

            {/* Meta Information */}
            <div className="flex flex-wrap items-center gap-6 mb-6 pb-6 border-b border-gray-200">
              <div className="flex items-center text-sm text-gray-600">
                <Calendar className="h-4 w-4 mr-2" />
                Created {formatDate(note.createdAt)}
              </div>
              <div className="flex items-center text-sm text-gray-600">
                <Calendar className="h-4 w-4 mr-2" />
                Updated {formatDate(note.updatedAt)}
              </div>
              <div className="flex items-center text-sm text-gray-600">
                {note.Attributes?.some(attr => attr.key === 'visibility' && attr.value === 'public') ? (
                  <Eye className="h-4 w-4 mr-2 text-green-600" />
                ) : (
                  <EyeOff className="h-4 w-4 mr-2 text-gray-600" />
                )}
                {note.Attributes?.some(attr => attr.key === 'visibility' && attr.value === 'public') ? 'Public' : 'Private'}
              </div>
            </div>

            {/* Attributes Section */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <div className="p-2 bg-red-100 rounded-lg mr-3">
                    <Tag className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">Attributes</h3>
                    <p className="text-sm text-gray-500">Manage note properties and metadata</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowAddAttribute(true)}
                  className="flex items-center px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all duration-200 shadow-sm hover:shadow-md"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Attribute
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {note.Attributes?.map((attr) => (
                  <div key={attr.key} className="group bg-gradient-to-br from-white to-gray-50 rounded-xl p-5 border border-gray-200 hover:border-red-200 hover:shadow-md transition-all duration-200">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center">
                        <div className="p-1.5 bg-red-100 rounded-md mr-2">
                          <Tag className="h-3 w-3 text-red-600" />
                        </div>
                        <span className="text-sm font-semibold text-gray-800 capitalize">{attr.key}</span>
                      </div>
                      <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => toggleAttributeVisibility(attr.key)}
                          className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-md transition-colors"
                          title={visibleAttributes.has(attr.key) ? "Hide value" : "Show value"}
                        >
                          {visibleAttributes.has(attr.key) ? (
                            <EyeOff className="h-3 w-3" />
                          ) : (
                            <Eye className="h-3 w-3" />
                          )}
                        </button>
                        <button
                          onClick={() => handleStartEditAttribute(attr.key, attr.value)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                          title="Edit attribute"
                        >
                          <Edit className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteAttribute(attr.key)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                          title="Delete attribute"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    
                    {editingAttribute === attr.key ? (
                      <div className="space-y-2">
                  <input
                    type="text"
                          value={editingAttributeValue}
                          onChange={(e) => setEditingAttributeValue(e.target.value)}
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                          placeholder="Enter value"
                          autoFocus
                        />
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleSaveEditAttribute(attr.key)}
                            disabled={isManagingAttributes}
                            className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-md hover:bg-green-200 transition-colors disabled:opacity-50"
                          >
                            {isManagingAttributes ? 'Saving...' : 'Save'}
                          </button>
                          <button
                            onClick={handleCancelEditAttribute}
                            className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-gray-600 break-all bg-gray-50 rounded-lg px-3 py-2 border border-gray-100">
                        {visibleAttributes.has(attr.key) ? attr.value : maskValue(attr.value)}
                      </p>
                    )}
                  </div>
                ))}
                
                {/* Add New Attribute Card */}
                {showAddAttribute && (
                  <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-5 border-2 border-dashed border-blue-200">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-blue-800">New Attribute</span>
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
                        disabled={isManagingAttributes || !newAttribute.key.trim() || !newAttribute.value.trim()}
                        className="w-full px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isManagingAttributes ? 'Adding...' : 'Add Attribute'}
                      </button>
                    </div>
                  </div>
                )}
                
                {(!note.Attributes || note.Attributes.length === 0) && !showAddAttribute && (
                  <div className="col-span-full text-center py-12">
                    <div className="p-4 bg-gray-50 rounded-full w-16 h-16 mx-auto mb-4 flex items-center justify-center">
                      <Tag className="h-8 w-8 text-gray-400" />
                    </div>
                    <h4 className="text-lg font-medium text-gray-900 mb-2">No attributes yet</h4>
                    <p className="text-gray-500 mb-4">Add attributes to organize and categorize your note</p>
                  </div>
                )}
              </div>
            </div>

            {/* Documents Section */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <Paperclip className="h-4 w-4 mr-2 text-gray-600" />
                  <span className="text-lg font-medium text-gray-700">Documents</span>
                </div>
                <button
                  onClick={() => setShowDocumentModal(true)}
                  className="flex items-center px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors"
                >
                  <Upload className="h-4 w-4 mr-1" />
                  Upload Documents
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {getDocumentsFromDocuments(note.Documents)?.map((doc) => (
                  <div key={doc.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center">
                        <FileText className="h-5 w-5 text-gray-400 mr-2" />
                        <div>
                          <p className="text-sm font-medium text-gray-700 truncate">{doc.name}</p>
                          <p className="text-xs text-gray-500">{formatFileSize(doc.size)}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handleDownloadDocument(doc.id, doc.name, doc.url)}
                          className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                          title="Download document"
                        >
                          <Download className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => {
                            // Convert the document to the expected format
                            const documentForEdit = {
                              id: doc.id,
                              name: doc.name,
                              fileName: doc.name,
                              fileSize: doc.size,
                              mimeType: doc.type,
                              createdAt: doc.createdAt,
                              updatedAt: doc.updatedAt
                            };
                            setEditingDocument(documentForEdit);
                            setShowEditDocumentModal(true);
                          }}
                          className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                          title="Edit document"
                        >
                          <Edit className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => handleDeleteDocuments([doc.id])}
                          className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                          title="Delete document"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500">Uploaded {formatDate(doc.createdAt)}</p>
                  </div>
                ))}
                {(!note.Documents || getDocumentsFromDocuments(note.Documents).length === 0) && (
                  <div className="col-span-full text-center py-8 text-gray-500">
                    <Paperclip className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p>No documents uploaded yet</p>
                  </div>
                )}
              </div>
            </div>

            {/* Images Section */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <Image className="h-4 w-4 mr-2 text-gray-600" />
                  <span className="text-lg font-medium text-gray-700">Images</span>
                </div>
                <button
                  onClick={() => setShowImageModal(true)}
                  className="flex items-center px-3 py-1 text-sm bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors"
                >
                  <Upload className="h-4 w-4 mr-1" />
                  Upload Images
                </button>
              </div>
              
              {getImagesFromDocuments(note.Documents).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getImagesFromDocuments(note.Documents).map((image) => (
                    <div key={image.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="mb-3">
                        <img 
                          src={image.url || `/api/v2/images/${image.id}/url`}
                          alt={image.name}
                          className="w-full h-32 object-cover rounded border"
                          onError={(e) => {
                            // Fallback to a placeholder if image fails to load
                            e.currentTarget.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZGRkIi8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk5OSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkltYWdlPC90ZXh0Pjwvc3ZnPg==';
                          }}
                        />
                      </div>
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center">
                          <Image className="h-4 w-4 text-gray-400 mr-2" />
                          <div>
                            <p className="text-sm font-medium text-gray-700 truncate">{image.name}</p>
                            <p className="text-xs text-gray-500">{formatFileSize(image.size)}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1">
                          <button
                            onClick={() => handleDownloadDocument(image.id, image.name, image.url)}
                            className="p-1 text-gray-400 hover:text-green-600 transition-colors"
                            title="Download image"
                          >
                            <Download className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => {
                              setEditingImage(image);
                              setShowEditImageModal(true);
                            }}
                            className="p-1 text-gray-400 hover:text-blue-600 transition-colors"
                            title="Edit image"
                          >
                            <Edit className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteImages([image.id])}
                            className="p-1 text-gray-400 hover:text-red-600 transition-colors"
                            title="Delete image"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">Uploaded {formatDate(image.createdAt)}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Image className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p>No images uploaded yet</p>
                </div>
              )}
            </div>

            {/* Content */}
            <div className="prose max-w-none">
              {isEditing ? (
                <textarea
                  value={editedNote.description || ''}
                  onChange={(e) => setEditedNote({ ...editedNote, description: e.target.value })}
                  rows={20}
                  className="w-full border border-gray-300 rounded-lg p-4 focus:ring-2 focus:ring-red-500 focus:border-transparent font-mono text-sm"
                  placeholder="Note description"
                />
              ) : (
                <div className="whitespace-pre-wrap text-gray-700 leading-relaxed">
                  {note.description}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Add Attribute Modal */}
        {showAttributeModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Add New Attribute</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Key
                    </label>
                    <input
                      type="text"
                      value={newAttribute.key}
                      onChange={(e) => setNewAttribute({ ...newAttribute, key: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="e.g., priority, status, department"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Value
                    </label>
                    <input
                      type="text"
                      value={newAttribute.value}
                      onChange={(e) => setNewAttribute({ ...newAttribute, value: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                      placeholder="e.g., high, active, IT"
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowAttributeModal(false);
                      setNewAttribute({ key: '', value: '' });
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddAttribute}
                    disabled={isManagingAttributes}
                    className="px-4 py-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-colors disabled:opacity-50"
                  >
                    {isManagingAttributes ? 'Adding...' : 'Add Attribute'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Upload Documents Modal */}
        {showDocumentModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Documents</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Documents
                    </label>
                    <input
                      type="file"
                      multiple
                      onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      accept=".pdf,.doc,.docx,.txt,.xlsx,.xls,.ppt,.pptx"
                    />
                    <p className="text-xs text-gray-500 mt-1">Supported formats: PDF, DOC, DOCX, TXT, XLSX, XLS, PPT, PPTX</p>
                  </div>
                  
                  {selectedFiles.length > 0 && (
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-sm font-medium text-gray-700 mb-2">Selected documents:</p>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {selectedFiles.map((file, index) => (
                          <li key={index}>• {file.name} ({formatFileSize(file.size)})</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowDocumentModal(false);
                      setSelectedFiles([]);
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUploadDocuments}
                    disabled={isUploading || selectedFiles.length === 0}
                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-colors disabled:opacity-50"
                  >
                    {isUploading ? 'Uploading...' : 'Upload Documents'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Upload Images Modal */}
        {showImageModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Upload Images</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Select Images
                    </label>
                    <input
                      type="file"
                      multiple
                      onChange={(e) => setSelectedImageFiles(Array.from(e.target.files || []))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                      accept="image/*"
                    />
                    <p className="text-xs text-gray-500 mt-1">Supported formats: JPG, PNG, GIF, WEBP, SVG</p>
                  </div>
                  
                  {selectedImageFiles.length > 0 && (
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-sm font-medium text-gray-700 mb-2">Selected images:</p>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {selectedImageFiles.map((file, index) => (
                          <li key={index}>• {file.name} ({formatFileSize(file.size)})</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowImageModal(false);
                      setSelectedImageFiles([]);
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleUploadImages}
                    disabled={isUploading || selectedImageFiles.length === 0}
                    className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-colors disabled:opacity-50"
                  >
                    {isUploading ? 'Uploading...' : 'Upload Images'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Document Modal */}
        {showEditDocumentModal && editingDocument && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Document</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Document Name
                    </label>
                    <input
                      type="text"
                      defaultValue={editingDocument.name}
                      id="editDocumentName"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Replace File (Optional)
                    </label>
                    <input
                      type="file"
                      id="editDocumentFile"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowEditDocumentModal(false);
                      setEditingDocument(null);
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      const nameInput = document.getElementById('editDocumentName') as HTMLInputElement;
                      const fileInput = document.getElementById('editDocumentFile') as HTMLInputElement;
                      const newName = nameInput.value;
                      const newFile = fileInput.files?.[0];
                      
                      if (newName.trim()) {
                        handleEditDocument(editingDocument.id, newName, newFile);
                      }
                    }}
                    disabled={isUploading}
                    className="px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-lg hover:from-blue-600 hover:to-blue-700 transition-colors disabled:opacity-50"
                  >
                    {isUploading ? 'Updating...' : 'Update Document'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Edit Image Modal */}
        {showEditImageModal && editingImage && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Edit Image</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Image Name
                    </label>
                    <input
                      type="text"
                      defaultValue={editingImage.name}
                      id="editImageName"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Replace Image (Optional)
                    </label>
                    <input
                      type="file"
                      id="editImageFile"
                      accept="image/*"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                </div>
                
                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setShowEditImageModal(false);
                      setEditingImage(null);
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      const nameInput = document.getElementById('editImageName') as HTMLInputElement;
                      const fileInput = document.getElementById('editImageFile') as HTMLInputElement;
                      const newName = nameInput.value;
                      const newFile = fileInput.files?.[0];
                      
                      if (newName.trim()) {
                        handleEditImage(editingImage.id, newName, newFile);
                      }
                    }}
                    disabled={isUploading}
                    className="px-4 py-2 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 transition-colors disabled:opacity-50"
                  >
                    {isUploading ? 'Updating...' : 'Update Image'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Share Modal */}
        {showShareModal && note && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Share Note</h3>
                
                <p className="text-sm text-gray-600 mb-6">
                  Share &quot;{note.name}&quot;{note.title && ` - ${note.title}`} with another user via email.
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
              </div>
            </div>
          </div>
        )}

        {/* Delete Confirmation Modal */}
        {showDeleteModal && note && (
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
                  Are you sure you want to delete &quot;{note.name}&quot;{note.title && ` - ${note.title}`}? This action cannot be undone.
                </p>
                
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDelete}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    Yes, Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Document Confirmation Modal */}
        {showDeleteDocumentModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center mb-4">
                  <div className="p-2 bg-red-100 rounded-full mr-3">
                    <Trash2 className="h-6 w-6 text-red-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Delete Document(s)</h3>
                </div>
                
                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete {documentsToDelete.length} document(s)? This action cannot be undone.
                </p>
                
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => {
                      setShowDeleteDocumentModal(false);
                      setDocumentsToDelete([]);
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDeleteDocuments}
                    disabled={isUploading}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    {isUploading ? 'Deleting...' : 'Yes, Delete'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Image Confirmation Modal */}
        {showDeleteImageModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center mb-4">
                  <div className="p-2 bg-red-100 rounded-full mr-3">
                    <Trash2 className="h-6 w-6 text-red-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Delete Image(s)</h3>
                </div>
                
                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete {imagesToDelete.length} image(s)? This action cannot be undone.
                </p>
                
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => {
                      setShowDeleteImageModal(false);
                      setImagesToDelete([]);
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDeleteImages}
                    disabled={isUploading}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    {isUploading ? 'Deleting...' : 'Yes, Delete'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Attribute Confirmation Modal */}
        {showDeleteAttributeModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-md w-full">
              <div className="p-6">
                <div className="flex items-center mb-4">
                  <div className="p-2 bg-red-100 rounded-full mr-3">
                    <Trash2 className="h-6 w-6 text-red-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Delete Attribute</h3>
                </div>
                
                <p className="text-gray-600 mb-6">
                  Are you sure you want to delete the &quot;{attributeToDelete}&quot; attribute? This action cannot be undone.
                </p>
                
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => {
                      setShowDeleteAttributeModal(false);
                      setAttributeToDelete('');
                    }}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={confirmDeleteAttribute}
                    disabled={isManagingAttributes}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                  >
                    {isManagingAttributes ? 'Deleting...' : 'Yes, Delete'}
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