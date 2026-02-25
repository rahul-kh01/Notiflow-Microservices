import { redisConfig } from '../config/redis';
import { notificationHandler } from '../handlers/notification.handler';

class RedisSubscriber {
  private subscriber = redisConfig.getSubscriber();

  async start(): Promise<void> {
    try {
      // Subscribe to all user notification channels using pattern
      await this.subscriber.psubscribe('ws.notifications.*');
      
      this.subscriber.on('pmessage', (pattern, channel, message) => {
        try {
          // Extract userId from channel: ws.notifications.{userId}
          const userId = channel.split('.').pop();
          if (!userId) {
            console.error('[ERROR] Invalid channel format:', channel);
            return;
          }

          const notification = JSON.parse(message);
          notificationHandler.handleNotification(userId, notification);
        } catch (error) {
          console.error('[ERROR] Failed to process Redis message:', error);
        }
      });

      console.log('[INFO] Redis subscriber started, listening for notifications');
    } catch (error) {
      console.error('[ERROR] Failed to start Redis subscriber:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    try {
      await this.subscriber.punsubscribe('ws.notifications.*');
      console.log('[INFO] Redis subscriber stopped');
    } catch (error) {
      console.error('[ERROR] Error stopping Redis subscriber:', error);
    }
  }
}

export const redisSubscriber = new RedisSubscriber();