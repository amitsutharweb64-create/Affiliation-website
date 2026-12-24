import { env } from '../config/env.js';
import { ApiError } from '../utils/http.js';

export const missing = (req, _res, next) => next(new ApiError(404, `There is nothing at ${req.path}`));

const PROVIDER_STATUS = { NOT_CONFIGURED: 409, AUTH: 502, NOT_ELIGIBLE: 502, RATE_LIMIT: 503, BAD_REQUEST: 502, UNAVAILABLE: 502 };

// eslint-disable-next-line no-unused-vars -- Express recognises error handlers by their four arguments
export function errors(error, req, res, _next) {
  let { status = 500, message, details } = error;
  if (error.name === 'ValidationError') {
    status = 400;
    details = Object.values(error.errors).map((e) => ({ field: e.path, message: e.message }));
    message = details[0].message;
  } else if (error.name === 'CastError') {
    status = 400;
    message = 'That ID is not valid';
  } else if (error.code === 11000) {
    status = 409;
    message = `Another record already uses this ${Object.keys(error.keyPattern ?? {}).join(' and ') || 'value'}`;
  } else if (error.name === 'MulterError') {
    status = 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'The image is larger than 4 MB' : error.message;
  } else if (PROVIDER_STATUS[error.code]) {
    status = PROVIDER_STATUS[error.code];
  }
  if (status >= 500) console.error(`[error] ${req.method} ${req.path}`, error);
  if (status === 500 && env.isProd) message = 'Something went wrong on the server';
  res.status(status).json({ error: { message, ...(details && { details }) } });
}
