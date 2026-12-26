import { rateLimit } from 'express-rate-limit';
import { sendError } from '../utils/apiResponse.js';

const MINUTE = 60_000;

const limiter = ({ windowMs, limit, message, ...rest }) => rateLimit({
  windowMs,
  limit,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req, res) => sendError(res, 429, message),
  ...rest,
});

export const generalLimiter = limiter({
  windowMs: 15 * MINUTE, limit: 600,
  message: 'Too many requests. Please wait a few minutes and try again.',
});

export const loginLimiter = limiter({
  windowMs: 15 * MINUTE, limit: 10, skipSuccessfulRequests: true,
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

export const wishLimiter = limiter({
  windowMs: 60 * MINUTE, limit: 10,
  message: 'You have sent several letters already. Please try again in an hour.',
});
