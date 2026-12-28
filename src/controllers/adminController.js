import bcrypt from 'bcryptjs';
import { AdminUser } from '../models/AdminUser.js';
import { Event } from '../models/Event.js';
import { Gallery } from '../models/Gallery.js';
import { Wish } from '../models/Wish.js';
import { getWedding } from '../services/weddingService.js';
import { csrfTokenFor, endSession, startSession } from '../services/sessionService.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';

const present = (admin) => ({ name: admin.name, email: admin.email, role: admin.role, permissions: admin.permissions });

// Compared when the account does not exist, so timing does not reveal which emails do.
const DECOY_HASH = bcrypt.hashSync('decoy-password', 12);

export async function login(req, res) {
  const { email, password } = req.valid.body;
  const admin = await AdminUser.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, admin?.passwordHash ?? DECOY_HASH);
  if (!admin || !matches) throw new ApiError(401, 'That email and password do not match.');
  const csrfToken = await startSession(res, admin);
  sendSuccess(res, { data: { admin: present(admin), csrfToken } });
}

export async function getSession(req, res) {
  sendSuccess(res, { data: { admin: present(req.admin), csrfToken: csrfTokenFor(req.sessionId) } });
}

export async function logout(req, res) {
  await endSession(res, req.admin, req.sessionId);
  sendSuccess(res, { message: 'Signed out' });
}

export async function getDashboard(req, res) {
  const [
    wedding, eventDrafts, pending, approved, photos, unpublishedPhotos, recentWishes,
  ] = await Promise.all([
    getWedding(),
    Event.countDocuments({ draft: { $ne: null } }),
    Wish.countDocuments({ status: 'pending' }),
    Wish.countDocuments({ status: 'approved' }),
    Gallery.countDocuments(),
    Gallery.countDocuments({ published: false }),
    Wish.find({ status: { $ne: 'rejected' } }).sort({ createdAt: -1 }).limit(4),
  ]);
  const { couple, weddingDate, timezone, publication } = wedding.live;
  sendSuccess(res, {
    data: {
      couple,
      weddingDate,
      timezone,
      sitePublished: publication.sitePublished,
      sampleContent: publication.sampleContent,
      unpublished: { settings: Boolean(wedding.draft), events: eventDrafts, photos: unpublishedPhotos },
      wishes: { pending, approved },
      photos,
      recentWishes: req.admin.can('wishes')
        ? recentWishes.map((w) => ({ id: w.id, name: w.name, relationship: w.relationship, message: w.message })) : [],
    },
  });
}
