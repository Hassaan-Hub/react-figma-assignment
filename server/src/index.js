import crypto from "node:crypto";
import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { config } from "./config.js";
import { db } from "./db.js";
import { ApiError, errorHandler, notFoundHandler, tooMany } from "./errors.js";
import authRoutes from "./routes/auth.js";
import videoRoutes from "./routes/videos.js";
import commentRoutes from "./routes/comments.js";
import channelRoutes from "./routes/channels.js";
import playlistRoutes from "./routes/playlists.js";
import meRoutes from "./routes/me.js";

const app = express();

/* Express sits behind Vite's dev proxy / a reverse proxy in prod. Trusting one
   hop makes rate limiting key on the real client address. */
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        defaultSrc: ["'none'"],
        imgSrc: ["'self'", "data:"],
        baseUri: ["'none'"],
        formAction: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
    referrerPolicy: { policy: "no-referrer" },
    frameguard: { action: "deny" },
  }),
);

app.use(
  cors({
    origin(origin, callback) {
      // Same-origin requests (and curl) send no Origin header.
      if (!origin) return callback(null, true);
      if (config.corsOrigins.includes(origin)) return callback(null, true);
      return callback(new ApiError(403, "CORS_BLOCKED", "Origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    maxAge: 600,
  }),
);

app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

/* Request id + structured log line. Bodies are never logged. */
app.use((req, res, next) => {
  req.id = crypto.randomUUID();
  res.setHeader("X-Request-Id", req.id);

  const startedAt = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - startedAt) / 1e6;
    console.log(
      `${new Date().toISOString()} ${req.id} ${req.method} ${req.path} ${res.statusCode} ${ms.toFixed(1)}ms`,
    );
  });

  next();
});

const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, _res, next) => next(tooMany("Too many attempts, try again in a minute")),
});

const writeLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  keyGenerator: (req) => (req.user ? `u:${req.user.id}` : `ip:${req.ip}`),
  handler: (_req, _res, next) => next(tooMany("Slow down a little")),
});

app.get("/api/health", (_req, res) => {
  res.json({ data: { ok: true, uptime: process.uptime() } });
});

app.use("/api/auth", authLimiter, authRoutes);

/* Writes are throttled per user; reads are not. */
app.use("/api/videos/:id/vote", writeLimiter);
app.use("/api/videos/:id/comments", (req, res, next) =>
  req.method === "POST" ? writeLimiter(req, res, next) : next(),
);
app.use("/api/comments/:id/vote", writeLimiter);
app.use("/api/channels/:id/subscribe", writeLimiter);

app.use("/api/videos", videoRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/channels", channelRoutes);
app.use("/api/playlists", writeLimiter, playlistRoutes);
app.use("/api/me", meRoutes);

/* Static media: images only, no directory listing, no dotfiles. */
app.use(
  "/media",
  express.static(config.mediaDir, {
    index: false,
    dotfiles: "deny",
    fallthrough: true,
    maxAge: "1h",
    setHeaders(res) {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Disposition", "inline");
    },
  }),
);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(config.port, () => {
  console.log(`SetTub API listening on http://localhost:${config.port} (${config.nodeEnv})`);
});

const shutdown = (signal) => {
  console.log(`\n${signal} received, shutting down`);
  server.close(() => {
    try {
      db.close();
    } catch {
      /* already closed */
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
