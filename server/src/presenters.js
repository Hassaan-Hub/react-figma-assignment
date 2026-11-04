const AVATAR_PALETTE = [
  "#3b82f6", "#ec4899", "#10b981", "#f59e0b", "#8b5cf6",
  "#ef4444", "#14b8a6", "#6366f1", "#f97316", "#0ea5e9",
];

/* Deterministic colour per handle, so the same person keeps the same avatar
   chip across renders without storing anything extra. */
export const avatarColor = (seed = "") => {
  let hash = 0;
  const text = String(seed);
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 997;
  return AVATAR_PALETTE[hash % AVATAR_PALETTE.length];
};

export const formatCount = (value) => {
  const n = Number(value) || 0;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "")}K`;
  return String(n);
};

export const formatViews = (value) => `${formatCount(value)} Views`;
export const formatSubscribers = (value) => `${formatCount(value)} Subscribers`;

/* SQLite stores "YYYY-MM-DD HH:MM:SS" in UTC without a zone marker. Parsing it
   as-is would treat it as local time, so normalise to an explicit UTC ISO
   string before doing date math. */
const toDate = (value) => {
  if (typeof value !== "string") return new Date(value);
  if (value.includes("T")) return new Date(value.endsWith("Z") ? value : `${value}Z`);
  return new Date(`${value.replace(" ", "T")}Z`);
};

export const relativeTime = (iso) => {
  const then = toDate(iso).getTime();
  if (!Number.isFinite(then)) return "just now";

  const seconds = Math.max(0, Math.floor((Date.now() - then) / 1000));
  const units = [
    { limit: 60, div: 1, label: "second" },
    { limit: 3600, div: 60, label: "minute" },
    { limit: 86_400, div: 3600, label: "hour" },
    { limit: 604_800, div: 86_400, label: "day" },
    { limit: 2_629_800, div: 604_800, label: "week" },
    { limit: 31_557_600, div: 2_629_800, label: "month" },
    { limit: Infinity, div: 31_557_600, label: "year" },
  ];

  for (const unit of units) {
    if (seconds < unit.limit) {
      const amount = Math.max(1, Math.floor(seconds / unit.div));
      return `${amount} ${unit.label}${amount === 1 ? "" : "s"} ago`;
    }
  }

  return "just now";
};

const media = (url) => (url ? url : null);

export const presentComment = (row) => ({
  id: row.id,
  name: row.display_name,
  handle: `@${row.handle}`,
  time: relativeTime(row.created_at),
  text: row.body,
  avatarColor: row.avatar_color || avatarColor(row.handle),
  likes: row.likes,
  parentId: row.parent_id ?? null,
});

/* The frontend contract is unchanged: these are the exact field names the
   existing components already read. */
export const presentVideo = (row, extras = {}) => {
  const channelName = row.channel_name || "Unknown";

  return {
    id: row.id,
    title: row.title,
    description: row.description || "",
    channelId: row.channel_id,
    thumbnail: media(row.thumbnail_url),
    profile: media(row.avatar_url),
    views: formatViews(row.views_count),
    viewsCount: row.views_count,
    time: relativeTime(row.published_at),
    publishedAt: row.published_at,
    author: row.author_name || channelName,
    followChannelName: channelName,
    followerCount: formatSubscribers(row.channel_subscribers || 0),
    channelSubscribers: row.channel_subscribers || 0,
    channelHandle: row.channel_handle ? `@${row.channel_handle}` : "",
    verified: Boolean(row.channel_verified),
    duration: row.duration_label || "",
    likes: row.like_count || 0,
    dislikes: row.dislike_count || 0,
    commentCount: row.comment_count || 0,
    comments: extras.comments || [],
    viewerVote: extras.viewerVote ?? 0,
    viewerSubscribed: Boolean(extras.viewerSubscribed),
  };
};

export const presentChannel = (row, extras = {}) => ({
  id: row.id,
  name: row.name,
  handle: `@${row.handle}`,
  description: row.description || "",
  avatar: media(row.avatar_url),
  banner: media(row.banner_url),
  subscribers: row.subscriber_count || 0,
  subscriberLabel: formatSubscribers(row.subscriber_count || 0),
  videoCount: row.video_count || 0,
  verified: Boolean(row.verified),
  viewerSubscribed: Boolean(extras.viewerSubscribed),
});
