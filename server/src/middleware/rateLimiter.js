import { rateLimit } from 'express-rate-limit'

/**
 * Rate limiting for the public API.
 *
 * The app is unauthenticated by design, so limits protect the deterministic
 * analysis endpoint and MongoDB from abuse. Responses keep the standard JSON
 * error envelope used by the rest of the API.
 */
const rateLimitResponse = {
  success: false,
  error: {
    code: 'RATE_LIMITED',
    message: 'Too many requests. Please wait a moment and try again.',
  },
}

export const createApiLimiter = ({ windowMs = 15 * 60 * 1000, limit = 300 } = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: rateLimitResponse,
  })

// Analysis creation is the most expensive endpoint (it writes a document), so
// it gets a tighter cap than reads.
export const createAnalysisLimiter = ({ windowMs = 15 * 60 * 1000, limit = 60 } = {}) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: rateLimitResponse,
  })
