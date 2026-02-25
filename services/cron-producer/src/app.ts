import * as cron from 'node-cron';
import { schedules } from './config/schedule';
import { dailyDigestJob } from './jobs/dailyDigest.job';
import { logger } from './utils/logger';

export class CronProducerApp {
  private jobs: cron.ScheduledTask[] = [];

  start(): void {
    logger.info('Starting Cron Producer service');

    // Schedule daily digest job
    const dailyDigestTask = cron.schedule(
      schedules.DAILY_DIGEST,
      async () => {
        try {
          await dailyDigestJob();
        } catch (error) {
          logger.error('Daily digest job failed', error);
        }
      },
      {
        scheduled: false, // Don't start immediately
        timezone: 'UTC',
      }
    );

    this.jobs.push(dailyDigestTask);
    
    // Start all jobs
    this.jobs.forEach(job => job.start());
    
    logger.info('Cron Producer service started', {
      jobCount: this.jobs.length,
      schedules: {
        dailyDigest: schedules.DAILY_DIGEST,
      },
    });
  }

  stop(): void {
    logger.info('Stopping Cron Producer service');
    
    this.jobs.forEach(job => job.stop());
    this.jobs = [];
    
    logger.info('Cron Producer service stopped');
  }
}

export const app = new CronProducerApp();