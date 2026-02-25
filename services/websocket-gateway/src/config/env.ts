import { config } from 'dotenv';

config();

interface EnvConfig {
  WS_PORT: number;
  REDIS_URL: string;
  JWT_SECRET: string;
}

const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable ${key} is required`);
  }
  return value;
};

export const env: EnvConfig = {
  WS_PORT: parseInt(getEnvVar('WS_PORT', '8080'), 10),
  REDIS_URL: getEnvVar('REDIS_URL', 'redis://localhost:6379'),
  JWT_SECRET: getEnvVar('JWT_SECRET', 'your-super-secret-jwt-key'),
};