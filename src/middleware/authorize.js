import { ApiError } from '../utils/apiResponse.js';

/** Allows the request if the signed-in admin holds at least one of the permissions. */
export const authorize = (...permissions) => (req, res, next) => (
  permissions.some((p) => req.admin.can(p))
    ? next()
    : next(new ApiError(403, 'Your account does not have access to this.'))
);
