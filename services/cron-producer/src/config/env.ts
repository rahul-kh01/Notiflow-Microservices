import dotenv from 'dotenv';

dotenv.config();

export const env = {
  EVENT_PRODUCER_URL: process.env.EVENT_PRODUCER_URL || 'http://localhost:3001',
  SERVICE_AUTH_TOKEN: process.env.SERVICE_AUTH_TOKEN || 'cron-service-token-123',
  CRON_EXPRESSION: process.env.CRON_EXPRESSION || '*/2 * * * *', // Every 2 minutes
  NODE_ENV: process.env.NODE_ENV || 'development',
} as const;