import { EachMessagePayload } from 'kafkajs';
import { NotificationEventSchema, NotificationEvent } from '../dto/NotificationEvent.dto';
import { AdminEvent, systemAlertHandler } from './systemAlert.handler';
import { idempotencyService } from '../services/idempotency.service';
import { notificationService } from '../services/notification.service';
import { kafkaConsumer } from '../infra/kafka.consumer';

const ADMIN_EVENT_TYPES = ['SYSTEM_ALERT', 'FEATURE_ANNOUNCEMENT', 'MAINTENANCE_NOTICE', 'SERVICE_OUTAGE'];

class NotificationHandler {
  async handleMessage(payload: EachMessagePayload): Promise<void> {
    const { topic, partition, message } = payload;
    const offset = message.offset;

    let eventId = 'unknown';

    try {
      // Parse and validate message
      const messageValue = message.value?.toString();
      if (!messageValue) {
        console.error(`[ERROR] Empty message at offset ${offset}`);
        await kafkaConsumer.commitOffset(topic, partition, offset);
        return;
      }

      const rawEvent = JSON.parse(messageValue);
      
      // Handle admin events (no userId required)
      if (ADMIN_EVENT_TYPES.includes(rawEvent.type)) {
        await this.handleAdminEvent(rawEvent, topic, partition, offset);
        return;
      }

      // Validate regular notification events
      const validationResult = NotificationEventSchema.safeParse(rawEvent);
      if (!validationResult.success) {
        console.error(`[ERROR] Invalid event schema at offset ${offset}:`, validationResult.error.errors);
        await kafkaConsumer.commitOffset(topic, partition, offset);
        return;
      }

      const event = validationResult.data;
      eventId = event.eventId;

      console.log(`[INFO] Processing event ${eventId} for user ${event.userId}`);

      // Check idempotency
      const alreadyProcessed = await idempotencyService.isProcessed(eventId);
      if (alreadyProcessed) {
        await kafkaConsumer.commitOffset(topic, partition, offset);
        return;
      }

      // Process notification
      await notificationService.processNotification(event);

      // Mark as processed
      await idempotencyService.markProcessed(eventId);

      // Commit Kafka offset ONLY after successful processing
      await kafkaConsumer.commitOffset(topic, partition, offset);

      console.log(`[INFO] Event ${eventId} processing completed`);

    } catch (error) {
      console.error(`[ERROR] Failed to process event ${eventId}:`, error);
      // DO NOT commit offset on failure - let Kafka retry
      throw error;
    }
  }

  private async handleAdminEvent(
    rawEvent: any,
    topic: string,
    partition: number,
    offset: string
  ): Promise<void> {
    const eventId = rawEvent.eventId || 'unknown';

    try {
      // Validate admin event structure
      if (!rawEvent.eventId || !rawEvent.payload?.message || !ADMIN_EVENT_TYPES.includes(rawEvent.type)) {
        console.error(`[ERROR] Invalid admin event at offset ${offset}`);
        await kafkaConsumer.commitOffset(topic, partition, offset);
        return;
      }

      const adminEvent: AdminEvent = {
        eventId: rawEvent.eventId,
        type: rawEvent.type,
        payload: { message: rawEvent.payload.message },
        timestamp: rawEvent.timestamp || Date.now(),
      };

      console.log(`[INFO] Processing ${adminEvent.type} fan-out: ${eventId}`);

      // Check idempotency at EVENT LEVEL
      const alreadyProcessed = await idempotencyService.isProcessed(eventId);
      if (alreadyProcessed) {
        console.log(`[INFO] ${adminEvent.type} ${eventId} already processed, skipping fan-out`);
        await kafkaConsumer.commitOffset(topic, partition, offset);
        return;
      }

      // Generate fan-out intents
      const intents = await systemAlertHandler.handleAdminEvent(adminEvent);

      // Process all intents
      await notificationService.processFanOutIntents(eventId, intents);

      // Mark as processed ONLY after all notifications are persisted
      await idempotencyService.markProcessed(eventId);

      // Commit Kafka offset ONLY after successful fan-out
      await kafkaConsumer.commitOffset(topic, partition, offset);

      console.log(`[INFO] ${adminEvent.type} ${eventId} fan-out completed`);

    } catch (error) {
      console.error(`[ERROR] Failed to process admin event ${eventId}:`, error);
      throw error;
    }
  }
}

export const notificationHandler = new NotificationHandler();