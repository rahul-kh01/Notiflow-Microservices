'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useNotifications } from '../../hooks/useNotifications';
import { useAuth } from '../../hooks/useAuth';
import { tokenManager } from '../../lib/auth/token';
import NotificationList from '../../components/NotificationList';

export default function InboxPage() {
  const { notifications, isLoading, error, refetch } = useNotifications();
  const { user, logout, isLoading: authLoading } = useAuth();
  const [isDeleting, setIsDeleting] = useState(false);
  const router = useRouter();

  const handleDeleteAll = async () => {
    if (notifications.length === 0) return;
    
    setIsDeleting(true);
    try {
      const token = tokenManager.get();
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/notifications`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        // Refresh notifications list
        refetch();
      } else {
        console.error('Failed to delete notifications');
      }
    } catch (error) {
      console.error('Error deleting notifications:', error);
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    if (authLoading) return; // Wait for auth to load
    
    if (!user) {
      router.push('/login');
      return;
    }
    
    if (user.role !== 'USER') {
      router.push('/admin');
      return;
    }
  }, [user, router, authLoading]);

  // Show loading while auth is being checked
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-sm text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user || user.role !== 'USER') {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-lg font-semibold text-gray-900">NotiFlow</h1>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-700">{user.email}</span>
            <button
              onClick={logout}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white border border-gray-300 rounded-md p-6">
          {/* Page Header */}
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-semibold text-gray-900 tracking-wide">
              NOTIFICATIONS
            </h2>
            {notifications.length > 0 && (
              <button
                onClick={handleDeleteAll}
                disabled={isDeleting}
                className="text-sm text-gray-600 hover:text-gray-900 disabled:opacity-50"
              >
                {isDeleting ? 'Clearing...' : 'Seen'}
              </button>
            )}
          </div>

          {/* Notification List */}
          <NotificationList
            notifications={notifications}
            isLoading={isLoading}
            error={error}
          />
        </div>
      </div>
    </div>
  );
}