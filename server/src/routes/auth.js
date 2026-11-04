import { Router } from "express";
import { db } from "../db.js";
import {
  clearSessionCookies,
  hashPassword,
  publicUser,
  requireAuth,
  revokeRefreshToken,
  rotateRefreshToken,
  setSessionCookies,
  verifyPassword,
} from "../auth.js";
import { config } from "../config.js";
import { asyncHandler, conflict, unauthorized } from "../errors.js";
import { loginSchema, parse, registerSchema } from "../validate.js";

const router = Router();

const findByEmail = db.prepare("SELECT * FROM users WHERE email = ?");
const findByHandle = db.prepare("SELECT id FROM users WHERE handle = ?");

/* Every registered user gets a channel so the UI always has an author to show. */
const createChannel = db.prepare(
  "INSERT INTO channels (owner_user_id, name, handle, description, avatar_url, subscribers_seed, verified) VALUES (?, ?, ?, ?, ?, 0, 0)",
);

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const input = parse(registerSchema, req.body);

    if (findByEmail.get(input.email)) throw conflict("That email is already registered");
    if (findByHandle.get(input.handle)) throw conflict("That handle is already taken");

    const passwordHash = await hashPassword(input.password);

    const user = db.transaction(() => {
      const result = db
        .prepare(
          "INSERT INTO users (email, password_hash, display_name, handle, avatar_url) VALUES (?, ?, ?, ?, NULL)",
        )
        .run(input.email, passwordHash, input.displayName, input.handle);

      const id = Number(result.lastInsertRowid);
      createChannel.run(id, input.displayName, input.handle, "", null);

      return db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    })();

    setSessionCookies(res, user);
    res.status(201).json({ data: { user: publicUser(user) } });
  }),
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const input = parse(loginSchema, req.body);
    const user = findByEmail.get(input.email);

    /* Same generic message whether the email or the password was wrong, so the
       endpoint cannot be used to enumerate accounts. */
    if (!user) throw unauthorized("Invalid email or password");

    const ok = await verifyPassword(input.password, user.password_hash);
    if (!ok) throw unauthorized("Invalid email or password");

    setSessionCookies(res, user);
    res.json({ data: { user: publicUser(user) } });
  }),
);

router.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const raw = req.cookies?.[config.cookie.refresh];
    const user = rotateRefreshToken(raw);

    if (!user) {
      clearSessionCookies(res);
      throw unauthorized("Session expired, please sign in again");
    }

    setSessionCookies(res, user);
    res.json({ data: { user: publicUser(user) } });
  }),
);

router.post("/logout", (req, res) => {
  revokeRefreshToken(req.cookies?.[config.cookie.refresh]);
  clearSessionCookies(res);
  res.json({ data: { ok: true } });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ data: { user: publicUser(req.user) } });
});

export default router;
