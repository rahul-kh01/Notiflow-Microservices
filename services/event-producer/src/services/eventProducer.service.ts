import { kafkaConfig } from '../config/kafka';
import { env } from '../config/env';
import { NotificationEvent, KafkaMessage } from '../dto/NotificationEvent.dto';
import { logger } from '../utils/logger';

class EventProducerService {
  async publishEvent(event: NotificationEvent): Promise<void> {
    try {
      const producer = kafkaConfig.getProducer();
      
      const kafkaMessage: KafkaMessage = {
        key: event.userId || event.eventId, // Use eventId as key when userId is not available
        value: JSON.stringify(event),
      };

      logger.info('Publishing event to Kafka', {
        eventId: event.eventId,
        userId: event.userId,
        topic: env.KAFKA_TOPIC,
        type: event.type,
      });

      await producer.send({
        topic: env.KAFKA_TOPIC,
        messages: [kafkaMessage],
      });

      logger.info('Event published successfully', {
        eventId: event.eventId,
        userId: event.userId,
        topic: env.KAFKA_TOPIC,
      });
    } catch (error) {
      logger.error('Failed to publish event to Kafka', error, {
        eventId: event.eventId,
        userId: event.userId,
        topic: env.KAFKA_TOPIC,
      });
      throw error;
    }
  }
}

export const eventProducerService = new EventProducerService();