export class AppError extends Error {
  constructor(message, status = 500, code = 'internal', details = undefined) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (message, code = 'bad_request', details) =>
  new AppError(message, 400, code, details);

export const notFound = (message, code = 'not_found') => new AppError(message, 404, code);

export const conflict = (message, code = 'conflict', details) =>
  new AppError(message, 409, code, details);

export const upstream = (message, code = 'upstream_error', status = 502, details) =>
  new AppError(message, status, code, details);

export function serializeError(err) {
  return {
    error: err.message || 'Error inesperado',
    code: err.code || 'internal',
    ...(err.details ? { details: err.details } : {}),
  };
}

export function statusFor(err) {
  return Number.isInteger(err?.status) ? err.status : 500;
}
