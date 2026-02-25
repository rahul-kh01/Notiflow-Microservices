import { Router } from 'express';
import { eventController } from '../controllers/event.controller';

const router = Router();

router.post('/', eventController.createEvent);

export { router as eventRoutes };