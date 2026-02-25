import { Router } from 'express';
import { eventController } from '@/controllers/event.controller';
import { authMiddleware } from '@/middlewares/auth.middleware';
import { eventRateLimiter } from '@/middlewares/rateLimiter.middleware';

const router = Router();

router.post('/', authMiddleware, eventRateLimiter, eventController.createEvent);

export { router as eventRoutes };