import Redis from 'ioredis';

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

class RedisClient {
  private client: Redis;

  constructor() {
    this.client = new Redis(REDIS_URL);
    
    this.client.on('connect', () => {
      console.log('[INFO] Redis connected');
    });

    this.client.on('error', (error) => {
      console.error('[ERROR] Redis error:', error);
    });
  }

  async checkIdempotency(eventId: string): Promise<boolean> {
    const key = `event:${eventId}`;
    const exists = await this.client.exists(key);
    return exists === 1;
  }

  async markProcessed(eventId: string): Promise<void> {
    const key = `event:${eventId}`;
    await this.client.setex(key, 86400, 'processed'); // 24 hours TTL
  }

  async publishNotification(userId: string, notification: any): Promise<void> {
    const channel = `ws.notifications.${userId}`;
    await this.client.publish(channel, JSON.stringify(notification));
  }

  async disconnect(): Promise<void> {
    await this.client.quit();
    console.log('[INFO] Redis disconnected');
  }
}

export const redisClient = new RedisClient();