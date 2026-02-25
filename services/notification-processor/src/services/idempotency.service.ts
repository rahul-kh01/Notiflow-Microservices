import { redisClient } from '../infra/redis.client';

class IdempotencyService {
  async isProcessed(eventId: string): Promise<boolean> {
    try {
      const processed = await redisClient.checkIdempotency(eventId);
      if (processed) {
        console.log(`[INFO] Event ${eventId} already processed, skipping`);
      }
      return processed;
    } catch (error) {
      console.error(`[ERROR] Idempotency check failed for ${eventId}:`, error);
      return false; // Fail safe: assume not processed
    }
  }

  async markProcessed(eventId: string): Promise<void> {
    try {
      await redisClient.markProcessed(eventId);
      console.log(`[INFO] Event ${eventId} marked as processed`);
    } catch (error) {
      console.error(`[ERROR] Failed to mark ${eventId} as processed:`, error);
      throw error;
    }
  }
}

export const idempotencyService = new IdempotencyService();