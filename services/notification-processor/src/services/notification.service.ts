import { NotificationEvent } from '../dto/NotificationEvent.dto';
import { NotificationIntent } from '../handlers/systemAlert.handler';
import { notificationRepository } from '../repositories/notification.repository';
import { redisClient } from '../infra/redis.client';

class NotificationService {
  async processNotification(event: NotificationEvent): Promise<void> {
    const { eventId, userId, type, payload } = event;

    try {
      // Create notification in MongoDB
      const notification = await notificationRepository.create({
        userId,
        type,
        payload,
      });

      console.log(`[INFO] Notification processed: ${eventId}`);

      // Trigger real-time delivery via Redis Pub/Sub
      try {
        await redisClient.publishNotification(userId, {
          id: notification._id.toString(),
          userId: notification.userId,
          type: notification.type,
          payload: notification.payload,
          createdAt: notification.createdAt,
        });

        console.log(`[INFO] Real-time notification published for ${userId}`);
      } catch (redisError) {
        // Redis failure is not critical - notification is already persisted
        console.warn(`[WARN] Failed to publish real-time notification for ${eventId}:`, redisError);
      }

    } catch (error) {
      console.error(`[ERROR] Failed to process notification ${eventId}:`, error);
      throw error;
    }
  }

  async processFanOutIntents(eventId: string, intents: NotificationIntent[]): Promise<void> {
    console.log(`[INFO] Processing fan-out for ${intents.length} users`);
    
    let successCount = 0;
    let failureCount = 0;

    // Process intents sequentially to avoid overwhelming the database
    for (const intent of intents) {
      try {
        // Create notification in MongoDB
        const notification = await notificationRepository.create({
          userId: intent.userId,
          type: intent.type,
          payload: intent.payload,
        });

        // Publish Redis message for real-time delivery
        try {
          await redisClient.publishNotification(intent.userId, {
            id: notification._id.toString(),
            userId: notification.userId,
            type: notification.type,
            payload: notification.payload,
            createdAt: notification.createdAt,
          });
          
          successCount++;
        } catch (redisError) {
          // Redis failure is not critical - notification is already persisted
          console.warn(`[WARN] Failed to publish real-time notification for user ${intent.userId}:`, redisError);
          successCount++; // Still count as success since notification is persisted
        }

      } catch (error) {
        failureCount++;
        console.error(`[ERROR] Failed to process fan-out intent for user ${intent.userId}:`, error);
        // Continue with remaining users - do not fail entire fan-out
      }
    }

    console.log(`[INFO] Fan-out completed for event ${eventId}: ${successCount} success, ${failureCount} failures`);
    
    // If too many failures, consider this a critical error
    if (failureCount > intents.length * 0.1) { // More than 10% failure rate
      throw new Error(`Fan-out had high failure rate: ${failureCount}/${intents.length} failed`);
    }
  }
}

export const notificationService = new NotificationService();