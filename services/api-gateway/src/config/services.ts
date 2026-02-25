import { env } from './env';

export const serviceUrls = {
  eventProducer: env.EVENT_PRODUCER_SERVICE_URL,
  notification: env.NOTIFICATION_SERVICE_URL,
} as const;

export const serviceEndpoints = {
  eventProducer: {
    events: `${serviceUrls.eventProducer}/events`,
  },
  notification: {
    notifications: `${serviceUrls.notification}/notifications`,
  },
} as const;