import { Wish } from '../models/Wish.js';
import { getWedding, isSitePublished } from '../services/weddingService.js';
import { removeMedia, storeMedia } from '../services/mediaService.js';
import { notifyNewWish } from '../services/emailService.js';
import { ApiError, pageMeta, sendSuccess } from '../utils/apiResponse.js';

const publicView = (wish) => ({
  id: wish.id,
  name: wish.name,
  relationship: wish.relationship,
  message: wish.message,
  photoUrl: wish.photo?.url || '',
  featured: wish.featured,
  createdAt: wish.createdAt,
});
const adminView = (wish) => ({ ...publicView(wish), status: wish.status });

export async function listPublicWishes(req, res) {
  const { page, limit, featured } = req.valid.query;
  if (!await isSitePublished()) return sendSuccess(res, { data: [], meta: pageMeta(1, limit, 0) });
  const filter = { status: 'approved', ...(featured !== undefined && { featured }) };
  const [wishes, total] = await Promise.all([
    Wish.find(filter).sort({ featured: -1, createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Wish.countDocuments(filter),
  ]);
  return sendSuccess(res, { data: wishes.map(publicView), meta: pageMeta(page, limit, total) });
}

export async function createWish(req, res) {
  const { publication } = (await getWedding()).live;
  if (!publication.sitePublished || !publication.guestbookOpen) throw new ApiError(403, 'The guestbook is closed.');

  const { website, ...fields } = req.valid.body;
  const message = 'Thank you. Your letter is now with the others, for everyone to read.';
  // A filled honeypot is a bot. Answer as usual so it learns nothing.
  if (website) return sendSuccess(res, { status: 201, message });

  const photo = req.upload && await storeMedia(req.upload, 'wishes');
  try {
    // Shown at once, by the couple's choice. They can take any letter down in the dashboard.
    const wish = await Wish.create({ ...fields, photo, status: 'approved', featured: false });
    notifyNewWish(wish);
  } catch (error) {
    if (photo) await removeMedia(photo);
    throw error;
  }
  return sendSuccess(res, { status: 201, message });
}

export async function listAdminWishes(req, res) {
  const { page, limit, status } = req.valid.query;
  const filter = status === 'all' ? {} : { status };
  const [wishes, total] = await Promise.all([
    Wish.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Wish.countDocuments(filter),
  ]);
  sendSuccess(res, { data: wishes.map(adminView), meta: pageMeta(page, limit, total) });
}

export async function updateWish(req, res) {
  const wish = await Wish.findById(req.valid.params.id);
  if (!wish) throw new ApiError(404, 'Letter not found');
  wish.set(req.valid.body);
  if (wish.status !== 'approved') wish.featured = false;
  await wish.save();
  sendSuccess(res, { data: adminView(wish) });
}

export async function deleteWish(req, res) {
  const wish = await Wish.findByIdAndDelete(req.valid.params.id);
  if (!wish) throw new ApiError(404, 'Letter not found');
  await removeMedia(wish.photo);
  sendSuccess(res, { message: 'Removed' });
}
