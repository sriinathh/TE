# Telangana Echo Media — Platform v8.0

**Newspaper:** తెలంగాణ ఎకో | **Website:** Telangana Echo | **Live TV:** TE LIVE | **Mic:** TE NEWS
**Tagline:** ప్రజల గొంతుక — తెలంగాణ ప్రతిధ్వని

Zero-dependency full-stack digital newsroom, broadsheet e-Paper generator, TE LIVE broadcasting platform, social media news poster studio, and multilingual (Telugu / English / Hindi) CMS powered by **Node.js 24 + built-in SQLite (`node:sqlite`)**.

---

## 1. Quick Start

```bash
# Requires Node.js 22.5+ (tested on Node.js 24.20.0)
cp .env.example .env   # Windows: copy .env.example .env
# Edit .env to set a strong ADMIN_PASSWORD (12+ chars) and optional AI keys
npm start
```

- **Public Website:** `http://127.0.0.1:3000`
- **Live TV Studio:** `http://127.0.0.1:3000/live`
- **e-Paper Reader:** `http://127.0.0.1:3000/epaper`
- **Citizen Desk:** `http://127.0.0.1:3000/submit`
- **Admin Dashboard:** `http://127.0.0.1:3000/admin` (or discreet *Admin Login* in footer)
- **Reporter Login:** `http://127.0.0.1:3000/reporter/login`

Syntax verification:
```bash
npm run check
```

---

## 2. Database Setup & Legacy Migration

- Uses built-in `node:sqlite` (`DatabaseSync`) storing data persistently in `telangana_echo.db` (WAL mode enabled).
- On first startup, **all existing articles, polls, citizen reports, promises, fact checks, ads, and e-Papers from `data.json`** are automatically migrated into SQLite without data loss.
- Pre-redesign original files are backed up under `backups/pre_redesign_backup/`.
- All **39 news categories** and **33 Telangana districts** are seeded in English, Telugu, and Hindi.
- Backups can be downloaded at any time from **Admin → Logs & Backups** in both **JSON** and native **SQLite (`.db`)** formats.

---

## 3. Admin Accounts & Roles (RBAC)

Default accounts created on initial boot:
- **`admin`** (`Super Admin`) — uses `ADMIN_PASSWORD` from `.env`
- **`reporter`** (`Reporter`) — uses `REPORTER_PASSWORD` from `.env` (or random temporary password printed to console)

Supported roles under **Admin → Team & Roles**:
1. Super Admin
2. Chief Editor
3. Editor
4. Reporter
5. Photographer
6. Video Editor
7. Moderator
8. Advertisement Manager

Passwords are hashed with `crypto.scryptSync` + per-user random salt. Sessions are stored in the SQLite `sessions` table with `HttpOnly` cookies.

---

## 4. Live TV & OBS Broadcasting Setup

TE LIVE **never displays fake live status or fake viewer counts**. Default state is **Offline**.

### Option A — YouTube Live (Recommended, Free)
1. Enable Live Streaming in YouTube Studio for **Telangana Echo News**.
2. Point **OBS Studio → Settings → Stream** to YouTube's RTMP ingest URL and stream key.
3. Copy the active YouTube Live video URL.
4. In **Admin → Live TV Studio**, set:
   - Status: `LIVE NOW`
   - Stream Type: `YouTube Live Embed`
   - YouTube Live URL: your live stream link
   - Reporter / Location / Lower-Third banner text

### Option B — HLS (`.m3u8`) Stream
1. Push OBS Studio RTMP feed to an authorised streaming provider (e.g., Cloudflare Stream, Mux, AWS IVS, Livepeer, or MediaMTX).
2. In **Admin → Live TV Studio**, set Stream Type to `HLS (.m3u8) Stream` and paste the HTTPS `.m3u8` playback URL.
3. The public `/live` page uses native HLS on Safari/iOS and automatically loads `hls.js` on Chrome/Edge/Firefox with reconnect handling and Picture-in-Picture.

When finished broadcasting, switch Status back to **Offline**.

---

## 5. Multilingual & AI Setup

All AI tools are optional and strictly require human editorial approval. Without API keys, manual Telugu/English/Hindi editing works completely offline.

