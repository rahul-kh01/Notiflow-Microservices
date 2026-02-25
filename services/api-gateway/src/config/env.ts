import { config } from 'dotenv';

config();

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  REDIS_URL: string;
  EVENT_PRODUCER_SERVICE_URL: string;
  NOTIFICATION_SERVICE_URL: string;
  RATE_LIMIT_WINDOW_MS: number;
  RATE_LIMIT_MAX_REQUESTS: number;
  MONGODB_URI: string;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD: string;
}

const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable ${key} is required`);
  }
  return value;
};

export const env: EnvConfig = {
  PORT: parseInt(getEnvVar('PORT', '3002'), 10),
  NODE_ENV: getEnvVar('NODE_ENV', 'development'),
  JWT_SECRET: getEnvVar('JWT_SECRET', 'your-super-secret-jwt-key'),
  JWT_EXPIRES_IN: getEnvVar('JWT_EXPIRES_IN', '24h'),
  REDIS_URL: getEnvVar('REDIS_URL', 'redis://localhost:6379'),
  EVENT_PRODUCER_SERVICE_URL: getEnvVar('EVENT_PRODUCER_SERVICE_URL', 'http://localhost:3001'),
  NOTIFICATION_SERVICE_URL: getEnvVar('NOTIFICATION_SERVICE_URL', 'http://localhost:3002'),
  RATE_LIMIT_WINDOW_MS: parseInt(getEnvVar('RATE_LIMIT_WINDOW_MS', '60000'), 10), // 1 minute
  RATE_LIMIT_MAX_REQUESTS: parseInt(getEnvVar('RATE_LIMIT_MAX_REQUESTS', '100'), 10),
  MONGODB_URI: getEnvVar('MONGODB_URI', 'mongodb+srv://harshsaini132159:2004%40Harshsaini@cluster0.wixojqi.mongodb.net/Notiflow?retryWrites=true&w=majority'),
  ADMIN_EMAIL: getEnvVar('ADMIN_EMAIL', 'admin@notiflow.com'),
  ADMIN_PASSWORD: getEnvVar('ADMIN_PASSWORD', 'admin123'),
};