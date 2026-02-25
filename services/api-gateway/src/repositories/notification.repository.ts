import { Notification, INotification } from '../models/notification.model';

export interface NotificationQueryResult {
  notifications: INotification[];
  total: number;
}

class NotificationRepository {
  async fetchByUserId(userId: string, page: number, limit: number): Promise<NotificationQueryResult> {
    try {
      const skip = (page - 1) * limit;
      
      const [notifications, total] = await Promise.all([
        Notification.find({ userId })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        Notification.countDocuments({ userId })
      ]);

      return {
        notifications: notifications as INotification[],
        total
      };
    } catch (error) {
      console.error('[ERROR] Failed to fetch notifications:', error);
      throw error;
    }
  }

  async deleteAllByUserId(userId: string): Promise<number> {
    try {
      const result = await Notification.deleteMany({ userId });
      return result.deletedCount || 0;
    } catch (error) {
      console.error('[ERROR] Failed to delete notifications:', error);
      throw error;
    }
  }
}

export const notificationRepository = new NotificationRepository();