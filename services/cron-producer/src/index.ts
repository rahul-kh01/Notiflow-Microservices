import { app } from './app';
import { logger } from './utils/logger';

// Graceful shutdown handling
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  app.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  app.stop();
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught exception', error);
  app.stop();
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled rejection', reason, {
    promise: promise.toString(),
  });
  app.stop();
  process.exit(1);
});

// Start the service
try {
  app.start();
} catch (error) {
  logger.error('Failed to start Cron Producer service', error);
  process.exit(1);
}