import { app } from './app';
import { env } from '@/config/env';
import { connectRedis } from '@/config/redis';
import { mongoConnection } from '@/config/mongo';

const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB
    await mongoConnection.connect();
    console.log('✅ MongoDB connected successfully');
    
    // Connect to Redis
    await connectRedis();
    console.log('✅ Redis connected successfully');

    // Start HTTP server
    const server = app.listen(env.PORT, () => {
      console.log(`🚀 API Gateway running on port ${env.PORT}`);
      console.log(`📊 Environment: ${env.NODE_ENV}`);
      console.log(`🔗 Event Producer Service: ${env.EVENT_PRODUCER_SERVICE_URL}`);
      console.log(`🔗 Notification Service: ${env.NOTIFICATION_SERVICE_URL}`);
    });

    // Graceful shutdown
    const gracefulShutdown = (signal: string) => {
      console.log(`\n${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await mongoConnection.disconnect();
        console.log('✅ HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

startServer();