import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../auth.js";
import { asyncHandler, notFound } from "../errors.js";
import { historyBodySchema, idSchema, paginationSchema, parse } from "../validate.js";
import { buildVideo, findVideoRow } from "../queries.js";

const router = Router();

router.use(requireAuth);

router.get(
  "/history",
  asyncHandler((req, res) => {
    const { limit, cursor } = parse(paginationSchema, req.query);

    const rows = db
      .prepare(
        `SELECT video_id, position_seconds, updated_at FROM watch_history
         WHERE user_id = ?
         ORDER BY updated_at DESC LIMIT ?`,
      )
      .all(req.user.id, limit);

    const page = rows;

    const data = page
      .map((row) => {
        const video = buildVideo(findVideoRow(row.video_id), {
          userId: req.user.id,
          withComments: false,
        });
        return video ? { ...video, positionSeconds: row.position_seconds, watchedAt: row.updated_at } : null;
      })
      .filter(Boolean);

    res.json({ data, nextCursor: null });
  }),
);

router.put(
  "/history/:videoId",
  asyncHandler((req, res) => {
    const videoId = parse(idSchema, req.params.videoId);
    const { positionSeconds } = parse(historyBodySchema, req.body);

    if (!findVideoRow(videoId)) throw notFound("Video not found");

    db.prepare(
      `INSERT INTO watch_history (user_id, video_id, position_seconds, updated_at)
       VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(user_id, video_id)
       DO UPDATE SET position_seconds = excluded.position_seconds, updated_at = excluded.updated_at`,
    ).run(req.user.id, videoId, positionSeconds);

    res.json({ data: { videoId, positionSeconds } });
  }),
);

export default router;
