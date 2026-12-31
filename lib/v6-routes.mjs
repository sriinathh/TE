// =====================================================================
// Telangana Echo 6.0 — Unified REST API Routes
// Wires Multi-AI (Groq, Mistral, OpenRouter), Translations, Cloudinary,
// Google Drive OAuth & Videos, Audio/Voice, RESTful Articles, and
// /admin/integrations into the existing HTTP server.
// =====================================================================
import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { formatArticleRow, logAudit, safeParse, slugify } from './db.mjs'
import {
  AI_PROVIDER_IDS,
  getProvidersOverview,
  runEchoAi,
  streamEchoAi,
  testProviderConnection
} from './ai.mjs'
import {
  buildCloudinaryVariants,
  cleanupMediaAsset,
  generateSignedUploadParams,
  getCloudinaryStatus,
  getMediaCleanupStatus,
  isCloudinaryConfigured,
  parseDataUrlMedia,
  processMediaCleanupQueue,
  testCloudinaryConnection,
  uploadToCloudinary
} from './cloudinary.mjs'
import {
  disconnectDrive,
  ensureDriveFolders,
  exchangeDriveCode,
  getDriveAuthUrl,
  getDriveStatus,
  initResumableVideoUpload,
  uploadVideoBufferToDrive
} from './gdrive.mjs'

const ECHO_VOICES = [
  { id: 'te-IN-Standard-A', lang: 'te', locale: 'te-IN', label: 'Telugu — Female (Standard)', provider: 'google-tts' },
  { id: 'hi-IN-Standard-A', lang: 'hi', locale: 'hi-IN', label: 'Hindi — Female (Standard)', provider: 'google-tts' },
  { id: 'en-IN-Standard-A', lang: 'en', locale: 'en-IN', label: 'English (India) — Female (Standard)', provider: 'google-tts' },
  { id: 'browser-te', lang: 'te', locale: 'te-IN', label: 'Telugu (Browser SpeechSynthesis)', provider: 'browser' },
  { id: 'browser-hi', lang: 'hi', locale: 'hi-IN', label: 'Hindi (Browser SpeechSynthesis)', provider: 'browser' },
  { id: 'browser-en', lang: 'en', locale: 'en-IN', label: 'English India (Browser SpeechSynthesis)', provider: 'browser' }
]

const oauthStates = new Map() // state -> expiresAt

