# Telangana Echo Media — API Documentation (v3.0)

Zero-dependency Node.js 24 ES-module REST API backed by SQLite (`node:sqlite`, WAL mode). Responses > 1 KB automatically use `gzip` when `Accept-Encoding: gzip` is sent.

## Public & Versioned Read Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Basic server & DB counts (`articles`, `categories`, `districts`, `epapers`) |
| `GET` | `/api/v1/health` | V3.0 runtime health (`version`, `uptimeSec`, `memoryMb`, `activeIdCards`) |
| `GET` | `/api/bootstrap?vid=<id>` | Full public newsroom payload (published articles, categories, districts, settings, programs, polls, ads, e-Papers) |
| `GET` | `/api/v1/articles?limit=20&offset=0` | Paginated published articles list |
| `GET` | `/api/org/bootstrap` | Dynamic Organization & Policy pages payload (`departments`, `adPackages`, `jobs`, `policies`, `footerSections`, live DB stats) |
| `GET` | `/api/author/:slug` | Public staff profile + published articles by that author |
| `GET` | `/api/jobs/:slug` | Individual job vacancy detail |
| `GET` | `/api/verify/:token` | Live staff ID verification lookup (also accepts Employee ID; `/api/v1/verify/:token` alias) |
| `GET` | `/api/v1/audio/stats` | Aggregate Echo Voice play counts by language + configured TTS provider |
| `GET` | `/api/epapers` | Published e-Paper editions |
| `GET` | `/api/live` | Live broadcast status, HLS/YouTube config, programme schedule, updates, moderated chat |
| `GET` | `/api/weather?district=Hyderabad` | Cached Open-Meteo weather (15-min TTL, no API key required) |
| `GET` | `/api/events` | Server-Sent Events stream (`breaking`, `live_status`, `live_chat`) |
| `GET` | `/rss.xml`, `/rss/:cat.xml`, `/rss/district/:slug.xml` | Dynamic RSS 2.0 XML feeds (`?lang=te|hi`) |
| `GET` | `/sitemap.xml`, `/news-sitemap.xml`, `/robots.txt` | Dynamic SEO & Google News sitemaps |

## Public Interaction & Submissions

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/view` | Increment article view counter |
| `POST` | `/api/react` | Record article reaction |
| `POST` | `/api/comments` | Queue moderated reader comment |
| `POST` | `/api/poll/vote` | Cast poll vote |
| `POST` | `/api/subscribe` | Newsletter subscription |
| `POST` | `/api/audio/play` (`/api/v1/audio/play`) | Log Echo Voice play event |
| `POST` | `/api/citizen/submit` | Citizen report / local problem / anonymous tip |
| `GET` | `/api/citizen/track?id=TE-...` | Track citizen submission |
| `POST` | `/api/contact/submit` | Contact enquiry (`TE-MSG-...`) |
| `POST` | `/api/advertise/enquire` | Advertising enquiry (`TE-ADV-...`) |
| `POST` | `/api/careers/apply` | Job application (`TE-JOB-...`) |
| `POST` | `/api/fact-check/submit` | Submit viral claim (`TE-FC-...`) |
| `POST` | `/api/corrections/submit` | Report correction (`TE-COR-...`) |
| `POST` | `/api/grievance/submit` | File grievance (`TE-GRV-...`) |
| `POST` | `/api/privacy/request` | Data/privacy request (`TE-PRV-...`) |
| `GET` | `/api/track?ref=...&verify=...` | Privacy-verified status tracker (requires matching email or >=6-digit phone for sensitive tickets) |

## Authenticated Admin / Newsroom Endpoints

Cookie auth (`te_session`, `HttpOnly`, scrypt-hashed passwords). Unauthenticated calls return `401 Unauthorized`.

- **Auth:** `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **State:** `GET /api/admin/state` (or `/api/reporter/state`), `GET /api/admin/system-health`
- **Articles:** `POST /api/admin/post/save`, `POST /api/admin/post/bulk`
- **Assignments:** `POST /api/admin/assignments/save`, `POST /api/admin/assignments/delete`
- **Media:** `POST /api/admin/upload`, `POST /api/admin/media/save-edited`, `POST /api/admin/media/delete`
- **e-Paper & Broadcast:** `POST /api/admin/epaper/save`, `POST /api/admin/live/program/save|delete`, `POST /api/admin/settings`
- **Echo AI:** `POST /api/admin/ai` (Mistral primary + Gemini fallback), `POST /api/admin/ai/duplicates` (offline Jaccard check)
- **ID Card Studio:** `GET /api/admin/id-cards` (`/api/v1/id-cards`), `POST /api/admin/id-cards/save`, `POST /api/admin/id-cards/status`, `POST /api/admin/id-cards/delete`
- **Dynamic CMS:** `GET /api/admin/inbox`, `POST /api/admin/inbox/update`, `POST /api/admin/pages/save`, `POST /api/admin/policies/save`, `POST /api/admin/departments/save`, `POST /api/admin/ad-packages/save`, `POST /api/admin/jobs/save|delete`, `POST /api/admin/footer/save`
- **Backups:** `GET /api/admin/backup?format=json`, `GET /api/admin/backup?format=sqlite` (`VACUUM INTO`), `POST /api/admin/restore`
