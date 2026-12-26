import { Event } from '../models/Event.js';
import { applyDraftAction, getEventsForSite, isSitePublished, presentEvent } from '../services/weddingService.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';

export async function listPublicEvents(req, res) {
  sendSuccess(res, { data: await isSitePublished() ? await getEventsForSite() : [] });
}

const adminView = (event) => ({ ...presentEvent(event, event.draft ?? event.live), hasDraft: Boolean(event.draft) });

export async function listAdminEvents(req, res) {
  const events = await Event.find();
  sendSuccess(res, { data: events.map(adminView).sort((a, b) => a.startsAt - b.startsAt) });
}

export async function updateEvent(req, res) {
  const event = await Event.findById(req.valid.params.id);
  if (!event) throw new ApiError(404, 'Event not found');
  // Compare against stored values too: a request may change only one end of the range.
  const { startsAt, endsAt } = { ...(event.draft ?? event.live).toObject(), ...req.valid.body.changes };
  if (endsAt <= startsAt) {
    throw new ApiError(422, 'Please check the highlighted fields.', [{ field: 'changes.endsAt', message: 'The end must be after the start' }]);
  }
  await applyDraftAction(event, req.valid.body);
  sendSuccess(res, { data: adminView(event) });
}
