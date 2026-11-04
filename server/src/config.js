import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const fail = (message) => {
  // Fail fast at boot rather than at the first request.
  console.error(`[config] ${message}`);
  process.exit(1);
};

const nodeEnv = process.env.NODE_ENV || "development";
const isProd = nodeEnv === "production";

const port = Number(process.env.PORT || 4000);
if (!Number.isInteger(port) || port < 1 || port > 65535) fail("PORT must be a valid port number");

const jwtSecret = process.env.JWT_SECRET || "";
if (jwtSecret.length < 32) {
  fail(
    "JWT_SECRET is missing or shorter than 32 characters.\n" +
      "         Generate one with: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"\n" +
      "         then put it in server/.env",
  );
}

const databasePath = path.resolve(root, process.env.DATABASE_PATH || "data/settub.db");

const origins = (process.env.CORS_ORIGINS || "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://localhost:4173")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

export const config = {
  nodeEnv,
  isProd,
  port,
  root,
  databasePath,
  jwtSecret,
  jwtIssuer: "settub",
  accessTtlSeconds: Number(process.env.ACCESS_TTL_SECONDS || 15 * 60),
  refreshTtlSeconds: Number(process.env.REFRESH_TTL_SECONDS || 7 * 24 * 60 * 60),
  bcryptRounds: Number(process.env.BCRYPT_ROUNDS || 12),
  corsOrigins: origins,
  cookie: {
    access: "settub_at",
    refresh: "settub_rt",
    // `secure` would break plain-http localhost, so it is production-only.
    secure: isProd,
    sameSite: "lax",
    path: "/",
  },
  mediaDir: path.resolve(root, "public/media"),
};
