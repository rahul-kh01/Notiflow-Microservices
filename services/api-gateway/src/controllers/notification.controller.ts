import { Response } from 'express';
import { ResponseUtil } from '../utils/response';
import { asyncHandler } from '../middlewares/error.middleware';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { notificationRepository } from '../repositories/notification.repository';

class NotificationController {
  getNotifications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    console.log('[DEBUG] API Gateway notification endpoint called');
    console.log('[DEBUG] Request headers:', req.headers.authorization?.substring(0, 30));
    
    // Only USER role can access notifications
    if (!req.user || req.user.role !== 'USER') {
      console.log('[DEBUG] Access denied - role check failed:', req.user?.role);
      return ResponseUtil.error(res, 'Access denied. USER role required.', 403, 'FORBIDDEN');
    }

    // userId must come from JWT, not query params
    const userId = req.user.userId;
    if (!userId) {
      console.log('[DEBUG] No userId in token');
      return ResponseUtil.unauthorized(res, 'Invalid token: missing userId');
    }

    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100); // Cap at 100

    try {
      console.log('[DEBUG] Fetching notifications for userId:', userId);
      
      const { notifications, total } = await notificationRepository.fetchByUserId(userId, page, limit);
      
      console.log('[DEBUG] Found notifications:', {
        count: notifications.length,
        total,
        userId,
        sampleNotification: notifications[0] ? {
          id: notifications[0]._id,
          userId: notifications[0].userId,
          type: notifications[0].type
        } : null
      });

      const result = {
        data: notifications.map(notification => ({
          id: notification._id.toString(),
          userId: notification.userId,
          type: notification.type,
          payload: notification.payload,
          status: notification.status,
          createdAt: notification.createdAt
        })),
        page,
        limit,
        total
      };

      return ResponseUtil.success(res, result, 'Notifications retrieved successfully');
    } catch (error) {
      console.error('[ERROR] Failed to fetch notifications for user:', userId, error);
      return ResponseUtil.internalError(res, 'Failed to retrieve notifications');
    }
  });

  deleteAllNotifications = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    console.log('[DEBUG] Delete all notifications endpoint called');
    
    // Only USER role can delete notifications
    if (!req.user || req.user.role !== 'USER') {
      console.log('[DEBUG] Access denied - role check failed:', req.user?.role);
      return ResponseUtil.error(res, 'Access denied. USER role required.', 403, 'FORBIDDEN');
    }

    const userId = req.user.userId;
    if (!userId) {
      console.log('[DEBUG] No userId in token');
      return ResponseUtil.unauthorized(res, 'Invalid token: missing userId');
    }

    try {
      console.log('[DEBUG] Deleting all notifications for userId:', userId);
      
      const deletedCount = await notificationRepository.deleteAllByUserId(userId);
      
      console.log('[DEBUG] Deleted notifications count:', deletedCount);

      return ResponseUtil.success(res, { deletedCount }, 'All notifications deleted successfully');
    } catch (error) {
      console.error('[ERROR] Failed to delete notifications for user:', userId, error);
      return ResponseUtil.internalError(res, 'Failed to delete notifications');
    }
  });
}

export const notificationController = new NotificationController();