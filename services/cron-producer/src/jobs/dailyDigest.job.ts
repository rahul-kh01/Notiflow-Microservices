import { v4 as uuidv4 } from 'uuid';
import { eventProducerClient, NotificationEvent } from '../services/eventProducer.client';
import { logger } from '../utils/logger';

// Phase-2 demo: hardcoded user list (intentional and acceptable)
const TARGET_USERS = [
  '697e0ce0eb26ba6538d75d15',
  '697e12d1eb26ba6538d75d28',
];

export async function dailyDigestJob(): Promise<void> {
  logger.info('Starting daily digest job', {
    targetUserCount: TARGET_USERS.length,
  });

  let successCount = 0;
  let failureCount = 0;

  for (const userId of TARGET_USERS) {
    try {
      const event: NotificationEvent = {
        eventId: uuidv4(),
        userId,
        type: 'DAILY_NOTIFICATION_DIGEST',
        payload: {
          message: 'You have unread notifications. Check your dashboard for updates.',
        },
        timestamp: new Date().toISOString(),
      };

      await eventProducerClient.sendEvent(event);
      successCount++;
      
    } catch (error) {
      failureCount++;
      // Continue with remaining users - do NOT crash entire job
      logger.error('Failed to send digest event for user', error, {
        userId,
        jobType: 'DAILY_NOTIFICATION_DIGEST',
      });
    }
  }

  logger.info('Daily digest job completed', {
    totalUsers: TARGET_USERS.length,
    successCount,
    failureCount,
  });
}