Configure any of these in `.env`:
- `GEMINI_API_KEY` — Enables Google Gemini (`gemini-2.0-flash`) for headlines, summaries, grammar, translation, SEO, social captions, TV scripts, and claim checks.
- `MISTRAL_API_KEY` — Alternative AI provider (`mistral-small-latest`).
- `TRANSLATE_KEY` — Optional Google Cloud Translation v2 key.

---

## 6. SEO, Feeds & PWA

- `GET /sitemap.xml` — Dynamic trilingual sitemap
- `GET /news-sitemap.xml` — Google News XML sitemap
- `GET /rss.xml?lang=en|te|hi` — Language-specific RSS 2.0 feeds
- `GET /robots.txt` — Search crawler rules
- `GET /news/:slug`, `/te/news/:slug`, `/hi/news/:slug` — SSR Open Graph, canonical URL, `hreflang`, and `NewsArticle` JSON-LD schema
- `manifest.json` + `sw.js` — Installable Progressive Web App with offline caching

---

## 7. Production Deployment Checklist

1. Run behind a TLS reverse proxy (Caddy / Nginx / Cloudflare Tunnel) forwarding to `127.0.0.1:3000`.
2. Set `SECURE_COOKIE=1` and a strong `ADMIN_PASSWORD` in `.env`.
3. Schedule daily backups of `telangana_echo.db` and `uploads/`.
4. Configure real official social URLs (WhatsApp Channel, Telegram, X, Threads, Facebook, Instagram, YouTube) in **Admin → Brand & Channels**.
5. Replace sample (`SAMPLE`) migrated articles with licensed photography and verified reporting before public launch.
6. **Android App Readiness:** The PWA manifest, responsive bottom navigation (`Home | Live TV | Districts | e-Paper | More`), and clean JSON REST APIs are ready to wrap with Trusted Web Activity (TWA / Bubblewrap) or Capacitor.

---

## 8. Completed vs. External Integrations Needed

### Completed (Working Out-of-the-Box)
- Full brand SVG identity (`TE` mark, Hyderabad skyline SVG, `TE NEWS` watermark, OG template)
- Trilingual UI (`English | తెలుగు | हिन्दी`) with Noto Sans Telugu & Devanagari typography
- All 39 categories + 33 Telangana districts in SQLite with Admin CRUD & reordering
- Desktop & Mobile responsive homepage matching both design previews + configurable section order
- Real SQLite persistence with automatic legacy `data.json` migration, RBAC auth & audit logs
- Full Article Reading page (font controls, reading progress, bookmark, TTS, Print/PDF, reactions, moderated comments, error reports, corrections, prev/next & related)
- Digital Newspaper / e-Paper Studio (8 templates, drag-and-drop ordering, broadsheet `తెలంగాణ ఎకో` preview, multi-page public reader with zoom/archives/fullscreen/PDF)
- Social Media News Poster & Newspaper Clipping Canvas Generator (all 8 formats, PNG/JPEG export, Telugu font support)
- Live TV & Broadcasting page (honest live/offline status, YouTube/HLS support, schedule CRUD, live text updates, moderated chat, SSE real-time push)
- Citizen Desk (local problem, anonymous tip, misinfo report, photo upload, tracking ID lookup)
- SEO routes (`sitemap.xml`, `news-sitemap.xml`, `rss.xml`, `robots.txt`, JSON-LD)
- All 13 footer policy & info pages
- PWA manifest & service worker

### External Credentials / Third-Party Setup Required
- **YouTube Live / HLS Streaming Provider** (for live video ingest from OBS)
- **Gemini / Mistral / Google Translate API Key** (for AI-assisted drafting & auto-translation)
- **Official WhatsApp Channel / Telegram / X / Threads URLs** (configured in Admin → Brand & Channels)
- **Outbound Internet** (for Open-Meteo live weather & Google Fonts CDN)
- **Strict ISO QR Library** (optional upgrade: the poster generator currently draws a deterministic visual QR badge; connect an offline QR encoder package if full camera-app scanning of long dynamic URLs is needed)
- **TLS Domain & Reverse Proxy** (for public HTTPS hosting)
