import { Request, Response } from 'express';
import { NotificationEventSchema } from '../dto/NotificationEvent.dto';
import { eventProducerService } from '../services/eventProducer.service';
import { logger } from '../utils/logger';

class EventController {
  async createEvent(req: Request, res: Response): Promise<void> {
    try {
      // Validate request body
      const validationResult = NotificationEventSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        res.status(400).json({
          success: false,
          message: 'Invalid request body',
          errors: validationResult.error.errors,
        });
        return;
      }

      const event = validationResult.data;

      // Publish to Kafka
      await eventProducerService.publishEvent(event);

      // Return success response
      res.status(202).json({
        success: true,
        message: 'Event published successfully',
      });

    } catch (error) {
      logger.error('Event creation failed', error, {
        eventId: req.body?.eventId,
        userId: req.body?.userId,
      });

      res.status(503).json({
        success: false,
        message: 'Service temporarily unavailable',
      });
    }
  }
}

export const eventController = new EventController();