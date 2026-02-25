import { Response } from 'express';
import Joi from 'joi';
import { adminEventService } from '@/services/adminEvent.service';
import { ResponseUtil } from '@/utils/response';
import { asyncHandler } from '@/middlewares/error.middleware';
import { AuthenticatedRequest } from '@/middlewares/auth.middleware';

const ADMIN_EVENT_TYPES = ['SYSTEM_ALERT', 'FEATURE_ANNOUNCEMENT', 'MAINTENANCE_NOTICE', 'SERVICE_OUTAGE'] as const;
type AdminEventType = typeof ADMIN_EVENT_TYPES[number];

const adminEventSchema = Joi.object({
  type: Joi.string().valid(...ADMIN_EVENT_TYPES).required(),
  message: Joi.string().min(1).required(),
});

class AdminController {
  createEvent = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    // Verify ADMIN role
    if (!req.user || req.user.role !== 'ADMIN') {
      return ResponseUtil.error(res, 'Admin access required', 403, 'FORBIDDEN');
    }

    // Validate request body
    const { error, value } = adminEventSchema.validate(req.body);
    if (error) {
      return ResponseUtil.error(res, error.details[0].message, 400, 'VALIDATION_ERROR');
    }

    const { type, message } = value as { type: AdminEventType; message: string };

    await adminEventService.createSystemEvent(type, message);

    return ResponseUtil.accepted(res, 'Admin event accepted for processing');
  });
}

export const adminController = new AdminController();