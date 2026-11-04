# SetTub

A video browsing UI built with **Next.js 15 (App Router) + TypeScript**, backed by a real
REST API (**Express 5 + SQLite**).

The interface is the original SetTub design — same layout, same purple accent (`#ae7aff`),
same components, same markup. Only two things changed: the app now runs on Next.js, and the
data comes from a local API instead of a hard-coded array.

Live link (old Vite build, UI only, no backend): https://settub.netlify.app/

---

## Run it

Two processes: the API and the frontend.

```bash
# 1. install everything
npm run install:all

# 2. create server/.env from the example and set a JWT secret
cp server/.env.example server/.env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
# paste the output into JWT_SECRET in server/.env

# 3. create the database + seed data
npm run server:seed

# 4. start the API (terminal 1)
npm run server          # http://localhost:4000

# 5. start the frontend (terminal 2)
npm run dev             # http://localhost:3000
```

`next.config.ts` rewrites `/api/*` and `/media/*` to the API, so the browser stays on one
origin and the session cookie is first-party.

Production build:

```bash
npm run build && npm start
```

### Demo account

```
email:    demo@settub.test
password: DemoPass123!
```

Use the **Sign in** button in the navbar.

---

## Project layout

```
app/                      App Router
  layout.tsx              providers + all global CSS imports
  page.tsx                /
  search/page.tsx         /search?q=
  watch/[videoId]/page.tsx
  channel/[channelId]/page.tsx
components/               original SetTub UI, ported to .tsx
  navbar/  Sidebar/  CardFolder/  searchFol/  ChannelFolder/  Auth/
  layouts/                HomeLayout, WatchLayout (replace ChildAppMain / MainAppChild2)
context/                  CardsDataContext (API-backed feed) + AuthContext
hooks/                    useLocalState, useRecentSearches, useQueryParam
lib/api.ts                the only place that talks to the API
types/index.ts            Video, Comment, Playlist, AuthUser, ApiEnvelope
server/                   Express API
  src/config.js           env validation (fails fast)
  src/db.js               SQLite schema
  src/auth.js             password hashing, JWT cookie, refresh rotation
  src/queries.js          prepared statements
  src/presenters.js       DB row -> the exact shape the UI reads
  src/routes/             auth, videos, comments, channels, playlists, me
  src/seed.js             12 videos matching the original mock data
  public/media/           thumbnails + avatar
```

### Notes on the port

- Every component is a client component (`"use client"`), because the original app was fully
  client-rendered. The page files themselves stay server components so `params` /
  `searchParams` can be read on the server.
- `react-router-dom` was replaced by `next/navigation` (`useRouter`, `usePathname`) and
  `next/link` (`href` instead of `to`).
- The navbar needs the current `?q=` value. Instead of `useSearchParams()` — which forces the
  whole shell into a Suspense fallback and blanks the server-rendered HTML — there is a small
  `hooks/useQueryParam.ts` that listens to `popstate` plus a custom `settub:query` event.

---

## API

Base URL `/api`. Success → `{ data }`, error → `{ error: { code, message } }`.

| Method | Path | Auth |
|---|---|---|
| POST | `/auth/register` | – |
| POST | `/auth/login` | – |
| POST | `/auth/refresh` | cookie |
| POST | `/auth/logout` | – |
| GET | `/auth/me` | ✓ |
| GET | `/videos?q=&category=&limit=&cursor=` | – |
| GET | `/videos/:id` | – |
| POST | `/videos/:id/view` | – |
| PUT | `/videos/:id/vote` | ✓ |
| GET | `/videos/:id/comments` | – |
| POST | `/videos/:id/comments` | ✓ |
| PUT | `/comments/:id/vote` | ✓ |
| GET | `/channels/:handle` | – |
| POST | `/channels/:id/subscribe` | ✓ |
| GET | `/playlists` | ✓ |
| POST | `/playlists` | ✓ |
| PUT | `/playlists/:id/items` | ✓ |
| GET | `/me/history` | ✓ |
| PUT | `/me/history/:videoId` | ✓ |

---

## Security notes

- Passwords hashed with bcrypt (cost 12); login errors never reveal whether the email exists.
- Session = 15-minute JWT access cookie + 7-day rotating refresh token (SHA-256 hashed at
  rest). Both `httpOnly`, `SameSite=Lax`, `Secure` in production. No token in `localStorage`.
- All SQL is parameterised; every body/query is validated with zod, unknown keys rejected.
- Length caps: title 120, description 5000, comment 1000, playlist name 80, handle 30.
- Ownership is enforced on every write (403 on foreign ids).
- Rate limits: 5/min on `/auth/*`, 10/min on write endpoints; 429 + `Retry-After`.
- Helmet CSP, `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`.
- CORS is an explicit origin allow-list with credentials; no wildcard.
- Secrets live in `server/.env` (gitignored); `.env.example` holds placeholders only.

---

## Notes

- The video player is a styled mock (as it was originally) — no real video files are stored.
- Signed-in users get likes, subscriptions, comments and playlists from the API. Signed out,
  the UI falls back to the original localStorage behaviour so nothing breaks offline.
- The feed is fetched on the client after mount (same as the original app), so the first paint
  is the layout shell; the watch page shows a skeleton until the feed arrives rather than
  claiming the video does not exist.
