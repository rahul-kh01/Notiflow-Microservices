import { Notification, INotification } from '../models/Notification.model';

export interface CreateNotificationData {
  userId: string;
  type: string;
  payload: Record<string, any>;
}

class NotificationRepository {
  async create(data: CreateNotificationData): Promise<INotification> {
    try {
      const notification = new Notification(data);
      const saved = await notification.save();
      console.log(`[INFO] Notification created: ${saved._id}`);
      return saved;
    } catch (error) {
      console.error('[ERROR] Failed to create notification:', error);
      throw error;
    }
  }
}

export const notificationRepository = new NotificationRepository();