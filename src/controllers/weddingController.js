import { applyDraftAction, getEventsForSite, getWedding, presentSite } from '../services/weddingService.js';
import { presentGalleryItem } from './galleryController.js';
import { Gallery } from '../models/Gallery.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getPublicWedding(req, res) {
  const wedding = await getWedding();
  sendSuccess(res, { data: presentSite(wedding.live) });
}

const adminView = (wedding) => ({
  live: wedding.live, draft: wedding.draft ?? wedding.live, hasDraft: Boolean(wedding.draft), publishedAt: wedding.publishedAt,
});

export async function getSettings(req, res) {
  sendSuccess(res, { data: adminView(await getWedding()) });
}

export async function updateSettings(req, res) {
  const wedding = await applyDraftAction(await getWedding(), req.valid.body);
  sendSuccess(res, { data: adminView(wedding) });
}

/** The whole site as it would look if every draft were published now. */
export async function getPreview(req, res) {
  const [wedding, events, gallery] = await Promise.all([
    getWedding(), getEventsForSite({ preview: true }), Gallery.find().sort({ order: 1, _id: 1 }),
  ]);
  sendSuccess(res, {
    data: {
      wedding: presentSite(wedding.draft ?? wedding.live, { preview: true }),
      events,
      gallery: gallery.map(presentGalleryItem),
    },
  });
}
