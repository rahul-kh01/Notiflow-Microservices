import { config } from '../config';
import { tokenManager } from '../auth/token';
import { NotificationListResponse, ApiResponse } from '../../types/notification';

export const notificationsApi = {
  async getNotifications(page = 1, limit = 20): Promise<NotificationListResponse> {
    const token = tokenManager.get();
    if (!token) {
      console.error('[API] No authentication token available');
      throw new Error('No authentication token');
    }

    // Decode token to see userId
    const decoded = tokenManager.decode();
    console.log('[API] Decoded token:', decoded);
    console.log('[API] UserId from token:', decoded?.userId);

    console.log('[API] Fetching notifications with token:', token.substring(0, 20) + '...');
    console.log('[API] API URL:', `${config.API_URL}/notifications?page=${page}&limit=${limit}`);

    const response = await fetch(
      `${config.API_URL}/notifications?page=${page}&limit=${limit}`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('[API] Response status:', response.status);
    console.log('[API] Response ok:', response.ok);

    const data: ApiResponse<NotificationListResponse> = await response.json();
    console.log('[API] Response data:', data);

    if (!response.ok || !data.success) {
      console.error('[API] Request failed:', data.message);
      throw new Error(data.message || 'Failed to fetch notifications');
    }

    return data.data!;
  },
};