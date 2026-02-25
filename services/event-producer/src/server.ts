import { app } from './app';
import { env } from './config/env';
import { kafkaConfig } from './config/kafka';
import { logger } from './utils/logger';

const startServer = async (): Promise<void> => {
  try {
    // Connect to Kafka
    await kafkaConfig.connect();
    logger.info('Kafka connection established');

    // Start HTTP server
    const server = app.listen(env.PORT, () => {
      logger.info('Event Producer Service started', {
        port: env.PORT,
        environment: env.NODE_ENV,
        kafkaBrokers: env.KAFKA_BROKERS,
        kafkaTopic: env.KAFKA_TOPIC,
      });
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info(`${signal} received. Shutting down gracefully...`);
      
      server.close(async () => {
        try {
          await kafkaConfig.disconnect();
          logger.info('Server shutdown completed');
          process.exit(0);
        } catch (error) {
          logger.error('Error during shutdown', error);
          process.exit(1);
        }
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error('Failed to start server', error);
    process.exit(1);
  }
};

startServer();