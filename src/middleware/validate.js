import { ApiError } from '../utils/apiResponse.js';

/**
 * Validates request parts against Zod schemas and exposes the parsed result on req.valid.
 * Controllers read req.valid only, so unknown or unchecked input never reaches the database.
 */
export const validate = (schemas) => (req, res, next) => {
  req.valid = {};
  for (const [part, schema] of Object.entries(schemas)) {
    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      const errors = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
      return next(new ApiError(422, 'Please check the highlighted fields.', errors));
    }
    req.valid[part] = result.data;
  }
  return next();
};
