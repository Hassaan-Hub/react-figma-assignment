import fs from "node:fs";
import { config } from "./config.js";
import { db, migrate } from "./db.js";
import { hashPassword } from "./auth.js";

const reset = process.argv.includes("--reset");

if (reset) {
  try {
    fs.rmSync(config.databasePath, { force: true });
    fs.rmSync(`${config.databasePath}-wal`, { force: true });
    fs.rmSync(`${config.databasePath}-shm`, { force: true });
  } catch {
    /* first run: nothing to delete */
  }
  migrate();
}

const MEDIA = "/media";

const CHANNELS = [
  { name: "Yash Mittal", handle: "yash-mittal", subscribers: 600_000, verified: 1, description: "Frontend tutorials, React deep dives and career advice." },
  { name: "Anau Ros", handle: "anau-ros", subscribers: 705_000, verified: 1, description: "Engineering stories, tooling and product breakdowns." },
  { name: "Lex Fridman", handle: "lexfridman", subscribers: 705_000, verified: 1, description: "Long-form conversations about science, technology and people." },
];

const COMMENT_AUTHORS = [
  { name: "Phoenix Baker", handle: "phoenix", color: "#3b82f6" },
  { name: "Lana Steiner", handle: "lana", color: "#ec4899" },
  { name: "Olivia Rhye", handle: "olivia", color: "#10b981" },
];

/* Titles, authors, descriptions and comment text mirror the original mock data
   so the restored UI renders exactly the same content. */
const VIDEOS = [
  {
    title: "How to learn react | A React Roadmap",
    author: "Yash Mittal",
    channel: "lexfridman",
    duration: "18:28",
    description:
      "How to get started\n\nThis is the first part of our series on getting started with React. We cover the basics of components, state, props, and JSX, and set you up with a solid foundation to build your first app. This is going to be a long and detailed journey, so buckle up!",
    comments: [
      { by: "phoenix", body: "Looks good!", likes: 214 },
      { by: "lana", body: "This was really helpful, thank you so much for breaking it down step by step!", likes: 87 },
      { by: "olivia", body: "Amazing explanation. Can't wait for part 2!", likes: 42 },
    ],
  },
  { title: "How much I made with 70M views", author: "Anau Ros", channel: "anau-ros", duration: "14:05", description: "How to get started\n\nThis is the second video in our series on content creation and YouTube growth.", comments: [{ by: "phoenix", body: "Looks good!", likes: 12 }] },
  { title: "Deno just got 2M npm packages", author: "Anau Ros", channel: "anau-ros", duration: "9:41", description: "How to get started\n\nExploring the latest updates in Deno and its growing ecosystem.", comments: [{ by: "phoenix", body: "Looks good!", likes: 8 }] },
  { title: "Best way to learn Socket IO | complex ch...", author: "Anau Ros", channel: "anau-ros", duration: "26:17", description: "How to get started\n\nDeep dive into real-time communication with Socket.IO.", comments: [{ by: "phoenix", body: "Looks good!", likes: 5 }] },
  { title: "Terraform, fig & FreeAPI | Updates in...", author: "Anau Ros", channel: "anau-ros", duration: "11:52", description: "How to get started\n\nLatest updates in infrastructure as code and design tools.", comments: [{ by: "phoenix", body: "Looks good!", likes: 3 }] },
  { title: "Let's learn react from scratch", author: "Anau Ros", channel: "anau-ros", duration: "3:12:40", description: "How to get started\n\nA complete beginner's guide to React from zero.", comments: [{ by: "phoenix", body: "Looks good!", likes: 31 }] },
  { title: "Google's IDX Unveiled : Exclusive First Look", author: "Anau Ros", channel: "anau-ros", duration: "16:34", description: "How to get started\n\nFirst look at Google's new cloud-based development environment.", comments: [{ by: "phoenix", body: "Looks good!", likes: 19 }] },
  { title: "Google and Pieces dropped some interesting...", author: "Anau Ros", channel: "anau-ros", duration: "8:19", description: "How to get started\n\nExploring exciting new developer tools and features.", comments: [{ by: "phoenix", body: "Looks good!", likes: 7 }] },
  { title: "Flutter Dart case Study by @getpieces | Engineering...", author: "Anau Ros", channel: "anau-ros", duration: "22:08", description: "How to get started\n\nA deep case study of Flutter and Dart in production apps.", comments: [{ by: "phoenix", body: "Looks good!", likes: 9 }] },
  { title: "How database works | Engineering side", author: "Anau Ros", channel: "anau-ros", duration: "31:47", description: "How to get started\n\nUnderstanding database internals from an engineering perspective.", comments: [{ by: "phoenix", body: "Looks good!", likes: 44 }] },
  { title: "Building a multi million dollar developer prod...", author: "Anau Ros", channel: "anau-ros", duration: "48:12", description: "How to get started\n\nLessons from building a developer product that scaled.", comments: [{ by: "phoenix", body: "Looks good!", likes: 27 }] },
  { title: "How does a browser work? | Engineering s...", author: "Anau Ros", channel: "anau-ros", duration: "19:53", description: "How to get started\n\nUnderstanding the internals of modern web browsers.", comments: [{ by: "phoenix", body: "Looks good!", likes: 16 }] },
];

