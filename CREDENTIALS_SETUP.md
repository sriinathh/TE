# My Credentials Studio (`/admin/credentials`) — Setup, Migration & Rollback Guide

## Overview
- **Route**: `/admin/credentials` (Echo Studio sidebar → **My Credentials**)
- **Theme**: Navy `#071C34`, Crimson `#D6092F`, Crisp White, thin dividers, existing `TE` logo and Hyderabad skyline (`/assets/hyderabad-skyline.svg`).
- **Languages**: English, తెలుగు, हिन्दी.
- **Storage**: Private originals & assets are stored in `private_credentials/` (outside `public/` and `uploads/`, ignored by `.gitignore`), served strictly behind authenticated admin endpoints with `Cache-Control: private, no-store`.

## Database Migrations (Additive & Non-Destructive)
`initCredentialsSchema(db)` in `lib/credentials.mjs` runs automatically on server startup and creates:
1. `credential_profile` — Private editable profile (prefilled once for `user-admin` without overwriting existing records; mobile & email default to hidden).
2. `credentials_docs` — Two collections: `achievement` and `jmc` (Journalism & Mass Communication / marks memos), tracking original private file, flattened solid-redacted copy, redaction regions, and explicit `public_approved` flag.
3. `credential_staff_ids` — Versioned Staff ID records (`navy-skyline`, `minimal-white`, `horizontal`, `compact-badge`), opaque random `verify_token`, dates, signature mode, QR mode (`verify` or `contact` vCard), and immediate revocation status.
4. `credentials_audit` — Immutable change history log.

### Rollback Instructions
Because migrations are purely additive, existing tables (`users`, `articles`, `id_cards`, etc.) are untouched. To roll back safely:
```sql
DROP TABLE IF EXISTS credentials_audit;
DROP TABLE IF EXISTS credential_staff_ids;
DROP TABLE IF EXISTS credentials_docs;
DROP TABLE IF EXISTS credential_profile;
```
And optionally remove `private_credentials/` from disk after taking a backup.

## Verified Tests (Automated)
- Signed-out `GET /api/credentials/state` → `401`
- Signed-out `POST /api/credentials/profile` → `401`
- Signed-out `GET /api/credentials/docs/:id/original` → `401`
- Default profile contacts private (`privacy_show_mobile=0`, `privacy_show_email=0`)
- Unapproved redacted copy at `/api/public/credentials/:id/redacted` → `404`
- Approved redacted copy → `200`, immediately returns `404` after unpublish
- Issuing card with `expiryDate < issueDate` → `400`
- Issuing valid card → `200`, `/api/verify/:token` returns `valid: true, status: "active"` with **no** mobile, email, signature, portrait, or certificates
- Immediate revocation → `/api/verify/:token` returns `valid: false, status: "revoked"`

## Untested / Manual Verification Items
- Visual browser screenshots at 320, 390, 768, and 1440 px and physical QR camera scanning from printed `54 × 85.6 mm` cards should be verified on your local device after running `npm run dev` (the headless browser is not enabled inside this sandbox).
- Redacting multi-page **PDF** documents directly in-browser requires rendering PDF pages to canvas first; currently JPG/PNG/WebP certificates support interactive drag-box solid redaction out of the box.
