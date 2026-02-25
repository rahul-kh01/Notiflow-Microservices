import { httpClient } from '@/utils/httpClient';
import { serviceEndpoints } from '@/config/services';

export interface EventPayload {
  userId: string;
  type: string;
  payload: object;
}

export interface ForwardEventRequest extends EventPayload {
  eventId: string;
  timestamp: string;
}

export interface EventResponse {
  eventId: string;
  status: string;
}

class EventForwardService {
  async forwardEvent(eventData: ForwardEventRequest): Promise<EventResponse> {
    try {
      const response = await httpClient.post<EventResponse>(
        serviceEndpoints.eventProducer.events,
        eventData
      );

      return response.data;
    } catch (error: any) {
      console.error('Failed to forward event to Event Producer Service:', error.message);
      
      // Re-throw with more context
      throw new Error(`Event forwarding failed: ${error.response?.data?.message || error.message}`);
    }
  }

  generateEventId(): string {
    return `evt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  generateTimestamp(): string {
    return new Date().toISOString();
  }
}

export const eventForwardService = new EventForwardService();