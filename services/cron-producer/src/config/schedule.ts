import { env } from './env';

export const schedules = {
  DAILY_DIGEST: env.CRON_EXPRESSION,
} as const;