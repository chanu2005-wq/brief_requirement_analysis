/**
 * Centralized error handler.
 * Never leaks stack traces or internal error messages to the client in
 * production, and keeps a consistent JSON envelope for every failure.
 */
export const errorHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    return next(err)
  }

  const isProduction = process.env.NODE_ENV === 'production'
  let statusCode = err.statusCode || err.status || 500
  let code = err.code || 'INTERNAL_SERVER_ERROR'
  let message = err.message || 'Internal server error'

  // Translate body-parser failures into clean, predictable API errors.
  if (err.type === 'entity.parse.failed') {
    statusCode = 400
    code = 'INVALID_JSON'
    message = 'Request body must be valid JSON.'
  } else if (err.type === 'entity.too.large') {
    statusCode = 413
    code = 'PAYLOAD_TOO_LARGE'
    message = 'Request body is too large.'
  }

  // Unexpected server failures must not expose internal details in production.
  if (statusCode >= 500) {
    code = 'INTERNAL_SERVER_ERROR'
    if (isProduction) {
      message = 'Internal server error'
    }
  }

  const response = {
    success: false,
    error: {
      code,
      message,
    },
  }

  // Validation details are safe to expose and are only attached to 4xx errors.
  if (err.details && statusCode < 500) {
    response.error.details = err.details
  }

  if (!isProduction && err.stack) {
    response.error.stack = err.stack
  }

  res.status(statusCode).json(response)
}

export const notFound = (_req, _res, next) => {
  const err = new Error('Not found')
  err.statusCode = 404
  err.code = 'NOT_FOUND'
  next(err)
}

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next)
}
