import { Router } from "express";
import { db } from "../db.js";
import { requireAuth } from "../auth.js";
import { asyncHandler, conflict, forbidden, notFound } from "../errors.js";
import { idSchema, parse, playlistBodySchema, playlistItemSchema } from "../validate.js";

const router = Router();

const MAX_PLAYLISTS = 50;

router.use(requireAuth);

const listPlaylists = db.prepare(`
  SELECT p.id, p.name, p.created_at,
         (SELECT COUNT(*) FROM playlist_items pi WHERE pi.playlist_id = p.id) AS item_count
  FROM playlists p
  WHERE p.user_id = ?
  ORDER BY p.id ASC
`);

const itemsFor = db.prepare(
  "SELECT video_id FROM playlist_items WHERE playlist_id = ? ORDER BY position ASC, added_at ASC",
);

const present = (row) => ({
  id: row.id,
  name: row.name,
  itemCount: row.item_count,
  videoIds: itemsFor.all(row.id).map((item) => item.video_id),
});

router.get(
  "/",
  asyncHandler((req, res) => {
    res.json({ data: listPlaylists.all(req.user.id).map(present) });
  }),
);

router.post(
  "/",
  asyncHandler((req, res) => {
    const { name } = parse(playlistBodySchema, req.body);

    const count = db
      .prepare("SELECT COUNT(*) AS n FROM playlists WHERE user_id = ?")
      .get(req.user.id).n;

    if (count >= MAX_PLAYLISTS) throw conflict(`You can have at most ${MAX_PLAYLISTS} playlists`);

    const duplicate = db
      .prepare("SELECT 1 AS ok FROM playlists WHERE user_id = ? AND lower(name) = lower(?)")
      .get(req.user.id, name);

    if (duplicate) throw conflict("A playlist with that name already exists");

    const result = db
      .prepare("INSERT INTO playlists (user_id, name) VALUES (?, ?)")
      .run(req.user.id, name);

    const row = listPlaylists.all(req.user.id).find((p) => p.id === Number(result.lastInsertRowid));
    res.status(201).json({ data: present(row) });
  }),
);

/* Ownership is checked before anything is written: a foreign playlist id is a
   403, never a silent no-op. */
router.put(
  "/:id/items",
  asyncHandler((req, res) => {
    const id = parse(idSchema, req.params.id);
    const { videoId, action } = parse(playlistItemSchema, req.body);

    const playlist = db.prepare("SELECT id, user_id FROM playlists WHERE id = ?").get(id);
    if (!playlist) throw notFound("Playlist not found");
    if (playlist.user_id !== req.user.id) throw forbidden();

    const video = db.prepare("SELECT id FROM videos WHERE id = ?").get(videoId);
    if (!video) throw notFound("Video not found");

    if (action === "add") {
      const nextPosition = db
        .prepare("SELECT COALESCE(MAX(position), 0) + 1 AS n FROM playlist_items WHERE playlist_id = ?")
        .get(id).n;

      db.prepare(
        `INSERT INTO playlist_items (playlist_id, video_id, position) VALUES (?, ?, ?)
         ON CONFLICT(playlist_id, video_id) DO NOTHING`,
      ).run(id, videoId, nextPosition);
    } else {
      db.prepare("DELETE FROM playlist_items WHERE playlist_id = ? AND video_id = ?").run(id, videoId);
    }

    const row = listPlaylists.all(req.user.id).find((p) => p.id === id);
    res.json({ data: present(row) });
  }),
);

export default router;
