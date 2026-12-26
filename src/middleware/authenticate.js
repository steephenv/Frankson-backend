import { timingSafeEqual } from 'node:crypto';
import { AdminUser } from '../models/AdminUser.js';
import { isAllowedOrigin } from '../config/cors.js';
import { ApiError } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { SESSION_COOKIE, csrfTokenFor, readSessionToken } from '../services/sessionService.js';

/** Rejects state-changing requests sent from a page on any other site. */
export function requireTrustedOrigin(req, res, next) {
  const origin = req.get('origin');
  if (origin && !isAllowedOrigin(origin)) return next(new ApiError(403, 'This origin is not allowed.'));
  return next();
}

export const authenticate = asyncHandler(async (req, res, next) => {
  const session = readSessionToken(req.cookies[SESSION_COOKIE]);
  const admin = session && await AdminUser.findOne({
    _id: session.adminId,
    sessions: { $elemMatch: { id: session.id, expiresAt: { $gt: new Date() } } },
  });
  if (!admin) throw new ApiError(401, 'Please sign in.');

  if (!['GET', 'HEAD'].includes(req.method)) {
    const given = Buffer.from(req.get('x-csrf-token') ?? '');
    const expected = Buffer.from(csrfTokenFor(session.id));
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      throw new ApiError(403, 'Your session could not be verified. Reload the page and try again.');
    }
  }

  req.admin = admin;
  req.sessionId = session.id;
  next();
});
