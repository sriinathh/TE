# Telangana Echo Media — Implementation Checklist (v3.0)

## Completed & Verified in SQLite
- [x] Chief Administrator profile updated to `SRINATH POTHARAJU` (`TE-ADMIN-0001`, password untouched)
- [x] Digital Staff ID Card Registry (`/admin/id-cards`) with lifecycle (`draft`, `issued`, `active`, `expired`, `suspended`, `revoked`, `lost`, `reissued`)
- [x] Public QR Verification Route (`/verify/:token` & `/api/verify/:token`) reflecting real-time revocations & company-ID disclaimer
- [x] Echo Voice sticky mini audio player (`public/voice.js`) — Telugu/English/Hindi, 0.5x–2x speed, paragraph highlight, continuous play, playlist, play analytics (`audio_plays`)
- [x] System Health & Performance Dashboard (`/admin/system-health`) with real Node RSS/heap, SQLite size, uptime, readers, SSE clients, integration status
- [x] Versioned API endpoints (`/api/v1/health`, `/api/v1/articles`, `/api/v1/verify/:token`, `/api/v1/id-cards`, `/api/v1/audio/play`, `/api/v1/audio/stats`)
- [x] 13 Dynamic Organization & Policy pages + Author profiles + Job detail pages + Verified Complaint Tracker (`/track-complaint`)
- [x] Admin Central Inbox (`/admin/inbox`) & Website Management CMS (`public/admin-cms.js`)
- [x] Material Design 3 UI + Google Material Symbols Rounded + 5 color themes + scrollable nav + dynamic notifications

## Requires External Setup / Future Enterprise Scaling
- [ ] Cloud TTS MP3 caching pipeline (requires `TTS_PROVIDER` + `TTS_API_KEY`)
- [ ] Outbound SMTP email queue for contact/grievance/job acknowledgements
- [ ] Optional PostgreSQL + Redis + S3 migration if scaling to multi-server horizontal deployment
- [ ] 2FA (TOTP) for admin accounts before public internet exposure
- [ ] Camera-based mobile QR scanner page (URL lookup & manual code entry work out of the box)
