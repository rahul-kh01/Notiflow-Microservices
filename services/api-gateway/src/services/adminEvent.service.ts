import { eventForwardService } from './eventForward.service';

type AdminEventType = 'SYSTEM_ALERT' | 'FEATURE_ANNOUNCEMENT' | 'MAINTENANCE_NOTICE' | 'SERVICE_OUTAGE';

class AdminEventService {
  async createSystemEvent(type: AdminEventType, message: string): Promise<void> {
    const eventData = {
      type,
      payload: { message },
      eventId: eventForwardService.generateEventId(),
      timestamp: eventForwardService.generateTimestamp(),
      // No userId - system-wide event
    };

    await eventForwardService.forwardEvent(eventData);
  }
}

export const adminEventService = new AdminEventService();