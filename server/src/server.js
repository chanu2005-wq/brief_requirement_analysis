import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import helmet from "helmet";

import { buildCorsOptions, isOriginAllowed, loadConfig } from "./config/env.js";
import { connectDB, getConnectionState, disconnectDB } from "./config/db.js";
import { createAnalysis } from "./controllers/analysisController.js";
import { validate } from "./middleware/validate.js";
import { createAnalysisSchema } from "./validators/analysisValidator.js";
import { analysisRoutes } from "./routes/analysisRoutes.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import {
  createAnalysisLimiter,
  createApiLimiter,
} from "./middleware/rateLimiter.js";

dotenv.config();

let config;
try {
  config = loadConfig();
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

const app = express();

// Trust first proxy hop (Render/Vercel TLS termination) for rate limiting and headers.
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.locals.config = config;

app.use(helmet());

const corsOptions = buildCorsOptions(config);
app.use(cors(corsOptions));
// The global cors() middleware above handles OPTIONS preflight requests.
// Do not add an unnamed wildcard route — Express 5 does not support '*'

// Explicitly reject disallowed browser origins after CORS preflight handling.
app.use((req, res, next) => {
  if (!req.headers.origin || isOriginAllowed(config, req.headers.origin)) {
    return next();
  }
  return res.status(403).json({
    success: false,
    error: {
      code: "CORS_NOT_ALLOWED",
      message: "This origin is not allowed to access the API.",
    },
  });
});

app.use(express.json({ limit: "100kb" }));

// Health check outside rate limiter for Render/uptime probes.
app.get("/api/health", async (_req, res) => {
  const dbState = getConnectionState();
  const ready = dbState === "connected";
  res.status(ready ? 200 : 503).json({
    status: ready ? "ok" : "degraded",
    service: "briefready-server",
    database: dbState,
  });
});

app.use("/api", createApiLimiter());

app.post(
  "/api/analysis",
  createAnalysisLimiter(),
  validate(createAnalysisSchema, "body"),
  createAnalysis,
);

app.use("/api/analyses", analysisRoutes);

app.use(notFound);
app.use(errorHandler);

let server = null;
let shuttingDown = false;

const start = async () => {
  try {
    await connectDB(config.mongoUri);
    server = app.listen(config.port, () => {
      console.log(
        `BriefReady server running on port ${config.port} (${config.nodeEnv})`,
      );
    });
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
};

const closeHttpServer = () =>
  new Promise((resolve) => {
    if (!server) return resolve();

    const forceTimer = setTimeout(() => {
      console.error("HTTP server did not close within 10s; forcing shutdown.");
      resolve();
    }, 10000);

    server.close(() => {
      clearTimeout(forceTimer);
      console.log("HTTP server closed");
      resolve();
    });
  });

const stop = async () => {
  if (shuttingDown) return;
  shuttingDown = true;

  await closeHttpServer();
  await disconnectDB();
};

const handleSignal = async (signal) => {
  console.log(`Received ${signal}, shutting down gracefully...`);
  try {
    await stop();
    process.exit(0);
  } catch (err) {
    console.error("Error during shutdown:", err.message);
    process.exit(1);
  }
};

process.on("SIGINT", () => handleSignal("SIGINT"));
process.on("SIGTERM", () => handleSignal("SIGTERM"));

start();

export { app, stop };
