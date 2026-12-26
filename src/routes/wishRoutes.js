import { Router } from 'express';
import { createWish, listPublicWishes } from '../controllers/wishController.js';
import { requireTrustedOrigin } from '../middleware/authenticate.js';
import { wishLimiter } from '../middleware/rateLimiter.js';
import { wishPhotoUpload } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { createWishBody, publicWishQuery } from '../utils/schemas.js';

export default Router()
  .get('/', validate({ query: publicWishQuery }), asyncHandler(listPublicWishes))
  .post('/', requireTrustedOrigin, wishLimiter, wishPhotoUpload, validate({ body: createWishBody }), asyncHandler(createWish));
