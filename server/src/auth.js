import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "./config.js";
import { db } from "./db.js";
import { unauthorized } from "./errors.js";

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

export const hashPassword = (plain) => bcrypt.hash(plain, config.bcryptRounds);
export const verifyPassword = (plain, hash) => bcrypt.compare(plain, hash);

/* ---------------- access token (JWT, 15 min) ---------------- */

const signAccess = (user) =>
  jwt.sign({ sub: String(user.id), handle: user.handle }, config.jwtSecret, {
    expiresIn: config.accessTtlSeconds,
    issuer: config.jwtIssuer,
  });

const readAccess = (token) => {
  try {
    const payload = jwt.verify(token, config.jwtSecret, { issuer: config.jwtIssuer });
    const id = Number(payload.sub);
    if (!Number.isInteger(id) || id <= 0) return null;
    return id;
  } catch {
    return null;
  }
};

/* ---------------- refresh token (opaque, rotated) ---------------- */

const issueRefresh = (userId) => {
  const raw = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + config.refreshTtlSeconds * 1000).toISOString();

  db.prepare("INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)").run(
    userId,
    hashToken(raw),
    expiresAt,
  );

  return { raw, expiresAt };
};

const cookieOptions = (maxAgeSeconds) => ({
  httpOnly: true,
  secure: config.cookie.secure,
  sameSite: config.cookie.sameSite,
  path: config.cookie.path,
  maxAge: maxAgeSeconds * 1000,
});

export const setSessionCookies = (res, user) => {
  const access = signAccess(user);
  const { raw } = issueRefresh(user.id);

  res.cookie(config.cookie.access, access, cookieOptions(config.accessTtlSeconds));
  res.cookie(config.cookie.refresh, raw, cookieOptions(config.refreshTtlSeconds));
};

export const clearSessionCookies = (res) => {
  const base = { httpOnly: true, secure: config.cookie.secure, sameSite: config.cookie.sameSite, path: config.cookie.path };
  res.clearCookie(config.cookie.access, base);
  res.clearCookie(config.cookie.refresh, base);
};

export const revokeRefreshToken = (raw) => {
  if (!raw) return;
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(raw));
};

/* Rotates: the presented refresh token is deleted and a new pair is issued.
   A replayed old token therefore fails. */
export const rotateRefreshToken = (raw) => {
  if (!raw) return null;

  const row = db
    .prepare("SELECT id, user_id, expires_at FROM sessions WHERE token_hash = ?")
    .get(hashToken(raw));

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(row.id);
    return null;
  }

  db.prepare("DELETE FROM sessions WHERE id = ?").run(row.id);

  const user = db
    .prepare("SELECT id, email, display_name, handle, avatar_url FROM users WHERE id = ?")
    .get(row.user_id);

  return user || null;
};

/* ---------------- middleware ---------------- */

const userById = db.prepare(
  "SELECT id, email, display_name, handle, avatar_url FROM users WHERE id = ?",
);

const attachUser = (req) => {
  const token = req.cookies?.[config.cookie.access];
  if (!token) return null;
  const id = readAccess(token);
  if (!id) return null;
  return userById.get(id) || null;
};

export const optionalAuth = (req, _res, next) => {
  req.user = attachUser(req);
  next();
};

export const requireAuth = (req, _res, next) => {
  req.user = attachUser(req);
  if (!req.user) return next(unauthorized());
  return next();
};

export const publicUser = (user) => ({
  id: user.id,
  email: user.email,
  displayName: user.display_name,
  handle: user.handle,
  avatarUrl: user.avatar_url,
});
