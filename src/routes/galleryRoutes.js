import { Router } from 'express';
import { listPublicGallery } from '../controllers/galleryController.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { galleryQuery } from '../utils/schemas.js';

export default Router().get('/', validate({ query: galleryQuery }), asyncHandler(listPublicGallery));
