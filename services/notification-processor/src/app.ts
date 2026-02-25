import { mongoConnection } from './infra/mongo.connection';
import { kafkaConsumer } from './infra/kafka.consumer';
import { redisClient } from './infra/redis.client';
import { notificationHandler } from './handlers/notification.handler';

class App {
  async start(): Promise<void> {
    try {
      // Connect to MongoDB
      await mongoConnection.connect();

      // Connect to Kafka
      await kafkaConsumer.connect();

      // Start consuming messages
      await kafkaConsumer.startConsuming(notificationHandler.handleMessage.bind(notificationHandler));

      console.log('[INFO] Notification Processor started successfully');

    } catch (error) {
      console.error('[ERROR] Failed to start Notification Processor:', error);
      await this.shutdown();
      process.exit(1);
    }
  }

  async shutdown(): Promise<void> {
    console.log('[INFO] Shutting down Notification Processor...');

    try {
      await kafkaConsumer.disconnect();
      await redisClient.disconnect();
      await mongoConnection.disconnect();
      
      console.log('[INFO] Notification Processor shutdown completed');
    } catch (error) {
      console.error('[ERROR] Error during shutdown:', error);
    }
  }

  setupGracefulShutdown(): void {
    const gracefulShutdown = (signal: string) => {
      console.log(`[INFO] ${signal} received. Initiating graceful shutdown...`);
      this.shutdown().then(() => {
        process.exit(0);
      }).catch(() => {
        process.exit(1);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  }
}

export const app = new App();