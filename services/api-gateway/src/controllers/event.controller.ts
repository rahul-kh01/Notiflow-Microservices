import { Response } from 'express';
import Joi from 'joi';
import { eventForwardService } from '@/services/eventForward.service';
import { ResponseUtil } from '@/utils/response';
import { asyncHandler } from '@/middlewares/error.middleware';
import { AuthenticatedRequest } from '@/middlewares/auth.middleware';

const eventSchema = Joi.object({
  type: Joi.string().required(),
  payload: Joi.object().required(),
});

class EventController {
  createEvent = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const { error, value } = eventSchema.validate(req.body);
    
    if (error) {
      return ResponseUtil.error(res, error.details[0].message, 400, 'VALIDATION_ERROR');
    }

    // Check user authentication and role
    if (!req.user) {
      return ResponseUtil.error(res, 'Authentication required', 401, 'UNAUTHORIZED');
    }

    const eventData = {
      ...value,
      eventId: eventForwardService.generateEventId(),
      timestamp: eventForwardService.generateTimestamp(),
    };

    // ADMIN can create system-wide events (no userId)
    // USER can only create personal events (with userId)
    if (req.user.role === 'ADMIN') {
      // Admin events don't include userId - will be sent to all users
    } else if (req.user.role === 'USER' && req.user.userId) {
      // User events include their userId
      eventData.userId = req.user.userId;
    } else {
      return ResponseUtil.error(res, 'Invalid user role or missing userId', 403, 'FORBIDDEN');
    }

    await eventForwardService.forwardEvent(eventData);

    return ResponseUtil.accepted(res, 'Event accepted for processing');
  });
}

export const eventController = new EventController();