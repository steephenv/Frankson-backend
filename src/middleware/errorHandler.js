import mongoose from 'mongoose';
import multer from 'multer';
import { ApiError, sendError } from '../utils/apiResponse.js';

export const notFound = (req, res) => sendError(res, 404, 'Not found');

// Express identifies error handlers by their four arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof ApiError) return sendError(res, err.status, err.message, err.errors);

  if (err instanceof multer.MulterError) {
    const tooLarge = err.code === 'LIMIT_FILE_SIZE';
    return sendError(res, tooLarge ? 413 : 400, tooLarge ? 'That file is too large.' : 'That upload was not accepted.');
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return sendError(res, 422, 'Please check the highlighted fields.', errors);
  }
  if (err instanceof mongoose.Error.VersionError) {
    return sendError(res, 409, 'Someone else changed this at the same time. Reload and try again.');
  }
  if (err?.code === 11000) return sendError(res, 409, 'That already exists.');
  if (err?.type === 'entity.parse.failed') return sendError(res, 400, 'The request body is not valid JSON.');
  if (err?.type === 'entity.too.large') return sendError(res, 413, 'The request is too large.');

  console.error(`${req.method} ${req.path}`, err);
  return sendError(res, 500, 'Something went wrong on our side. Please try again.');
}
