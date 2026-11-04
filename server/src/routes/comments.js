import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../auth.js";
import { asyncHandler, notFound } from "../errors.js";
import { idSchema, parse, voteSchema } from "../validate.js";

const router = Router();

const commentById = db.prepare("SELECT id FROM comments WHERE id = ?");
const countVotes = db.prepare(
  "SELECT COUNT(*) AS n FROM comment_votes WHERE comment_id = ? AND value = 1",
);

router.put(
  "/:id/vote",
  requireAuth,
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);
    const { value } = parse(voteSchema, req.body);

    if (!commentById.get(id)) throw notFound("Comment not found");

    if (value === 0) {
      db.prepare("DELETE FROM comment_votes WHERE user_id = ? AND comment_id = ?").run(
        req.user.id,
        id,
      );
    } else {
      db.prepare(
        `INSERT INTO comment_votes (user_id, comment_id, value) VALUES (?, ?, ?)
         ON CONFLICT(user_id, comment_id) DO UPDATE SET value = excluded.value`,
      ).run(req.user.id, id, value);
    }

    res.json({ data: { likes: countVotes.get(id).n, viewerVote: value } });
  }),
);

export default router;
