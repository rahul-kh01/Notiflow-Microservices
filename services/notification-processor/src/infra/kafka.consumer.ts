import { Kafka, Consumer, EachMessagePayload } from 'kafkajs';

const KAFKA_BROKERS = (process.env.KAFKA_BROKERS || 'localhost:9092').split(',');
const KAFKA_CLIENT_ID = process.env.KAFKA_CLIENT_ID || 'notification-processor';
const KAFKA_GROUP_ID = 'notification-processor-group';
const KAFKA_TOPIC = 'notification.events';

class KafkaConsumer {
  private kafka: Kafka;
  private consumer: Consumer;

  constructor() {
    this.kafka = new Kafka({
      clientId: KAFKA_CLIENT_ID,
      brokers: KAFKA_BROKERS,
      retry: {
        initialRetryTime: 100,
        retries: 3,
      },
    });

    this.consumer = this.kafka.consumer({
      groupId: KAFKA_GROUP_ID,
      allowAutoTopicCreation: false,
    });
  }

  async connect(): Promise<void> {
    try {
      await this.consumer.connect();
      await this.consumer.subscribe({ topic: KAFKA_TOPIC });
      console.log(`[INFO] Kafka consumer connected to ${KAFKA_TOPIC}`);
    } catch (error) {
      console.error('[ERROR] Kafka consumer connection failed:', error);
      throw error;
    }
  }

  async startConsuming(messageHandler: (payload: EachMessagePayload) => Promise<void>): Promise<void> {
    await this.consumer.run({
      autoCommit: false,
      eachMessage: messageHandler,
    });
  }

  async commitOffset(topic: string, partition: number, offset: string): Promise<void> {
    await this.consumer.commitOffsets([{
      topic,
      partition,
      offset: (parseInt(offset) + 1).toString(),
    }]);
  }

  async disconnect(): Promise<void> {
    try {
      await this.consumer.disconnect();
      console.log('[INFO] Kafka consumer disconnected');
    } catch (error) {
      console.error('[ERROR] Kafka disconnect error:', error);
    }
  }
}

export const kafkaConsumer = new KafkaConsumer();