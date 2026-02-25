import { z } from 'zod';

export const NotificationEventSchema = z.object({
  eventId: z.string().min(1),
  userId: z.string().min(1),
  type: z.string().min(1),
  payload: z.record(z.any()),
  timestamp: z.string().min(1),
});

export type NotificationEvent = z.infer<typeof NotificationEventSchema>;