export class ApiError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function sendSuccess(res, { status = 200, message, data = null, meta } = {}) {
  return res.status(status).json({ success: true, message, data, meta });
}

export function sendError(res, status, message, errors) {
  return res.status(status).json({ success: false, message, errors });
}

export const pageMeta = (page, limit, total) => ({
  page, limit, total, pages: Math.max(1, Math.ceil(total / limit)),
});
