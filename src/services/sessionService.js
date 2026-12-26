import { createHmac, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { loadEnv } from '../config/env.js';

export const SESSION_COOKIE = 'wedding_session';
const MAX_SESSIONS = 10;
const lifetimeMs = () => loadEnv().SESSION_HOURS * 3_600_000;

const cookieOptions = () => {
  const env = loadEnv();
  return {
    httpOnly: true,
    secure: env.NODE_ENV === 'production' || env.COOKIE_SAMESITE === 'none',
    sameSite: env.COOKIE_SAMESITE,
    path: '/api/admin',
  };
};

/** Derived from the session, so it needs no storage and is useless with any other session. */
export const csrfTokenFor = (sessionId) =>
  createHmac('sha256', loadEnv().JWT_SECRET).update(`csrf:${sessionId}`).digest('base64url');

export async function startSession(res, admin) {
  const id = randomUUID();
  const expiresAt = new Date(Date.now() + lifetimeMs());
  const AdminUser = admin.constructor;
  await AdminUser.updateOne({ _id: admin._id }, { $pull: { sessions: { expiresAt: { $lte: new Date() } } } });
  await AdminUser.updateOne({ _id: admin._id }, { $push: { sessions: { $each: [{ id, expiresAt }], $slice: -MAX_SESSIONS } } });
  const token = jwt.sign({ sid: id }, loadEnv().JWT_SECRET, {
    subject: String(admin._id), expiresIn: Math.floor(lifetimeMs() / 1000), algorithm: 'HS256',
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: lifetimeMs() });
  return csrfTokenFor(id);
}

export async function endSession(res, admin, sessionId) {
  await admin.constructor.updateOne({ _id: admin._id }, { $pull: { sessions: { id: sessionId } } });
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

export function readSessionToken(token) {
  if (!token) return null;
  try {
    const payload = jwt.verify(token, loadEnv().JWT_SECRET, { algorithms: ['HS256'] });
    return { adminId: payload.sub, id: payload.sid };
  } catch {
    return null;
  }
}