export async function handleV6Request(ctx) {
  const { req, res, pathname, parsed, db, sendJson, getAuthUser, hasPerm, readBody, broadcastEvent, ip } = ctx
  const method = req.method.toUpperCase()

  // ---- GET /api/ai/providers ----
  if (method === 'GET' && pathname === '/api/ai/providers') {
    const user = getAuthUser(req)
    const providers = getProvidersOverview(user ? db : null)
    return sendJson(res, {
      providers,
      routing: {
        primary: (process.env.AI_PRIMARY_PROVIDER || 'groq').toLowerCase(),
        secondary: (process.env.AI_SECONDARY_PROVIDER || 'mistral').toLowerCase(),
        fallback: (process.env.AI_FALLBACK_PROVIDER || 'openrouter').toLowerCase(),
        autoFallback: String(process.env.AI_AUTO_FALLBACK ?? 'true').toLowerCase() !== 'false'
      }
    }), true
  }

  // ---- GET /api/ai/usage ----
  if (method === 'GET' && pathname === '/api/ai/usage') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401), true
    const byProvider = db.prepare('SELECT provider, model, COUNT(*) as count, COALESCE(SUM(chars_in),0) as chars_in, COALESCE(SUM(chars_out),0) as chars_out FROM ai_usage GROUP BY provider, model ORDER BY count DESC').all()
    const recent = db.prepare('SELECT id, user_name, task, provider, model, chars_in, chars_out, created_at FROM ai_usage ORDER BY created_at DESC LIMIT 40').all()
    const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0)
    const todayCount = db.prepare('SELECT COUNT(*) as c FROM ai_usage WHERE created_at >= ?').get(startOfDay.getTime()).c
    const dailyLimit = Number(process.env.AI_DAILY_LIMIT || 0)
    return sendJson(res, { todayCount, dailyLimit, byProvider, recent }), true
  }

  // ---- GET /api/audio/voices ----
  if (method === 'GET' && pathname === '/api/audio/voices') {
    const cloudConfigured = Boolean(process.env.TTS_API_KEY?.trim())
    return sendJson(res, {
      provider: cloudConfigured ? (process.env.TTS_PROVIDER || 'google') : 'google-tts-fallback',
      cloudConfigured,
      voices: ECHO_VOICES
    }), true
  }

  // ---- GET /api/audio/:id (cached audio metadata or stream redirect) ----
  const audioIdM = method === 'GET' && pathname.match(/^\/api\/audio\/([^/]+)$/)
  if (audioIdM && !['voices', 'generate', 'transcribe'].includes(audioIdM[1])) {
    const row = db.prepare('SELECT * FROM audio_cache WHERE id=? OR article_id=? ORDER BY created_at DESC LIMIT 1').get(audioIdM[1], audioIdM[1])
    if (!row) return sendJson(res, { error: 'Audio narration not generated yet.' }, 404), true
    return sendJson(res, row), true
  }

  // ---- GET /api/drive/callback (Google OAuth redirect) ----
  if (method === 'GET' && pathname === '/api/drive/callback') {
    const code = parsed.searchParams.get('code') || ''
    const state = parsed.searchParams.get('state') || ''
    const errParam = parsed.searchParams.get('error') || ''
    if (errParam) {
      res.writeHead(302, { Location: `/admin/integrations?drive=error&msg=${encodeURIComponent(errParam)}` })
      res.end()
      return true
    }
    const exp = oauthStates.get(state)
    oauthStates.delete(state)
    if (!code || !exp || exp < Date.now()) {
      res.writeHead(302, { Location: `/admin/integrations?drive=error&msg=${encodeURIComponent('Invalid or expired OAuth state')}` })
      res.end()
      return true
    }
    try {
      await exchangeDriveCode(db, code)
      res.writeHead(302, { Location: '/admin/integrations?drive=connected' })
      res.end()
    } catch (err) {
      res.writeHead(302, { Location: `/admin/integrations?drive=error&msg=${encodeURIComponent(err.message)}` })
      res.end()
    }
    return true
  }

  // ---- GET /api/drive/connect ----
  if (method === 'GET' && pathname === '/api/drive/connect') {
    const user = getAuthUser(req)
    if (!user || !hasPerm(user, 'settings')) return sendJson(res, { error: 'Forbidden — Admin login required' }, 403), true
    try {
      const state = randomBytes(16).toString('hex')
      oauthStates.set(state, Date.now() + 10 * 60_000)
      const url = getDriveAuthUrl(state)
      if (parsed.searchParams.get('redirect') === '1') {
        res.writeHead(302, { Location: url })
        res.end()
        return true
      }
      return sendJson(res, { ok: true, authUrl: url }), true
    } catch (err) {
      return sendJson(res, { error: err.message }, err.status || 503), true
    }
  }

  // ---- GET /api/drive/status ----
  if (method === 'GET' && pathname === '/api/drive/status') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401), true
    const status = await getDriveStatus(db)
    return sendJson(res, status), true
  }

  // ---- GET /api/videos ----
  if (method === 'GET' && pathname === '/api/videos') {
    const user = getAuthUser(req)
    const rows = user
      ? db.prepare('SELECT * FROM videos ORDER BY created_at DESC LIMIT 100').all()
      : db.prepare("SELECT id, title, description, thumbnail_url, preview_url, external_url, provider, article_id, duration_sec, created_at FROM videos WHERE access_status='public' AND archived=0 ORDER BY created_at DESC LIMIT 50").all()
    return sendJson(res, { items: rows }), true
  }

  // ---- GET /api/media/images ----
  if (method === 'GET' && pathname === '/api/media/images') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401), true
    const limit = Math.min(200, Math.max(1, Number(parsed.searchParams.get('limit') || 60)))
    const offset = Math.max(0, Number(parsed.searchParams.get('offset') || 0))
    const rows = db.prepare("SELECT * FROM media WHERE resource_type='image' OR mime LIKE 'image/%' ORDER BY created_at DESC LIMIT ? OFFSET ?").all(limit, offset)
    const total = db.prepare("SELECT COUNT(*) as c FROM media WHERE resource_type='image' OR mime LIKE 'image/%'").get().c
    const items = rows.map(r => ({
      ...r,
      variants: r.provider === 'cloudinary' && r.public_id ? buildCloudinaryVariants(r.public_id, { resourceType: 'image' }) : null
    }))
    return sendJson(res, { total, limit, offset, items }), true
  }

  // ---- GET /api/media/cleanup/status ----
  if (method === 'GET' && pathname === '/api/media/cleanup/status') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401), true
    return sendJson(res, getMediaCleanupStatus(db)), true
  }

  // ---- GET /api/articles/:id/translations ----
  const trGetM = method === 'GET' && pathname.match(/^\/api\/articles\/([^/]+)\/translations$/)
  if (trGetM) {
    const id = decodeURIComponent(trGetM[1])
    const user = getAuthUser(req)
    const article = db.prepare('SELECT id, source_revision, updated_at FROM articles WHERE id=? OR slug=?').get(id, id)
    if (!article) return sendJson(res, { error: 'Article not found' }, 404), true
    const rows = user
      ? db.prepare('SELECT * FROM article_translations WHERE article_id=? ORDER BY lang').all(article.id)
      : db.prepare("SELECT lang, headline, subheadline, summary, body, img_caption, seo_title, seo_desc, status, updated_at FROM article_translations WHERE article_id=? AND status='approved' ORDER BY lang").all(article.id)
    return sendJson(res, { articleId: article.id, sourceRevision: article.source_revision || 1, translations: rows }), true
  }

  // ---- GET /api/articles/:id ----
  const artGetM = method === 'GET' && pathname.match(/^\/api\/articles\/([^/]+)$/)
  if (artGetM) {
    const id = decodeURIComponent(artGetM[1])
    const row = db.prepare('SELECT * FROM articles WHERE id=? OR slug=?').get(id, id)
    if (!row) return sendJson(res, { error: 'Article not found' }, 404), true
    const user = getAuthUser(req)
    if (row.status !== 'published' && !user) return sendJson(res, { error: 'Not found' }, 404), true
    return sendJson(res, formatArticleRow(row)), true
  }

  // ---- GET /api/admin/integrations/summary ----
  if (method === 'GET' && pathname === '/api/admin/integrations/summary') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401), true
    const aiProviders = getProvidersOverview(db)
    const cloudStatus = getCloudinaryStatus()
    const cleanup = getMediaCleanupStatus(db)
    const driveStatus = await getDriveStatus(db)
    const dbBytes = fs.existsSync(process.env.DB_PATH || 'telangana_echo.db') ? fs.statSync(process.env.DB_PATH || 'telangana_echo.db').size : 0
    const settingsRow = db.prepare("SELECT value_json FROM settings WHERE key='liveStatus'").get()
    const liveStatus = settingsRow ? safeParse(settingsRow.value_json, 'offline') : 'offline'
    return sendJson(res, {
      ai: aiProviders,
      routing: {
        primary: (process.env.AI_PRIMARY_PROVIDER || 'groq').toLowerCase(),
        secondary: (process.env.AI_SECONDARY_PROVIDER || 'mistral').toLowerCase(),
        fallback: (process.env.AI_FALLBACK_PROVIDER || 'openrouter').toLowerCase(),
        autoFallback: String(process.env.AI_AUTO_FALLBACK ?? 'true').toLowerCase() !== 'false'
      },
      cloudinary: { ...cloudStatus, ...cleanup },
      drive: driveStatus,
      voice: {
        provider: process.env.TTS_API_KEY?.trim() ? (process.env.TTS_PROVIDER || 'google') : 'google-tts-fallback',
        cloudConfigured: Boolean(process.env.TTS_API_KEY?.trim()),
        voicesCount: ECHO_VOICES.length
      },
      database: {
        status: 'connected',
        engine: 'SQLite (WAL)',
        sizeBytes: dbBytes,
        articlesCount: db.prepare('SELECT COUNT(*) as c FROM articles').get().c,
        translationsCount: db.prepare('SELECT COUNT(*) as c FROM article_translations').get().c,
        videosCount: db.prepare('SELECT COUNT(*) as c FROM videos').get().c
      },
      broadcast: {
        status: liveStatus,
        provider: 'YouTube Live / HLS'
      }
    }), true
  }

  // ---- Write / Action Endpoints (POST, PATCH, DELETE) ----
  if (!['POST', 'PATCH', 'DELETE'].includes(method)) return false

  // Auth helper
  const requireAuth = () => {
    const user = getAuthUser(req)
    if (!user) { sendJson(res, { error: 'Unauthorized' }, 401); return null }
    return user
  }

  // Read JSON body once for mutating routes we actually match
  const matched =
    pathname.startsWith('/api/ai/') ||
    pathname.startsWith('/api/media/') ||
    pathname.startsWith('/api/drive/') ||
    pathname.startsWith('/api/videos') ||
    pathname.startsWith('/api/audio/') ||
    pathname === '/api/articles' ||
    /^\/api\/articles\/[^/]+(\/(restore|publish|translations\/(save|approve)))?$/.test(pathname) ||
    pathname === '/api/admin/integrations/test'
  if (!matched) return false

  const body = method === 'DELETE' ? {} : await readBody(req, pathname === '/api/videos/upload' ? 85_000_000 : 16_000_000)

  // ---- AI ENDPOINTS ----
  if (method === 'POST' && ['/api/ai/generate', '/api/ai/translate', '/api/ai/summarise', '/api/ai/rewrite', '/api/ai/headlines'].includes(pathname)) {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'articles:write') && !hasPerm(user, 'poster')) return sendJson(res, { error: 'Forbidden' }, 403), true

    let task = String(body.task || 'writer')
    if (pathname === '/api/ai/translate') task = 'translate'
    else if (pathname === '/api/ai/summarise') task = 'summary'
    else if (pathname === '/api/ai/rewrite') task = 'rewrite'
    else if (pathname === '/api/ai/headlines') task = 'headlines5'

    const text = String(body.text || body.content || body.notes || '').trim()
    const lang = ['te', 'hi', 'en'].includes(body.lang) ? body.lang : 'en'
    const target = ['te', 'hi', 'en'].includes(body.target) ? body.target : 'te'
    const provider = AI_PROVIDER_IDS.includes(String(body.provider || '').toLowerCase()) ? String(body.provider).toLowerCase() : ''

    if (body.stream && pathname === '/api/ai/generate') {
      await streamEchoAi(res, { db, user, task, text, lang, target, style: String(body.style || ''), provider })
      return true
    }

    try {
      const out = await runEchoAi({
        db, user, task, text,
        customPrompt: String(body.prompt || ''),
        lang, target, style: String(body.style || ''), provider,
        skipCache: Boolean(body.skipCache)
      })
      logAudit(user, 'echo_ai', `${task} (${out.provider}:${out.model})`, ip)
      return sendJson(res, out), true
    } catch (err) {
      return sendJson(res, { error: err.message, attempts: err.attempts || [] }, err.status || 502), true
    }
  }

  // ---- AI & Integrations Connection Tests ----
  if (method === 'POST' && (pathname === '/api/ai/test' || pathname === '/api/admin/integrations/test')) {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const target = String(body.provider || body.service || 'groq').toLowerCase()
    if (AI_PROVIDER_IDS.includes(target)) {
      const r = await testProviderConnection(target, db)
      return sendJson(res, r, r.ok ? 200 : 200), true
    }
    if (target === 'cloudinary') {
      return sendJson(res, await testCloudinaryConnection()), true
    }
    if (target === 'drive' || target === 'google_drive') {
      return sendJson(res, await getDriveStatus(db)), true
    }
    if (target === 'database') {
      const c = db.prepare('SELECT COUNT(*) as c FROM articles').get().c
      return sendJson(res, { ok: true, status: 'connected', engine: 'SQLite WAL', articlesCount: c }), true
    }
    if (target === 'voice') {
      return sendJson(res, { ok: true, status: 'connected', provider: process.env.TTS_API_KEY?.trim() ? (process.env.TTS_PROVIDER || 'google') : 'google-tts-fallback', voicesCount: ECHO_VOICES.length }), true
    }
    return sendJson(res, { error: 'Unknown integration service' }, 400), true
  }

  // ---- TRANSLATION SAVE & APPROVE ----
  const trSaveM = method === 'POST' && pathname.match(/^\/api\/articles\/([^/]+)\/translations\/save$/)
  if (trSaveM) {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const articleId = decodeURIComponent(trSaveM[1])
    const art = db.prepare('SELECT * FROM articles WHERE id=?').get(articleId)
    if (!art) return sendJson(res, { error: 'Article not found' }, 404), true
    const lang = ['te', 'en', 'hi'].includes(body.lang) ? body.lang : 'en'
    const now = Date.now()
    const status = hasPerm(user, 'articles:publish') && body.status === 'approved' ? 'approved' : 'draft'
    const manualEdit = body.manualEdit ? 1 : 0
    db.prepare(`
      INSERT INTO article_translations (id, article_id, lang, headline, subheadline, summary, body, img_caption, seo_title, seo_desc, social_caption, breaking_text, provider, model, source_revision, status, manual_edit, approved_by, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(article_id, lang) DO UPDATE SET
        headline=excluded.headline, subheadline=excluded.subheadline, summary=excluded.summary, body=excluded.body,
        img_caption=excluded.img_caption, seo_title=excluded.seo_title, seo_desc=excluded.seo_desc,
        social_caption=excluded.social_caption, breaking_text=excluded.breaking_text,
        provider=excluded.provider, model=excluded.model, source_revision=excluded.source_revision,
        status=excluded.status, manual_edit=excluded.manual_edit, approved_by=excluded.approved_by, updated_at=excluded.updated_at
    `).run(
      randomUUID(), art.id, lang,
      String(body.headline || ''), String(body.subheadline || ''), String(body.summary || ''), String(body.body || ''),
      String(body.img_caption || ''), String(body.seo_title || ''), String(body.seo_desc || ''),
      String(body.social_caption || ''), String(body.breaking_text || ''),
      String(body.provider || 'manual'), String(body.model || ''), art.source_revision || 1,
      status, manualEdit, status === 'approved' ? user.name : '', now
    )
    // Mirror approved translation headline/body back onto articles table for seamless public rendering
    if (lang === 'te') db.prepare('UPDATE articles SET te_title=?, te_sub=?, te_body=?, updated_at=? WHERE id=?').run(String(body.headline || art.te_title), String(body.subheadline || art.te_sub), String(body.body || art.te_body), now, art.id)
    if (lang === 'hi') db.prepare('UPDATE articles SET hi_title=?, hi_sub=?, hi_body=?, updated_at=? WHERE id=?').run(String(body.headline || art.hi_title), String(body.subheadline || art.hi_sub), String(body.body || art.hi_body), now, art.id)
    if (lang === 'en') db.prepare('UPDATE articles SET en_title=?, en_sub=?, en_body=?, updated_at=? WHERE id=?').run(String(body.headline || art.en_title), String(body.subheadline || art.en_sub), String(body.body || art.en_body), now, art.id)
    logAudit(user, 'translation_save', `${art.id} [${lang}] (${status})`, ip)
    return sendJson(res, { ok: true, translation: db.prepare('SELECT * FROM article_translations WHERE article_id=? AND lang=?').get(art.id, lang) }), true
  }

  const trAppM = method === 'POST' && pathname.match(/^\/api\/articles\/([^/]+)\/translations\/approve$/)
  if (trAppM) {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'articles:publish')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const articleId = decodeURIComponent(trAppM[1])
    const lang = ['te', 'en', 'hi'].includes(body.lang) ? body.lang : 'en'
    db.prepare("UPDATE article_translations SET status='approved', approved_by=?, updated_at=? WHERE article_id=? AND lang=?").run(user.name, Date.now(), articleId, lang)
    return sendJson(res, { ok: true }), true
  }

  // ---- CLOUDINARY SIGNED UPLOAD & IMAGE LIFECYCLE ----
  if (method === 'POST' && pathname === '/api/media/images/sign') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'media') && !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    try {
      const signed = generateSignedUploadParams({ subfolder: body.folder || 'articles', resourceType: body.resourceType || 'image' })
      return sendJson(res, signed), true
    } catch (err) {
      return sendJson(res, { error: err.message }, err.status || 503), true
    }
  }

  if (method === 'POST' && pathname === '/api/media/images') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'media') && !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const subfolder = String(body.folder || 'articles')
    // Support registering an already-signed direct Cloudinary upload OR uploading base64 dataUrl
    if (body.publicId && body.url && String(body.url).startsWith('https://res.cloudinary.com/')) {
      const id = randomUUID()
      const storedName = String(body.publicId).split('/').pop()
      db.prepare(`
        INSERT INTO media (id, filename, url, mime, size, alt_text, uploaded_by, provider, public_id, resource_type, asset_id, folder, width, height, format, caption, credit, upload_status, article_id, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'ready',?,?)
      `).run(
        id, storedName, String(body.url), String(body.mime || 'image/jpeg'), Number(body.bytes || 0),
        String(body.alt || storedName), user.name, 'cloudinary', String(body.publicId), 'image',
        String(body.assetId || ''), subfolder, Number(body.width || 0), Number(body.height || 0),
        String(body.format || ''), String(body.caption || ''), String(body.credit || ''), String(body.articleId || ''), Date.now()
      )
      return sendJson(res, {
        id, url: body.url, publicId: body.publicId, provider: 'cloudinary',
        variants: buildCloudinaryVariants(body.publicId, { resourceType: 'image' })
      }), true
    }
    try {
      const parsedMedia = parseDataUrlMedia(body.dataUrl)
      const id = randomUUID()
      const origName = String(body.filename || `image.${parsedMedia.ext}`).slice(0, 120)
      if (isCloudinaryConfigured()) {
        const up = await uploadToCloudinary(parsedMedia.buffer, { mime: parsedMedia.mime, filename: origName, resourceType: 'image', subfolder })
        const storedName = up.publicId.split('/').pop() || origName
        db.prepare(`
          INSERT INTO media (id, filename, url, mime, size, alt_text, uploaded_by, provider, public_id, resource_type, asset_id, folder, width, height, format, caption, credit, upload_status, article_id, created_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'ready',?,?)
        `).run(
          id, storedName, up.url, parsedMedia.mime, up.bytes, String(body.alt || origName), user.name, 'cloudinary',
          up.publicId, 'image', up.assetId, up.folder, up.width, up.height, up.format,
          String(body.caption || ''), String(body.credit || ''), String(body.articleId || ''), Date.now()
        )
        return sendJson(res, { id, ...up, provider: 'cloudinary' }), true
      }
      const fname = `${Date.now()}-${randomBytes(4).toString('hex')}.${parsedMedia.ext}`
      fs.writeFileSync(path.join('uploads', fname), parsedMedia.buffer)
      const url = `/uploads/${fname}`
      db.prepare(`
        INSERT INTO media (id, filename, url, mime, size, alt_text, uploaded_by, provider, public_id, resource_type, folder, caption, credit, upload_status, article_id, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'ready',?,?)
      `).run(id, fname, url, parsedMedia.mime, parsedMedia.buffer.length, String(body.alt || origName), user.name, 'local', '', 'image', subfolder, String(body.caption || ''), String(body.credit || ''), String(body.articleId || ''), Date.now())
      return sendJson(res, { id, url, filename: fname, provider: 'local', resourceType: 'image' }), true
    } catch (err) {
      return sendJson(res, { error: err.message }, err.status || 400), true
    }
  }

  const mediaIdM = pathname.match(/^\/api\/media\/images\/([^/]+)$/)
  if (mediaIdM && method === 'PATCH') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'media') && !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const row = db.prepare('SELECT * FROM media WHERE id=?').get(decodeURIComponent(mediaIdM[1]))
    if (!row) return sendJson(res, { error: 'Media item not found' }, 404), true
    db.prepare('UPDATE media SET alt_text=?, caption=?, credit=?, article_id=? WHERE id=?').run(
      String(body.alt ?? row.alt_text ?? ''),
      String(body.caption ?? row.caption ?? ''),
      String(body.credit ?? row.credit ?? ''),
      String(body.articleId ?? row.article_id ?? ''),
      row.id
    )
    return sendJson(res, { ok: true, item: db.prepare('SELECT * FROM media WHERE id=?').get(row.id) }), true
  }

  if (mediaIdM && method === 'DELETE') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'media') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403), true
    // Strictly look up by internal DB ID — never accept arbitrary client public_id!
    const row = db.prepare('SELECT * FROM media WHERE id=?').get(decodeURIComponent(mediaIdM[1]))
    if (!row) return sendJson(res, { error: 'Media item not found' }, 404), true
    const cleanup = await cleanupMediaAsset(db, { mediaRow: row, reason: 'manual_delete', deletedBy: user.name })
    logAudit(user, 'media_delete', `${row.provider}:${row.public_id || row.filename}`, ip)
    return sendJson(res, { ok: true, cleanup }), true
  }

  if (method === 'POST' && pathname === '/api/media/cleanup/run') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const result = await processMediaCleanupQueue(db, { deletedBy: user.name })
    return sendJson(res, { ok: true, ...result }), true
  }

  if (method === 'POST' && pathname === '/api/media/test') {
    const user = requireAuth(); if (!user) return true
    return sendJson(res, await testCloudinaryConnection()), true
  }

  // ---- GOOGLE DRIVE & VIDEOS ----
  if (method === 'POST' && pathname === '/api/drive/disconnect') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403), true
    return sendJson(res, disconnectDrive(db)), true
  }

  if (method === 'POST' && pathname === '/api/drive/folders/setup') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403), true
    try {
      const result = await ensureDriveFolders(db)
      return sendJson(res, { ok: true, ...result }), true
    } catch (err) {
      return sendJson(res, { error: err.message }, err.status || 502), true
    }
  }

  if (method === 'POST' && pathname === '/api/videos/upload') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'media') && !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    if (body.mode === 'resumable_init') {
      try {
        const session = await initResumableVideoUpload(db, {
          fileName: String(body.fileName || 'video.mp4'),
          mimeType: String(body.mimeType || 'video/mp4'),
          fileSize: Number(body.fileSize || 0),
          folderName: String(body.folderName || 'News Videos')
        })
        return sendJson(res, { ok: true, ...session }), true
      } catch (err) {
        return sendJson(res, { error: err.message }, err.status || 503), true
      }
    }
    if (body.externalUrl) {
      const id = randomUUID()
      const now = Date.now()
      db.prepare(`
        INSERT INTO videos (id, folder_name, title, description, external_url, preview_url, provider, uploader_id, uploader_name, article_id, access_status, processing_status, archived, created_at, updated_at)
        VALUES (?,?,?,?,?,?,'external',?,?,?,'private','ready',0,?,?)
      `).run(id, String(body.folderName || 'News Videos'), String(body.title || 'News Video'), String(body.description || ''), String(body.externalUrl), String(body.externalUrl), user.id, user.name, String(body.articleId || ''), now, now)
      return sendJson(res, { ok: true, video: db.prepare('SELECT * FROM videos WHERE id=?').get(id) }), true
    }
    try {
      const parsedMedia = parseDataUrlMedia(body.dataUrl)
      if (parsedMedia.resourceType !== 'video') return sendJson(res, { error: 'Expected a video file (MP4, WEBM, MOV).' }, 400), true
      const video = await uploadVideoBufferToDrive(db, parsedMedia.buffer, {
        title: String(body.title || body.filename || 'News Video'),
        description: String(body.description || ''),
        fileName: String(body.filename || `video.${parsedMedia.ext}`),
        mimeType: parsedMedia.mime,
        folderName: String(body.folderName || 'News Videos'),
        articleId: String(body.articleId || ''),
        user
      })
      logAudit(user, 'video_upload_drive', `${video.drive_file_id}:${video.title}`, ip)
      return sendJson(res, { ok: true, video }), true
    } catch (err) {
      return sendJson(res, { error: err.message }, err.status || 503), true
    }
  }

  const vidIdM = pathname.match(/^\/api\/videos\/([^/]+)$/)
  if (vidIdM && method === 'PATCH') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'media') && !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const row = db.prepare('SELECT * FROM videos WHERE id=?').get(decodeURIComponent(vidIdM[1]))
    if (!row) return sendJson(res, { error: 'Video not found' }, 404), true
    db.prepare('UPDATE videos SET title=?, description=?, thumbnail_url=?, article_id=?, access_status=?, archived=?, updated_at=? WHERE id=?').run(
      String(body.title ?? row.title),
      String(body.description ?? row.description),
      String(body.thumbnailUrl ?? row.thumbnail_url),
      String(body.articleId ?? row.article_id),
      ['private', 'public', 'unlisted'].includes(body.accessStatus) ? body.accessStatus : row.access_status,
      body.archived !== undefined ? (body.archived ? 1 : 0) : row.archived,
      Date.now(), row.id
    )
    return sendJson(res, { ok: true, video: db.prepare('SELECT * FROM videos WHERE id=?').get(row.id) }), true
  }

  if (vidIdM && method === 'DELETE') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'media') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const row = db.prepare('SELECT * FROM videos WHERE id=?').get(decodeURIComponent(vidIdM[1]))
    if (!row) return sendJson(res, { error: 'Video not found' }, 404), true
    // Safety policy: remove CMS reference while preserving archived original in Drive unless explicitly configured
    db.prepare('DELETE FROM videos WHERE id=?').run(row.id)
    logAudit(user, 'video_record_delete', `${row.id}:${row.title} (Drive archive preserved)`, ip)
    return sendJson(res, { ok: true, driveArchivePreserved: true }), true
  }

  // ---- AUDIO GENERATE & TRANSCRIBE ----
  if (method === 'POST' && pathname === '/api/audio/generate') {
    const user = requireAuth(); if (!user) return true
    const text = String(body.text || '').trim().slice(0, 2400)
    const lang = ['te', 'hi', 'en'].includes(body.lang) ? body.lang : 'en'
    const voice = String(body.voice || `${lang}-IN-Standard-A`)
    const articleId = String(body.articleId || '')
    const revision = Number(body.revision || 1)
    if (!text) return sendJson(res, { error: 'Text is required for audio generation.' }, 400), true
    const textHash = createHash('sha1').update(`${lang}:${voice}:${text}`).digest('hex')
    const existing = db.prepare('SELECT * FROM audio_cache WHERE text_hash=? AND lang=? AND voice=?').get(textHash, lang, voice)
    if (existing) {
      return sendJson(res, {
        ok: true, cached: true, audioId: existing.id,
        streamUrl: `/api/tts?lang=${lang}&text=${encodeURIComponent(text.slice(0, 220))}`,
        provider: existing.provider
      }), true
    }
    const id = randomUUID()
    const provider = process.env.TTS_API_KEY?.trim() ? (process.env.TTS_PROVIDER || 'google') : 'google-tts-fallback'
    db.prepare('INSERT INTO audio_cache (id, article_id, lang, voice, revision, provider, text_hash, status, created_at) VALUES (?,?,?,?,?,?,?,\'ready\',?)')
      .run(id, articleId, lang, voice, revision, provider, textHash, Date.now())
    if (articleId) {
      db.prepare("UPDATE articles SET audio_status='ready', audio_revision=? WHERE id=?").run(revision, articleId)
    }
    return sendJson(res, {
      ok: true, cached: false, audioId: id,
      streamUrl: `/api/tts?lang=${lang}&text=${encodeURIComponent(text.slice(0, 220))}`,
      provider
    }), true
  }

  if (method === 'POST' && pathname === '/api/audio/transcribe') {
    const user = requireAuth(); if (!user) return true
    // If client sends a raw transcript string from Web Speech API, optionally clean it with Echo AI
    if (body.transcript) {
      try {
        const cleaned = await runEchoAi({
          db, user, task: body.convertToNews ? 'notes_to_news' : 'grammar',
          text: String(body.transcript), lang: body.lang || 'te'
        })
        return sendJson(res, { ok: true, transcript: body.transcript, processed: cleaned.result, provider: cleaned.providerLabel }), true
      } catch (err) {
        return sendJson(res, { ok: true, transcript: body.transcript, warning: err.message }), true
      }
    }
    return sendJson(res, {
      error: 'Direct audio file transcription requires browser Web Speech API dictation or a configured speech-to-text endpoint. Send { transcript, lang } to clean/convert dictated news with Echo AI.'
    }, 501), true
  }

  // ---- RESTFUL ARTICLES ALIASES ----
  if (method === 'POST' && pathname === '/api/articles') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const id = randomUUID()
    const now = Date.now()
    const enTitle = String(body.headline || body.enTitle || '')
    const slug = slugify(body.slug || enTitle || body.teTitle || body.hiTitle, `story-${id.slice(0, 6)}`)
    const status = (body.status === 'published' && hasPerm(user, 'articles:publish')) ? 'published' : (body.status === 'review' ? 'review' : 'draft')
    db.prepare(`
      INSERT INTO articles (id, slug, cat_slug, district, en_title, en_sub, en_body, te_title, te_body, hi_title, hi_body, status, author_id, author_name, source_revision, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)
    `).run(id, slug, String(body.catSlug || 'telangana'), String(body.district || 'Hyderabad'), enTitle, String(body.subheadline || ''), String(body.body || ''), String(body.teTitle || ''), String(body.teBody || ''), String(body.hiTitle || ''), String(body.hiBody || ''), status, user.id, user.name, now, now)
    broadcastEvent?.('newsroom_update', { type: 'article', id, status, title: enTitle || body.teTitle || body.hiTitle, by: user.name })
    return sendJson(res, formatArticleRow(db.prepare('SELECT * FROM articles WHERE id=?').get(id)), 201), true
  }

  const artPubM = method === 'POST' && pathname.match(/^\/api\/articles\/([^/]+)\/publish$/)
  if (artPubM) {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'articles:publish')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const id = decodeURIComponent(artPubM[1])
    db.prepare("UPDATE articles SET status='published', editor_note='', reviewed_by=?, updated_at=? WHERE id=?").run(user.name, Date.now(), id)
    const row = db.prepare('SELECT * FROM articles WHERE id=?').get(id)
    if (!row) return sendJson(res, { error: 'Article not found' }, 404), true
    broadcastEvent?.('newsroom_update', { type: 'publish', id, status: 'published', by: user.name })
    return sendJson(res, formatArticleRow(row)), true
  }

  const artRestM = method === 'POST' && pathname.match(/^\/api\/articles\/([^/]+)\/restore$/)
  if (artRestM) {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const id = decodeURIComponent(artRestM[1])
    db.prepare("UPDATE articles SET status='draft', updated_at=? WHERE id=?").run(Date.now(), id)
    const row = db.prepare('SELECT * FROM articles WHERE id=?').get(id)
    if (!row) return sendJson(res, { error: 'Article not found' }, 404), true
    broadcastEvent?.('newsroom_update', { type: 'restore', id, status: 'draft', by: user.name })
    return sendJson(res, formatArticleRow(row)), true
  }

  const artIdM = pathname.match(/^\/api\/articles\/([^/]+)$/)
  if (artIdM && method === 'PATCH') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const id = decodeURIComponent(artIdM[1])
    const existing = db.prepare('SELECT * FROM articles WHERE id=?').get(id)
    if (!existing) return sendJson(res, { error: 'Article not found' }, 404), true
    const now = Date.now()
    const nextRev = Number(existing.source_revision || 1) + 1
    db.prepare(`
      UPDATE articles SET
        en_title=?, en_sub=?, en_body=?, te_title=?, te_body=?, hi_title=?, hi_body=?,
        cat_slug=?, district=?, tags=?, source_revision=?, audio_status=CASE WHEN audio_status='ready' THEN 'outdated' ELSE audio_status END, updated_at=?
      WHERE id=?
    `).run(
      String(body.headline ?? body.enTitle ?? existing.en_title),
      String(body.subheadline ?? body.enSub ?? existing.en_sub),
      String(body.body ?? body.enBody ?? existing.en_body),
      String(body.teTitle ?? existing.te_title),
      String(body.teBody ?? existing.te_body),
      String(body.hiTitle ?? existing.hi_title),
      String(body.hiBody ?? existing.hi_body),
      String(body.catSlug ?? existing.cat_slug),
      String(body.district ?? existing.district),
      String(body.tags ?? existing.tags ?? ''),
      nextRev, now, id
    )
    // Mark existing translations as outdated without silently overwriting manual edits!
    db.prepare("UPDATE article_translations SET status='outdated' WHERE article_id=? AND status='approved'").run(id)
    return sendJson(res, formatArticleRow(db.prepare('SELECT * FROM articles WHERE id=?').get(id))), true
  }

  if (artIdM && method === 'DELETE') {
    const user = requireAuth(); if (!user) return true
    if (!hasPerm(user, 'articles:delete') && !hasPerm(user, 'articles:publish')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const id = decodeURIComponent(artIdM[1])
    const permanent = parsed.searchParams.get('permanent') === 'true' || parsed.searchParams.get('permanent') === '1'
    const row = db.prepare('SELECT * FROM articles WHERE id=?').get(id)
    if (!row) return sendJson(res, { error: 'Article not found' }, 404), true
    if (!permanent) {
      db.prepare("UPDATE articles SET status='trashed', updated_at=? WHERE id=?").run(Date.now(), id)
      return sendJson(res, { ok: true, mode: 'trashed', id }), true
    }
    db.prepare('DELETE FROM articles WHERE id=?').run(id)
    const cleanups = []
    if (row.img || row.img_public_id) cleanups.push(await cleanupMediaAsset(db, { url: row.img, publicId: row.img_public_id, resourceType: 'image', excludeArticleId: id, reason: 'article_permanent_delete', deletedBy: user.name }))
    if (row.video_url || row.video_public_id) cleanups.push(await cleanupMediaAsset(db, { url: row.video_url, publicId: row.video_public_id, resourceType: 'video', excludeArticleId: id, reason: 'article_permanent_delete', deletedBy: user.name }))
    for (const gUrl of safeParse(row.gallery_json, [])) {
      if (gUrl && typeof gUrl === 'string') cleanups.push(await cleanupMediaAsset(db, { url: gUrl, resourceType: 'image', excludeArticleId: id, reason: 'article_permanent_delete', deletedBy: user.name }))
    }
    return sendJson(res, { ok: true, mode: 'purged', id, mediaDeleted: cleanups.filter(c => c?.deleted).length }), true
  }

  return false
}
