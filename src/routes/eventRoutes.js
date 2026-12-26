import { Router } from 'express';
import { listPublicEvents } from '../controllers/eventController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export default Router().get('/', asyncHandler(listPublicEvents));
