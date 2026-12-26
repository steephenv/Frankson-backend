import { Router } from 'express';
import * as admin from '../controllers/adminController.js';
import * as events from '../controllers/eventController.js';
import * as gallery from '../controllers/galleryController.js';
import * as wedding from '../controllers/weddingController.js';
import * as wishes from '../controllers/wishController.js';
import { authenticate, requireTrustedOrigin } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { loginLimiter } from '../middleware/rateLimiter.js';
import { galleryUpload, mediaUpload } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { asyncHandler as run } from '../utils/asyncHandler.js';
import * as schema from '../utils/schemas.js';

const router = Router();
const params = schema.idParams;

router.use(requireTrustedOrigin, (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

router.post('/login', loginLimiter, validate({ body: schema.loginBody }), run(admin.login));

// Everything below requires a signed-in admin.
router.use(authenticate);

router.get('/session', run(admin.getSession));
router.post('/logout', run(admin.logout));
router.get('/dashboard', run(admin.getDashboard));
router.get('/preview', run(wedding.getPreview));

router.route('/wishes').all(authorize('wishes'))
  .get(validate({ query: schema.adminWishQuery }), run(wishes.listAdminWishes));
router.route('/wishes/:id').all(authorize('wishes'))
  .patch(validate({ params, body: schema.updateWishBody }), run(wishes.updateWish))
  .delete(validate({ params }), run(wishes.deleteWish));

router.route('/gallery').all(authorize('gallery'))
  .get(run(gallery.listAdminGallery))
  .post(galleryUpload, validate({ body: schema.createGalleryBody }), run(gallery.createGalleryItem));
router.patch('/gallery/order', authorize('gallery'), validate({ body: schema.reorderBody }), run(gallery.reorderGallery));
router.route('/gallery/:id').all(authorize('gallery'))
  .patch(validate({ params, body: schema.updateGalleryBody }), run(gallery.updateGalleryItem))
  .delete(validate({ params }), run(gallery.deleteGalleryItem));
router.post('/media', authorize('settings', 'events', 'gallery'), mediaUpload, run(gallery.uploadMedia));

router.get('/events', authorize('events'), run(events.listAdminEvents));
router.patch('/events/:id', authorize('events'), validate({ params, body: schema.updateEventBody }), run(events.updateEvent));

router.route('/settings').all(authorize('settings'))
  .get(run(wedding.getSettings))
  .patch(validate({ body: schema.updateSettingsBody }), run(wedding.updateSettings));

export default router;
