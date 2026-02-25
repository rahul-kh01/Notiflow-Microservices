import { Kafka, Producer } from 'kafkajs';
import { env } from './env';
import { logger } from '../utils/logger';

class KafkaConfig {
  private kafka: Kafka;
  private producer: Producer | null = null;

  constructor() {
    this.kafka = new Kafka({
      clientId: env.KAFKA_CLIENT_ID,
      brokers: env.KAFKA_BROKERS,
      retry: {
        initialRetryTime: 100,
        retries: 3,
      },
    });
  }

  async connect(): Promise<void> {
    try {
      this.producer = this.kafka.producer({
        allowAutoTopicCreation: false,
        transactionTimeout: 30000,
      });

      await this.producer.connect();
      logger.info('Kafka producer connected successfully');
    } catch (error) {
      logger.error('Failed to connect Kafka producer:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    if (this.producer) {
      await this.producer.disconnect();
      logger.info('Kafka producer disconnected');
    }
  }

  getProducer(): Producer {
    if (!this.producer) {
      throw new Error('Kafka producer not initialized. Call connect() first.');
    }
    return this.producer;
  }
}

export const kafkaConfig = new KafkaConfig();