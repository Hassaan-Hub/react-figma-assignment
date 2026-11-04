import crypto from "node:crypto";
import { Router } from "express";
import { db } from "../db.js";
import { optionalAuth, requireAuth } from "../auth.js";
import { asyncHandler, badRequest, notFound } from "../errors.js";
import {
  commentBodySchema,
  idSchema,
  paginationSchema,
  parse,
  voteSchema,
} from "../validate.js";
import {
  buildVideo,
  findVideoRow,
  listVideoComments,
  listVideos,
  commentsPreview,
} from "../queries.js";
import { presentComment } from "../presenters.js";

const router = Router();

/* Anonymous view counting needs a stable, non-identifying handle. This is a
   random cookie — never derived from IP or user agent. */
const sessionIdFor = (req, res) => {
  const existing = req.cookies?.settub_sid;
  if (existing && /^[a-f0-9]{32}$/.test(existing)) return existing;

  const sid = crypto.randomBytes(16).toString("hex");
  res.cookie("settub_sid", sid, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 365 * 24 * 60 * 60 * 1000,
  });
  return sid;
};

router.get(
  "/",
  optionalAuth,
  asyncHandler((req, res) => {
    const { limit, cursor } = parse(paginationSchema, req.query);
    const q = typeof req.query.q === "string" ? req.query.q.trim().slice(0, 120) : "";
    const category =
      typeof req.query.category === "string" ? req.query.category.trim().slice(0, 60) : "";

    const { rows, nextCursor } = listVideos({ q, category, limit, cursor });
    const data = rows.map((row) => buildVideo(row, { userId: req.user?.id }));

    res.json({ data, nextCursor });
  }),
);

router.get(
  "/:id",
  optionalAuth,
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);
    const row = findVideoRow(id);
    if (!row) throw notFound("Video not found");

    res.json({ data: buildVideo(row, { userId: req.user?.id }) });
  }),
);

router.post(
  "/:id/view",
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);
    if (!findVideoRow(id)) throw notFound("Video not found");

    const sid = sessionIdFor(req, res);

    /* The composite primary key makes this idempotent: a refresh does not
       inflate the counter. */
    const inserted = db
      .prepare("INSERT OR IGNORE INTO video_views (video_id, session_id) VALUES (?, ?)")
      .run(id, sid);

    if (inserted.changes === 1) {
      db.prepare("UPDATE videos SET views_count = views_count + 1 WHERE id = ?").run(id);
    }

    const row = findVideoRow(id);
    res.json({ data: { viewsCount: row.views_count, counted: inserted.changes === 1 } });
  }),
);

router.put(
  "/:id/vote",
  requireAuth,
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);
    const { value } = parse(voteSchema, req.body);

    if (!findVideoRow(id)) throw notFound("Video not found");

    if (value === 0) {
      db.prepare("DELETE FROM video_votes WHERE user_id = ? AND video_id = ?").run(req.user.id, id);
    } else {
      db.prepare(
        `INSERT INTO video_votes (user_id, video_id, value) VALUES (?, ?, ?)
         ON CONFLICT(user_id, video_id) DO UPDATE SET value = excluded.value`,
      ).run(req.user.id, id, value);
    }

    const row = findVideoRow(id);
    res.json({ data: { likes: row.like_count, dislikes: row.dislike_count, viewerVote: value } });
  }),
);

router.get(
  "/:id/comments",
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);
    const { limit, cursor } = parse(paginationSchema, req.query);

    if (!findVideoRow(id)) throw notFound("Video not found");

    const { rows, nextCursor } = listVideoComments({ videoId: id, limit, cursor });
    res.json({ data: rows, nextCursor });
  }),
);

router.post(
  "/:id/comments",
  requireAuth,
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);
    const { body, parentId } = parse(commentBodySchema, req.body);

    if (!findVideoRow(id)) throw notFound("Video not found");

    if (parentId) {
      const parent = db
        .prepare("SELECT id, video_id FROM comments WHERE id = ?")
        .get(parentId);

      if (!parent || parent.video_id !== id) {
        throw badRequest("Parent comment does not belong to this video");
      }
    }

    const result = db
      .prepare(
        "INSERT INTO comments (video_id, user_id, body, parent_id) VALUES (?, ?, ?, ?)",
      )
      .run(id, req.user.id, body, parentId ?? null);

    const row = db
      .prepare(
        `SELECT cm.id, cm.body, cm.parent_id, cm.created_at, cm.likes_seed AS likes,
                u.display_name, u.handle, u.avatar_color
         FROM comments cm JOIN users u ON u.id = cm.user_id
         WHERE cm.id = ?`,
      )
      .get(Number(result.lastInsertRowid));

    res.status(201).json({ data: presentComment(row) });
  }),
);

/* Small helper used by the watch page to refresh only the comment count. */
router.get(
  "/:id/comments/preview",
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);
    if (!findVideoRow(id)) throw notFound("Video not found");
    res.json({ data: commentsPreview(id, 3) });
  }),
);

export default router;
