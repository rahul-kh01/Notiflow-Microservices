import { z } from 'zod';

export const NotificationEventSchema = z.object({
  eventId: z.string().min(1, 'Event ID is required'),
  userId: z.string().min(1, 'User ID is required').optional(),
  type: z.string().min(1, 'Event type is required'),
  payload: z.record(z.any()).refine(
    (obj) => Object.keys(obj).length > 0,
    'Payload cannot be empty'
  ),
  timestamp: z.string().min(1, 'Timestamp is required'),
});

export type NotificationEvent = z.infer<typeof NotificationEventSchema>;

export interface KafkaMessage {
  key: string;
  value: string;
}