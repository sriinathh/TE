# Telangana Echo Media — Database Schema (`telangana_echo.db`)

Engine: Built-in **Node.js 24 `node:sqlite`** (`DatabaseSync`), WAL journal mode, zero external DB servers required. Current live DB size: **~468 KB**.

## Core Newsroom Tables (`lib/db.mjs`)
- `articles` — Trilingual content (`en_*`, `te_*`, `hi_*`), `slug`, `cat_slug`, `district`, `author_id`, `author_name`, `status` (`draft|review|scheduled|published`), `featured`, `breaking`, `is_ground_report`, `is_investigation`, `views`, `reactions_json`, `allow_comments`, timestamps.
- `categories` — 39 seeded EN/TE/HI news categories with `sort_order`, `show_in_nav`, `active`.
- `districts` — 33 seeded Telangana districts in EN/TE/HI.
- `users` — Salted `scrypt` password hashes, 11 RBAC roles (`super_admin`, `managing_director`, `chief_editor`, `district_editor`, `sub_editor`, `reporter`, `photojournalist`, `video_editor`, `social_manager`, `ad_manager`, `moderator`).
- `sessions` — Expiring session tokens (`expires_at`).
- `epapers` — Newspaper editions (`title`, `title_te`, `date`, `district`, `template`, `columns`, `accent`, `article_ids_json`, `published`).
- `broadcast_programs`, `broadcast_updates`, `live_chat` — TE LIVE schedule, live ticker updates, moderated chat.
- `citizens`, `comments`, `error_reports`, `polls`, `promises`, `fact_checks`, `ads`, `subscribers`.
- `media`, `media_edits` — Original uploaded assets and non-destructive edited derivatives.
- `assignments` — Reporter field tasks (`title`, `district`, `mandal`, `priority`, `deadline`, `status`).
- `ai_usage` — Echo AI audit & usage tracking (`provider`, `model`, `task`, `chars_in`, `chars_out`).
- `editorial_notifications`, `audit_logs`, `daily_stats`, `settings`.

## Dynamic Organization & Policy Tables (`lib/dynamic.mjs`)
- `departments` (9 seeded), `pages` (`about`), `page_revisions`
- `contact_messages`, `ad_packages` (7 seeded), `ad_enquiries`
- `job_vacancies` (4 seeded), `job_applications`
- `policies` (6 seeded), `policy_versions`
- `fact_check_submissions`, `correction_requests`, `grievances`, `privacy_requests`
- `footer_sections` (4 seeded editable mega-footer groups)

## V3.0 Tables (`lib/v3.mjs`)
- `id_cards` — `verify_token` (opaque `TEV-...` unique index), `employee_id` (`TE-ADMIN-0001` seeded), `full_name`, `designation`, `department`, `district`, `photo_url`, `blood_group`, `issue_date`, `expiry_date`, `signature_label`, `card_layout`, `status` (`draft|issued|active|expired|suspended|revoked|lost|reissued`).
- `audio_plays` — Echo Voice playback analytics (`article_id`, `lang`, `mode`, `created_at`).

All schema migrations are **additive and idempotent** (`CREATE TABLE IF NOT EXISTS` / safe column checks). Existing articles, users, and passwords are never overwritten.
