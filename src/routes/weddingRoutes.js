import { Router } from 'express';
import { getPublicWedding } from '../controllers/weddingController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export default Router().get('/', asyncHandler(getPublicWedding));
