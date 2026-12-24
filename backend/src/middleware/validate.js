import { ApiError } from '../utils/http.js';

export function parse(schema, value) {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
  throw new ApiError(400, details[0].field ? `${details[0].field}: ${details[0].message}` : details[0].message, details);
}
export const body = (schema) => (req, _res, next) => {
  req.body = parse(schema, req.body ?? {});
  next();
};
