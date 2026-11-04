import { db } from "./db.js";
import { presentComment, presentVideo } from "./presenters.js";

/* One shared projection so every endpoint returns the same video shape.
   All statements are prepared once and fully parameterised. */
const VIDEO_FIELDS = `
  v.id, v.title, v.description, v.category, v.thumbnail_url, v.video_url,
  v.duration_label, v.views_count, v.published_at, v.author_name, v.channel_id,
  c.name AS channel_name,
  c.handle AS channel_handle,
  c.avatar_url AS avatar_url,
  c.subscribers_seed AS channel_subscribers,
  c.verified AS channel_verified,
  v.likes_seed + (SELECT COUNT(*) FROM video_votes vv WHERE vv.video_id = v.id AND vv.value = 1)  AS like_count,
  v.dislikes_seed + (SELECT COUNT(*) FROM video_votes vv WHERE vv.video_id = v.id AND vv.value = -1) AS dislike_count,
  (SELECT COUNT(*) FROM comments cm WHERE cm.video_id = v.id) AS comment_count
`;

const FROM = "FROM videos v JOIN channels c ON c.id = v.channel_id";

const videoByIdStmt = db.prepare(`SELECT ${VIDEO_FIELDS} ${FROM} WHERE v.id = ?`);

export const findVideoRow = (id) => videoByIdStmt.get(id);

const commentsForVideo = db.prepare(`
  SELECT cm.id, cm.body, cm.parent_id, cm.created_at, cm.likes_seed AS likes,
         u.display_name, u.handle, u.avatar_color
  FROM comments cm
  JOIN users u ON u.id = cm.user_id
  WHERE cm.video_id = ?
  ORDER BY cm.created_at DESC, cm.id DESC
  LIMIT ?
`);

export const commentsPreview = (videoId, limit = 3) =>
  commentsForVideo.all(videoId, limit).map(presentComment);

export const viewerContext = (videoId, userId) => {
  if (!userId) return { viewerVote: 0, viewerSubscribed: false };

  const vote = db
    .prepare("SELECT value FROM video_votes WHERE user_id = ? AND video_id = ?")
    .get(userId, videoId);

  const sub = db
    .prepare(
      `SELECT 1 AS ok FROM subscriptions s
       JOIN videos v ON v.channel_id = s.channel_id
       WHERE s.user_id = ? AND v.id = ?`,
    )
    .get(userId, videoId);

  return { viewerVote: vote?.value ?? 0, viewerSubscribed: Boolean(sub) };
};

export const buildVideo = (row, { userId, withComments = true } = {}) => {
  if (!row) return null;
  const extras = viewerContext(row.id, userId);
  if (withComments) extras.comments = commentsPreview(row.id);
  return presentVideo(row, extras);
};

const LIST_SELECT = `SELECT ${VIDEO_FIELDS} ${FROM}`;

export const listVideos = ({ q, category, limit, cursor }) => {
  const clauses = [];
  const params = [];

  if (q) {
    clauses.push("(v.title LIKE ? OR v.description LIKE ? OR c.name LIKE ?)");
    const like = `%${q}%`;
    params.push(like, like, like);
  }

  if (category && category !== "All") {
    clauses.push("v.category = ?");
    params.push(category);
  }

  if (cursor) {
    clauses.push("v.id > ?");
    params.push(cursor);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  /* Ascending id keeps the original feed order of the restored UI; the seed
     publishes all videos at the same timestamp. */
  const rows = db
    .prepare(`${LIST_SELECT} ${where} ORDER BY v.id ASC LIMIT ?`)
    .all(...params, limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return { rows: page, nextCursor: hasMore ? page[page.length - 1].id : null };
};

export const listVideoComments = ({ videoId, limit, cursor }) => {
  const rows = db
    .prepare(
      `SELECT cm.id, cm.body, cm.parent_id, cm.created_at, cm.likes_seed AS likes,
              u.display_name, u.handle, u.avatar_color
       FROM comments cm JOIN users u ON u.id = cm.user_id
       WHERE cm.video_id = ? AND (? = 0 OR cm.id < ?)
       ORDER BY cm.id DESC
       LIMIT ?`,
    )
    .all(videoId, cursor ?? 0, cursor ?? 0, limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    rows: page.map(presentComment),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
};

export const channelByHandle = (handle) =>
  db
    .prepare(
      `SELECT c.*,
        (SELECT COUNT(*) FROM subscriptions s WHERE s.channel_id = c.id) + c.subscribers_seed AS subscriber_count,
        (SELECT COUNT(*) FROM videos v WHERE v.channel_id = c.id) AS video_count
       FROM channels c WHERE c.handle = ?`,
    )
    .get(handle);

export const channelVideos = ({ channelId, limit, cursor, userId }) => {
  const rows = db
    .prepare(
      `SELECT ${VIDEO_FIELDS} ${FROM}
       WHERE v.channel_id = ? AND (? = 0 OR v.id > ?)
       ORDER BY v.id ASC LIMIT ?`,
    )
    .all(channelId, cursor ?? 0, cursor ?? 0, limit + 1);

  const hasMore = rows.length > limit;
  const page = hasMore ? rows.slice(0, limit) : rows;

  return {
    rows: page.map((row) => buildVideo(row, { userId, withComments: false })),
    nextCursor: hasMore ? page[page.length - 1].id : null,
  };
};
