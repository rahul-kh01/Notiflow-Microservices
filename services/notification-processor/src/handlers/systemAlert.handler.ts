import { userRepository } from '../repositories/user.repository';

export interface AdminEvent {
  eventId: string;
  type: 'SYSTEM_ALERT' | 'FEATURE_ANNOUNCEMENT' | 'MAINTENANCE_NOTICE' | 'SERVICE_OUTAGE';
  payload: {
    message: string;
  };
  timestamp: number;
}

export interface NotificationIntent {
  userId: string;
  type: string;
  payload: {
    message: string;
  };
}

class SystemAlertHandler {
  async handleAdminEvent(event: AdminEvent): Promise<NotificationIntent[]> {
    const { type, payload } = event;

    try {
      // Fetch all userIds from database
      const userIds = await userRepository.getAllUserIds();
      
      console.log(`[INFO] Creating ${type} fan-out for ${userIds.length} users`);

      // Build notification intent for each user
      const intents: NotificationIntent[] = userIds.map(userId => ({
        userId,
        type,
        payload: {
          message: payload.message,
        },
      }));

      return intents;
    } catch (error) {
      console.error(`[ERROR] Failed to create ${type} fan-out:`, error);
      throw error;
    }
  }
}

export const systemAlertHandler = new SystemAlertHandler();