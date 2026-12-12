/**
 * Environment configuration and validation.
 *
 * Reads configuration once at startup and fails fast with an actionable error
 * when a required variable is missing or malformed. Values are never logged.
 */

const DEFAULT_DEV_PORT = 5001
const DEFAULT_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
]
const DEFAULT_GEMINI_MODEL = 'gemini-3.6-flash'

const isNonEmpty = (value) => typeof value === 'string' && value.trim() !== ''

/**
 * Parse a comma-separated origin list into normalised URLs.
 * Trailing slashes are removed because browsers compare origins exactly.
 */
export const parseOrigins = (value) => {
  if (!isNonEmpty(value)) return []
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

const isValidUrl = (value) => {
  try {
    const url = new URL(value)
    // Origins must not include a path, query, or hash; browsers compare the
    // exact scheme + host + port string.
    return (
      (url.protocol === 'http:' || url.protocol === 'https:') &&
      url.origin === value
    )
  } catch {
    return false
  }
}

/**
 * Validate the process environment. Throws a single Error listing every
 * problem so a misconfigured deployment fails immediately and clearly.
 *
 * @returns {{ nodeEnv: string, isProduction: boolean, port: number,
 *   corsOrigins: string[], mongoUri: string, geminiApiKey: string,
 *   geminiModel: string }}
 */
export const loadConfig = (env = process.env) => {
  const errors = []
  const nodeEnv = env.NODE_ENV || 'development'
  const isProduction = nodeEnv === 'production'

  const rawPort = env.PORT
  let port = DEFAULT_DEV_PORT
  if (isNonEmpty(rawPort)) {
    const parsed = Number(rawPort)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
      errors.push(
        `PORT must be an integer between 1 and 65535 (received "${rawPort}").`
      )
    } else {
      port = parsed
    }
  }

  const mongoUri = isNonEmpty(env.MONGODB_URI) ? env.MONGODB_URI.trim() : ''
  if (!mongoUri) {
    errors.push(
      'MONGODB_URI is required. Set it to the MongoDB Atlas connection string.'
    )
  } else if (
    !mongoUri.startsWith('mongodb://') &&
    !mongoUri.startsWith('mongodb+srv://')
  ) {
    errors.push(
      'MONGODB_URI must start with "mongodb://" or "mongodb+srv://".'
    )
  }

  // CORS_ORIGIN is mandatory in production so the API never falls back to a
  // wildcard. Development falls back to the local Vite ports.
  let corsOrigins = parseOrigins(env.CORS_ORIGIN)
  if (isProduction && corsOrigins.length === 0) {
    errors.push(
      'CORS_ORIGIN is required in production. Provide a comma-separated list of allowed frontend origins.'
    )
  }
  if (!isProduction && corsOrigins.length === 0) {
    corsOrigins = DEFAULT_DEV_ORIGINS
  }
  for (const origin of corsOrigins) {
    if (!isValidUrl(origin)) {
      errors.push(
        `CORS_ORIGIN contains an invalid origin: "${origin}". Use full http(s) origins without a path.`
      )
    }
  }

  // Gemini configuration. The API key is required so the backend can call
  // the real Gemini model. The model has a safe default.
  const geminiApiKey = isNonEmpty(env.GEMINI_API_KEY) ? env.GEMINI_API_KEY.trim() : ''
  if (!geminiApiKey) {
    errors.push(
      'GEMINI_API_KEY is required. Set it to your Google Gemini API key.'
    )
  }
  const geminiModel = isNonEmpty(env.GEMINI_MODEL)
    ? env.GEMINI_MODEL.trim()
    : DEFAULT_GEMINI_MODEL

  if (errors.length > 0) {
    const err = new Error(
      `Invalid environment configuration:\n- ${errors.join('\n- ')}`
    )
    err.code = 'CONFIG_ERROR'
    throw err
  }

  return {
    nodeEnv,
    isProduction,
    port,
    corsOrigins,
    mongoUri,
    geminiApiKey,
    geminiModel,
  }
}

const isLocalDevOrigin = (origin, isProduction) =>
  !isProduction &&
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)

/**
 * Whether a request Origin may call the API. Requests without an Origin
 * header (curl, platform health probes, server-to-server) are allowed.
 */
export const isOriginAllowed = (config, origin) => {
  if (!origin) return true
  if (config.corsOrigins.includes(origin)) return true
  return isLocalDevOrigin(origin, config.isProduction)
}

/**
 * Build the cors() options for the validated configuration.
 */
export const buildCorsOptions = (config) => ({
  origin(origin, callback) {
    callback(null, isOriginAllowed(config, origin))
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
  optionsSuccessStatus: 204,
})
