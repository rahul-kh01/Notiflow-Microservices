import { config } from 'dotenv';

config();

interface EnvConfig {
  PORT: number;
  NODE_ENV: string;
  KAFKA_BROKERS: string[];
  KAFKA_CLIENT_ID: string;
  KAFKA_TOPIC: string;
}

const getEnvVar = (key: string, defaultValue?: string): string => {
  const value = process.env[key] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable ${key} is required`);
  }
  return value;
};

export const env: EnvConfig = {
  PORT: parseInt(getEnvVar('PORT', '3001'), 10),
  NODE_ENV: getEnvVar('NODE_ENV', 'development'),
  KAFKA_BROKERS: getEnvVar('KAFKA_BROKERS', 'localhost:9092').split(','),
  KAFKA_CLIENT_ID: getEnvVar('KAFKA_CLIENT_ID', 'event-producer'),
  KAFKA_TOPIC: getEnvVar('KAFKA_TOPIC', 'notification.events'),
};