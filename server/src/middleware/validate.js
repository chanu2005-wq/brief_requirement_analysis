/**
 * Zod validation middleware.
 * Validates request body, params, or query against a Zod schema.
 * On failure, throws a 400 error with structured details.
 */
export const validate = (schema, source = 'body') => (req, res, next) => {
  try {
    const data = source === 'body' ? req.body : source === 'params' ? req.params : req.query
    const result = schema.safeParse(data)

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }))
      const err = new Error('Validation failed')
      err.statusCode = 400
      err.code = 'VALIDATION_ERROR'
      err.details = details
      return next(err)
    }

    // Note: req.params and req.query are read-only getters in Express 5,
    // so we only overwrite req.body. Validation still runs for params/query
    // (throwing 400 on invalid input), and controllers read raw values
    // directly from req.params / req.query.
    if (source === 'body') {
      req.body = result.data
    }

    next()
  } catch (err) {
    next(err)
  }
}
