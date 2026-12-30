# Telangana Echo Media 5.0 — Error Fix Report

| Issue Reported | Root Cause | Fix Applied | Verified |
| :--- | :--- | :--- | :---: |
| `Banner not shown: beforeinstallpromptevent.preventDefault() called` | `e.preventDefault()` was called in `beforeinstallprompt` listener; old JS cached for 5 min | Removed `e.preventDefault()` in `public/app.js`; set `no-store` on `/sw.js`, `no-cache` on JS/CSS, `?v=27` query strings, `updateViaCache: 'none'` | PASS |
| `:3000/api/events net::ERR_CONNECTION_RESET` | Node.js `requestTimeout` / idle TCP drops + no SSE keepalive + browser refresh RST | Set `server.requestTimeout = 0`, `keepAliveTimeout = 65s`, 15s `: keepalive` heartbeat, clean `pagehide`/`beforeunload` close, quiet 30s polling fallback after 2 resets | PASS |
| `[Violation] 'click' handler took 2810ms` (Echo Voice) | Synchronous `synth.cancel()` + `synth.speak()` deadlock in Chrome Windows Telugu TTS | Wrapped `synth.speak()` inside `setTimeout(..., 65)` async timer; replaced blocking `alert()` with inline status | PASS |
| `[Violation] 'click' handler took 10631ms` (`app.js:2036`) | Synchronous `window.print()` blocked click handler while Print dialog remained open | Wrapped `window.print()` in `setTimeout(() => window.print(), 20)` on public e-Paper, article print, and Admin e-Paper Studio | PASS |
| `[Violation] Forced reflow` (33–152ms) | Synchronous `scrollIntoView()`, `window.scrollTo()`, and canvas QR draw during click/render | Moved `scrollIntoView()`, `window.scrollTo(0, 0)`, `#np-qr-canvas`, `#adm-ep-qr`, `[data-nav]`, and `[data-lang]` into `requestAnimationFrame()` | PASS |
| `Blocked aria-hidden on #drawer because descendant retained focus` | `#drawer` toggled `aria-hidden="true"` while child button/link held focus | Replaced `aria-hidden` with **`inert`** in `index.html` & `app.js`, safely blurred active child and restored focus to `#btn-open-drawer` before closing | PASS |
| Unverified Hindi voice narration on EN/TE articles | All 10 migrated DB articles have `en` + `te` (`hi` length = `0`); player previously read wrong script silently | Added `POST /api/public/translate` + `translations_cache` + `matchesScript()` check so voice never pretends English is Hindi/Telugu | PASS |
| `/api/track` empty-phone privacy bug | Empty string `''` matched non-digit query `''` on grievances | Required `digits.length >= 6` match or exact email match (returns `403` otherwise) | PASS |
| `/rss/:cat.xml` returned HTML | Route handler placed after SPA catch-all | Moved `/rss/*` handler before SPA fallback in `server.mjs` | PASS |
| `test_e2e_v5.mjs` `T1f` unpublish check | Sent `op: 'draft'` instead of API contract `op: 'unpublish'` | Corrected test call to `op: 'unpublish'` and verified removal from public list | PASS |
