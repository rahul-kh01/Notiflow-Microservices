import axios, { AxiosInstance } from 'axios';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export interface NotificationEvent {
  eventId: string;
  userId: string;
  type: string;
  payload: {
    message: string;
  };
  timestamp: string;
}

export class EventProducerClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.EVENT_PRODUCER_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        // TRUSTED INTERNAL PRODUCER - uses service token, not user JWT
        'Authorization': `Bearer ${env.SERVICE_AUTH_TOKEN}`,
      },
    });
  }

  async sendEvent(event: NotificationEvent): Promise<void> {
    try {
      await this.client.post('/events', event);
      
      logger.info('Event sent successfully', {
        eventId: event.eventId,
        userId: event.userId,
        type: event.type,
      });
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message;
      
      logger.error('Failed to send event', error, {
        eventId: event.eventId,
        userId: event.userId,
        type: event.type,
        statusCode: error.response?.status,
        errorMessage,
      });
      
      throw error;
    }
  }
}

export const eventProducerClient = new EventProducerClient();