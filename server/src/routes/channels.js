import { Router } from "express";
import { db } from "../db.js";
import { optionalAuth, requireAuth } from "../auth.js";
import { asyncHandler, notFound } from "../errors.js";
import { idSchema, paginationSchema, parse } from "../validate.js";
import { channelByHandle, channelVideos } from "../queries.js";
import { presentChannel } from "../presenters.js";

const router = Router();

const handleSchema = (value) => String(value).trim().toLowerCase().replace(/^@/, "");

router.get(
  "/:handle",
  optionalAuth,
  asyncHandler((req, res) => {
    const handle = handleSchema(req.params.handle).slice(0, 30);
    if (!/^[a-z0-9_-]+$/.test(handle)) throw notFound("Channel not found");

    const row = channelByHandle(handle);
    if (!row) throw notFound("Channel not found");

    const subscribed = req.user
      ? Boolean(
          db
            .prepare("SELECT 1 AS ok FROM subscriptions WHERE user_id = ? AND channel_id = ?")
            .get(req.user.id, row.id),
        )
      : false;

    const { limit, cursor } = parse(paginationSchema, req.query);
    const { rows, nextCursor } = channelVideos({
      channelId: row.id,
      limit,
      cursor,
      userId: req.user?.id,
    });

    res.json({
      data: { channel: presentChannel(row, { viewerSubscribed: subscribed }), videos: rows },
      nextCursor,
    });
  }),
);

router.post(
  "/:id/subscribe",
  requireAuth,
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);

    const channel = db.prepare("SELECT id FROM channels WHERE id = ?").get(id);
    if (!channel) throw notFound("Channel not found");

    const existing = db
      .prepare("SELECT 1 AS ok FROM subscriptions WHERE user_id = ? AND channel_id = ?")
      .get(req.user.id, id);

    if (existing) {
      db.prepare("DELETE FROM subscriptions WHERE user_id = ? AND channel_id = ?").run(
        req.user.id,
        id,
      );
    } else {
      db.prepare("INSERT INTO subscriptions (user_id, channel_id) VALUES (?, ?)").run(
        req.user.id,
        id,
      );
    }

    const count = db
      .prepare(
        `SELECT (SELECT COUNT(*) FROM subscriptions WHERE channel_id = ?) + subscribers_seed AS n
         FROM channels WHERE id = ?`,
      )
      .get(id, id);

    res.json({ data: { subscribed: !existing, subscribers: count.n } });
  }),
);

export default router;
