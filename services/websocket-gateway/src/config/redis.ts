import Redis from 'ioredis';
import { env } from './env';

class RedisConfig {
  private subscriber: Redis;

  constructor() {
    this.subscriber = new Redis(env.REDIS_URL);
    
    this.subscriber.on('connect', () => {
      console.log('[INFO] Redis subscriber connected');
    });

    this.subscriber.on('error', (error) => {
      console.error('[ERROR] Redis subscriber error:', error);
    });
  }

  getSubscriber(): Redis {
    return this.subscriber;
  }

  async disconnect(): Promise<void> {
    await this.subscriber.quit();
    console.log('[INFO] Redis subscriber disconnected');
  }
}

export const redisConfig = new RedisConfig();