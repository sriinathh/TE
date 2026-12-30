# Telangana Echo Media — Production Deployment Guide

## Requirements
- **Node.js 24+** (uses built-in `node:sqlite`, `node:zlib`, `node:http` — **zero `npm install` packages required!**)
- Persistent disk volume for `telangana_echo.db` (plus WAL files) and `uploads/`
- Reverse proxy (Nginx / Caddy / Cloudflare) with HTTPS TLS certificate (required for camera QR scanning, voice typing, geolocation, and PWA installation on mobile phones)

## First-Time Setup
1. Copy `.env.example` → `.env`.
2. Set a strong `ADMIN_PASSWORD` (12+ chars), `REPORTER_PASSWORD`, `PORT=3000`, `HOST=127.0.0.1`, and `SECURE_COOKIE=1` behind HTTPS.
3. Configure **Echo AI** & **Cloudinary Media CDN** (optional — local `uploads/` fallback works automatically when unset):
   ```env
   MISTRAL_API_KEY=your_mistral_key
   MISTRAL_MODEL=mistral-small-latest
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   CLOUDINARY_FOLDER=telangana-echo
   ```
   When Cloudinary is configured, both images and videos upload directly to Cloudinary via signed REST API (zero npm dependencies), and deleting an article permanently also deletes its linked image/video from both SQLite and Cloudinary.
4. Start the server:
   - Development (hot reload): `npm run dev` (or zero-dep `npm run dev:watch`)
   - Production: `npm start`
   Graceful shutdown on `SIGINT` / `SIGTERM` cleanly closes SSE streams, HTTP listener, and SQLite DB.

## Nginx Reverse Proxy Snippet
```nginx
server {
  listen 443 ssl http2;
  server_name telanganaecho.in;
  client_max_body_size 75M;

  location /api/events {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Connection "";
    proxy_buffering off;
    proxy_read_timeout 3600s;
  }

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  }
}
```

## Backups
Schedule daily `GET /api/admin/backup?format=sqlite` (consistent `VACUUM INTO` snapshot) or file-level SQLite online backup to off-site storage. Never commit `.env`, `*.db*`, or `backups/` to git (already listed in `.gitignore`).
