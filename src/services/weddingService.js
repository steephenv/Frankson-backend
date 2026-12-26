import { Wedding } from '../models/Wedding.js';
import { Event } from '../models/Event.js';
import { ApiError } from '../utils/apiResponse.js';
import { canUpload } from './cloudinaryService.js';

export async function getWedding() {
  const wedding = await Wedding.findOne({ key: 'main' });
  if (!wedding) throw new ApiError(503, 'The wedding has not been set up yet. Run "npm run seed" on the server.');
  return wedding;
}

export const isSitePublished = async () => (await getWedding()).live.publication.sitePublished;

/** The public shape of a site version. A hidden site reveals only the couple's names. */
export function presentSite(site, { preview = false } = {}) {
  const plain = site.toObject();
  if (!plain.publication.sitePublished && !preview) {
    return { couple: plain.couple, publication: { sitePublished: false } };
  }
  return {
    ...plain,
    features: { photoUploads: canUpload() },
  };
}

export const presentEvent = (event, version = event.live) => ({
  id: event.id, type: event.type, ...version.toObject(),
});

export async function getEventsForSite({ preview = false } = {}) {
  const events = await Event.find();
  return events
    .map((event) => presentEvent(event, (preview && event.draft) || event.live))
    .filter((event) => event.published)
    .sort((a, b) => a.startsAt - b.startsAt);
}

/** Applies { action, changes } to any document that keeps `live` and `draft` versions. */
export async function applyDraftAction(doc, { action, changes }) {
  if (changes) {
    doc.draft ??= doc.live.toObject();
    doc.draft.set(changes);
  }
  if (action === 'discard') doc.draft = null;
  if (action === 'publish' && doc.draft) {
    doc.live = doc.draft.toObject();
    doc.draft = null;
    if ('publishedAt' in doc) doc.publishedAt = new Date();
  }
  await doc.save();
  return doc;
}
