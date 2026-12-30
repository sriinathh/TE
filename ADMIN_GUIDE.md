# Telangana Echo Media — Admin Guide

## Accessing the Console
- **Main Command Centre:** `/admin` (also `/admin/command-centre`)
- **Editor Desk:** `/editor`
- **Mobile Reporter Desk:** `/reporter`
- **Direct Studio URLs:** `/admin/ai-studio`, `/admin/epaper-studio`, `/admin/social-studio`, `/admin/photo-editor`, `/admin/broadcast`, `/admin/id-cards`, `/admin/audio-studio`, `/admin/inbox`, `/admin/pages`, `/admin/policies`, `/admin/careers`, `/admin/advertisements`, `/admin/footer`, `/admin/system-health`

Keyboard shortcut: press **`Ctrl+K`** (or `Cmd+K`) anywhere in `/admin` for quick module jump.

## Chief Administrator Account
- Username: `admin`
- Display Name: `SRINATH POTHARAJU`
- Employee ID: `TE-ADMIN-0001`
- Role: `super_admin` (password managed privately in `.env` `ADMIN_PASSWORD` — never stored in frontend code).

## Key Workflows
1. **News Approval & Publishing:** Review `review` queue → edit EN/TE/HI versions → toggle Breaking / Featured / Ground Report / Investigation → click **Publish**.
2. **Digital Staff ID Card Studio (`/admin/id-cards`):**
   - Select vertical or horizontal **CR80 (85.60 × 53.98 mm)** layout.
   - Upload photograph, logo, and authorised signature.
   - Real **ISO byte-mode QR code** encodes `${origin}/verify/${verify_token}`.
   - Print single Front+Back card or **Batch Print Active** cards as PDF.
   - Status changes (`suspended`, `revoked`) take effect **immediately** on the public `/verify/:token` lookup.
3. **Echo Voice Audio Studio (`/admin/audio-studio`):** View real playback counts by language, detected browser voices, and cloud TTS provider readiness.
4. **Central Inbox (`/admin/inbox`):** Triage contact messages, ad enquiries, job applications, fact-check claims, correction requests, grievances, privacy requests, and citizen reports in one screen.
5. **Footer Builder (`/admin/footer`):** Update mega-footer headings, visibility, and links stored in SQLite.
6. **Backups (`/admin/backups`):** Download consistent **SQLite (`.db` via `VACUUM INTO`)** or **JSON** snapshots anytime.
