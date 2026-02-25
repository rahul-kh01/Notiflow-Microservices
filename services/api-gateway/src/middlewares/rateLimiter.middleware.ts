import { Request, Response, NextFunction } from 'express';
import { redisClient } from '@/config/redis';
import { env } from '@/config/env';
import { ResponseUtil } from '@/utils/response';
import { AuthenticatedRequest } from './auth.middleware';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (req: Request) => string;
}

export const createRateLimiter = (options: RateLimitOptions) => {
  const { windowMs, maxRequests, keyGenerator } = options;

  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Generate key for rate limiting (user-based by default)
      const key = keyGenerator 
        ? keyGenerator(req) 
        : `rate_limit:${req.user?.id || req.ip}`;

      const current = await redisClient.get(key);
      const requests = current ? parseInt(current, 10) : 0;

      if (requests >= maxRequests) {
        ResponseUtil.tooManyRequests(res, 'Rate limit exceeded. Please try again later.');
        return;
      }

      // Increment counter
      const pipeline = redisClient.multi();
      pipeline.incr(key);
      
      if (requests === 0) {
        // Set expiration only for the first request
        pipeline.expire(key, Math.ceil(windowMs / 1000));
      }
      
      await pipeline.exec();

      // Add rate limit headers
      res.set({
        'X-RateLimit-Limit': maxRequests.toString(),
        'X-RateLimit-Remaining': Math.max(0, maxRequests - requests - 1).toString(),
        'X-RateLimit-Reset': new Date(Date.now() + windowMs).toISOString(),
      });

      next();
    } catch (error) {
      console.error('Rate limiter error:', error);
      // Fail open - allow request if Redis is down
      next();
    }
  };
};

// Pre-configured rate limiter for events endpoint
export const eventRateLimiter = createRateLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
});