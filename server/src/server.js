import dotenv from 'dotenv'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'

import {
  buildCorsOptions,
  isOriginAllowed,
  loadConfig,
} from './config/env.js'
import { connectDB, getConnectionState, disconnectDB } from './config/db.js'
import { createAnalysis } from './controllers/analysisController.js'
import { validate } from './middleware/validate.js'
import { createAnalysisSchema } from './validators/analysisValidator.js'
import { analysisRoutes } from './routes/analysisRoutes.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'
import {
  createAnalysisLimiter,
  createApiLimiter,
} from './middleware/rateLimiter.js'

// Load .env before validating configuration. In production, platform-provided
// environment variables take precedence because dotenv does not override them.
dotenv.config()

let config
try {
  config = loadConfig()
} catch (err) {
  // Fail fast with actionable configuration errors. Never print values.
  console.error(err.message)
  process.exit(1)
}

const app = express()

// Render/Vercel terminate TLS and forward the client IP; trusting the first
// proxy hop lets rate limiting and secure headers see the real client.
app.set('trust proxy', 1)
app.disable('x-powered-by')

// Expose validated config to route handlers (e.g. Gemini API key/model) without
// logging values. Accessible via req.app.locals.config.
app.locals.config = config

app.use(helmet())
app.use(cors(buildCorsOptions(config)))

// Explicitly reject browser origins that are not on the allowlist. CORS is not
// authentication, but failing loudly makes a misconfigured origin obvious.
app.use((req, res, next) => {
  if (isOriginAllowed(config, req.headers.origin)) return next()
  return res.status(403).json({
    success: false,
    error: {
      code: 'CORS_NOT_ALLOWED',
      message: 'This origin is not allowed to access the API.',
    },
  })
})

app.use(express.json({ limit: '100kb' }))

// Health check lives outside the API rate limiter so platform probes are never
// throttled. It still reports database readiness accurately.
app.get('/api/health', async (_req, res) => {
  const dbState = getConnectionState()
  const ready = dbState === 'connected'
  res.status(ready ? 200 : 503).json({
    status: ready ? 'ok' : 'degraded',
    service: 'briefready-server',
    database: dbState,
  })
})

app.use('/api', createApiLimiter())

// POST /api/analysis (singular) — create a new analysis
app.post(
  '/api/analysis',
  createAnalysisLimiter(),
  validate(createAnalysisSchema, 'body'),
  createAnalysis
)

// GET /api/analyses, GET/PATCH/DELETE /api/analyses/:id — list, read, update, delete
app.use('/api/analyses', analysisRoutes)

app.use(notFound)
app.use(errorHandler)

let server = null
let shuttingDown = false

const start = async () => {
  try {
    await connectDB(config.mongoUri)
    server = app.listen(config.port, () => {
      console.log(
        `BriefReady server running on port ${config.port} (${config.nodeEnv})`
      )
    })
  } catch (err) {
    console.error('Failed to start server:', err.message)
    process.exit(1)
  }
}

const closeHttpServer = () =>
  new Promise((resolve) => {
    if (!server) return resolve()

    const forceTimer = setTimeout(() => {
      console.error('HTTP server did not close within 10s; forcing shutdown.')
      resolve()
    }, 10000)

    server.close(() => {
      clearTimeout(forceTimer)
      console.log('HTTP server closed')
      resolve()
    })
  })

const stop = async () => {
  if (shuttingDown) return
  shuttingDown = true

  await closeHttpServer()
  await disconnectDB()
}

const handleSignal = async (signal) => {
  console.log(`Received ${signal}, shutting down gracefully...`)
  try {
    await stop()
    process.exit(0)
  } catch (err) {
    console.error('Error during shutdown:', err.message)
    process.exit(1)
  }
}

process.on('SIGINT', () => handleSignal('SIGINT'))
process.on('SIGTERM', () => handleSignal('SIGTERM'))

start()

export { app, stop }
