# Telangana Echo Media — Project Audit (v3.0)

## Existing Stack
- **Runtime:** Node.js v24.20.0 (ES modules, zero npm dependencies)
- **Database:** Built-in `node:sqlite` (`telangana_echo.db`, WAL mode)
- **Frontend:** Vanilla HTML/CSS/JS SPA + Material Design 3 Admin + Canvas studios
- **Chief Administrator:** `SRINATH POTHARAJU` (`TE-ADMIN-0001`, role `super_admin`)

## Active Route Inventory
- **Public News:** `/`, `/category/:slug`, `/districts`, `/news/:slug`, `/te/news/:slug`, `/hi/news/:slug`, `/live`, `/epaper`, `/radio`, `/listen`, `/audio-news`, `/submit`, `/submit-news`, `/verify/:token`
- **Organization & Policies (DB-driven):** `/page/about`, `/page/contact`, `/page/team`, `/author/:slug`, `/page/advertise`, `/page/careers`, `/careers/:slug`, `/page/social`, `/page/rss`, `/page/editorial-policy`, `/page/fact-check-policy`, `/fact-check`, `/page/corrections-policy`, `/page/privacy`, `/page/terms`, `/page/grievance`, `/track-complaint`
- **Admin & Studios:** `/admin`, `/admin/command-centre`, `/editor`, `/reporter`, `/admin/ai-studio`, `/admin/audio-studio`, `/admin/id-cards`, `/admin/epaper-studio`, `/admin/social-studio`, `/admin/photo-editor`, `/admin/broadcast`, `/admin/inbox`, `/admin/pages`, `/admin/policies`, `/admin/careers`, `/admin/advertisements`, `/admin/system-health`, `/overlay`
- **SEO & Feeds:** `/sitemap.xml`, `/news-sitemap.xml`, `/rss.xml`, `/rss/:cat.xml`, `/rss/district/:slug.xml`, `/robots.txt`
- **Versioned APIs:** `/api/v1/health`, `/api/v1/articles`, `/api/v1/verify/:token`, `/api/v1/id-cards`, `/api/v1/audio/play`, `/api/v1/audio/stats`

## Pending External Credentials / Production Items
- `MISTRAL_API_KEY` (or `GEMINI_API_KEY`) for live Echo AI generation
- `TTS_API_KEY` + `TTS_PROVIDER` for cached cloud Telugu/English/Hindi MP3 generation
- Official YouTube Live or HTTPS `.m3u8` HLS ingest for TE LIVE broadcasting
- SMTP / Email provider for outbound ticket/grievance email confirmations
- Real official social channel URLs, office phone, and grievance officer contact in Admin Settings
- HTTPS domain & reverse proxy (Nginx / Caddy / Cloudflare Tunnel) + `SECURE_COOKIE=1`