const CATEGORIES = ["Web development", "JavaScript", "React JS", "Computer programming", "Podcasts", "Gaming"];

const run = async () => {
  const existing = db.prepare("SELECT COUNT(*) AS n FROM videos").get().n;
  if (existing > 0 && !reset) {
    console.log(`Seed skipped: ${existing} videos already present. Use "npm run reset" to rebuild.`);
    return;
  }

  const demoHash = await hashPassword("DemoPass123!");

  db.transaction(() => {
    const channelIds = {};

    for (const channel of CHANNELS) {
      const result = db
        .prepare(
          `INSERT INTO channels (owner_user_id, name, handle, description, banner_url, avatar_url, subscribers_seed, verified)
           VALUES (NULL, ?, ?, ?, NULL, ?, ?, ?)`,
        )
        .run(channel.name, channel.handle, channel.description, `${MEDIA}/profile.png`, channel.subscribers, channel.verified);

      channelIds[channel.handle] = Number(result.lastInsertRowid);
    }

    const commenterIds = {};

    for (const author of COMMENT_AUTHORS) {
      const email = `${author.handle}@settub.test`;
      const existingUser = db.prepare("SELECT id FROM users WHERE email = ?").get(email);

      const id = existingUser
        ? existingUser.id
        : Number(
            db
              .prepare(
                "INSERT INTO users (email, password_hash, display_name, handle, avatar_url, avatar_color) VALUES (?, ?, ?, ?, ?, ?)",
              )
              .run(email, demoHash, author.name, author.handle, `${MEDIA}/profile.png`, author.color)
              .lastInsertRowid,
          );

      commenterIds[author.handle] = id;
    }

    const demo = db.prepare("SELECT id FROM users WHERE email = ?").get("demo@settub.test");
    const demoId = demo
      ? demo.id
      : Number(
          db
            .prepare(
              "INSERT INTO users (email, password_hash, display_name, handle, avatar_url, avatar_color) VALUES (?, ?, ?, ?, ?, ?)",
            )
            .run("demo@settub.test", demoHash, "Demo User", "demouser", `${MEDIA}/profile.png`, "#ae7aff")
            .lastInsertRowid,
        );

    db.prepare(
      `INSERT OR IGNORE INTO channels (owner_user_id, name, handle, description, banner_url, avatar_url, subscribers_seed, verified)
       VALUES (?, ?, ?, ?, NULL, ?, 0, 0)`,
    ).run(demoId, "Demo User", "demouser", "Demo channel for local testing.", `${MEDIA}/profile.png`);

    VIDEOS.forEach((video, index) => {
      const category = CATEGORIES[index % CATEGORIES.length];

      const result = db
        .prepare(
          `INSERT INTO videos (channel_id, title, author_name, description, category, thumbnail_url, video_url, duration_seconds, duration_label, views_count, likes_seed, dislikes_seed, published_at)
           VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, datetime('now', '-18 hours'))`,
        )
        .run(
          channelIds[video.channel],
          video.title,
          video.author,
          video.description,
          category,
          `${MEDIA}/thumbnail${index + 1}.png`,
          0,
          video.duration,
          100_000,
          2,
          9,
        );

      const videoId = Number(result.lastInsertRowid);

      for (const comment of video.comments) {
        db.prepare(
          "INSERT INTO comments (video_id, user_id, body, parent_id, likes_seed, created_at) VALUES (?, ?, ?, NULL, ?, datetime('now', '-2 hours'))",
        ).run(videoId, commenterIds[comment.by], comment.body, comment.likes);
      }
    });

    for (const name of ["Watch later", "Favorites", "Coding", "Music"]) {
      db.prepare("INSERT OR IGNORE INTO playlists (user_id, name) VALUES (?, ?)").run(demoId, name);
    }
  })();

  const counts = db
    .prepare(
      "SELECT (SELECT COUNT(*) FROM videos) AS videos, (SELECT COUNT(*) FROM channels) AS channels, (SELECT COUNT(*) FROM users) AS users, (SELECT COUNT(*) FROM comments) AS comments",
    )
    .get();

  console.log("Seed complete:", counts);
  console.log("Demo login → email: demo@settub.test   password: DemoPass123!");
};

run().catch((error) => {
  console.error("Seed failed:", error.message);
  process.exit(1);
});
