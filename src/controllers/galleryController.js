import { Gallery } from '../models/Gallery.js';
import { isSitePublished } from '../services/weddingService.js';
import { removeMedia, storeMedia } from '../services/cloudinaryService.js';
import { ApiError, pageMeta, sendSuccess } from '../utils/apiResponse.js';

export const presentGalleryItem = (item) => ({
  id: item.id,
  url: item.url,
  posterUrl: item.posterUrl,
  mediaType: item.mediaType,
  width: item.width,
  height: item.height,
  caption: item.caption,
  category: item.category,
  featured: item.featured,
});

export async function listPublicGallery(req, res) {
  const { page, limit, category } = req.valid.query;
  if (!await isSitePublished()) return sendSuccess(res, { data: [], meta: { ...pageMeta(1, limit, 0), categories: [] } });
  const filter = { published: true, ...(category && { category }) };
  const [items, total, categories] = await Promise.all([
    Gallery.find(filter).sort({ order: 1, _id: 1 }).skip((page - 1) * limit).limit(limit),
    Gallery.countDocuments(filter),
    Gallery.distinct('category', { published: true, mediaType: 'image' }),
  ]);
  return sendSuccess(res, { data: items.map(presentGalleryItem), meta: { ...pageMeta(page, limit, total), categories } });
}

const adminView = (item) => ({ ...presentGalleryItem(item), order: item.order, published: item.published });

export async function listAdminGallery(req, res) {
  const items = await Gallery.find().sort({ order: 1, _id: 1 });
  sendSuccess(res, { data: items.map(adminView) });
}

export async function createGalleryItem(req, res) {
  if (!req.upload) throw new ApiError(422, 'Choose a photo or video to upload.');
  const { width, height, ...fields } = req.valid.body;
  const stored = await storeMedia(req.upload, 'gallery');
  const mediaType = req.upload.kind;
  try {
    const last = await Gallery.findOne().sort({ order: -1 });
    const item = await Gallery.create({ width, height, ...fields, ...stored, mediaType, order: (last?.order ?? -1) + 1 });
    sendSuccess(res, { status: 201, data: adminView(item) });
  } catch (error) {
    await removeMedia({ ...stored, mediaType });
    throw error;
  }
}

export async function updateGalleryItem(req, res) {
  const item = await Gallery.findByIdAndUpdate(req.valid.params.id, { $set: req.valid.body }, { returnDocument: 'after', runValidators: true });
  if (!item) throw new ApiError(404, 'Photograph not found');
  sendSuccess(res, { data: adminView(item) });
}

export async function reorderGallery(req, res) {
  await Gallery.bulkWrite(req.valid.body.ids.map((id, order) => ({
    updateOne: { filter: { _id: id }, update: { $set: { order } } },
  })));
  sendSuccess(res, { message: 'Order saved' });
}

export async function deleteGalleryItem(req, res) {
  const item = await Gallery.findByIdAndDelete(req.valid.params.id);
  if (!item) throw new ApiError(404, 'Photograph not found');
  await removeMedia(item);
  sendSuccess(res, { message: 'Removed' });
}

/** Stores a file for use in settings or events (hero, story, venue, music) and returns its address. */
export async function uploadMedia(req, res) {
  if (!req.upload) throw new ApiError(422, 'Choose a file to upload.');
  const { url } = await storeMedia(req.upload, 'site');
  sendSuccess(res, { status: 201, data: { url } });
}
