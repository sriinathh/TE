// =====================================================================
// Telangana Echo 6.0 — Zero-Dependency Cloudinary Media Service
// Supports:
//  - Signed direct & server-side image/video uploads
//  - App-specific folders (articles, reporters, employees, banners, etc.)
//  - Responsive image variants & transformation URLs (f_auto,q_auto)
//  - Shared-reference safe deletion + persistent cleanup retry queue
//  - Deletion history & storage summary
//  - Gracefully falls back to local uploads/ when env vars unset
// =====================================================================
import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'

export const CLOUDINARY_SUBFOLDERS = [
  'articles',
  'reporters',
  'employees',
  'banners',
  'advertisements',
  'epapers',
  'thumbnails',
  'social-posters'
]

export function initCloudinarySchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS media_cleanup_queue (
      id TEXT PRIMARY KEY,
      media_id TEXT DEFAULT '',
      url TEXT DEFAULT '',
      public_id TEXT DEFAULT '',
      resource_type TEXT DEFAULT 'image',
      provider TEXT DEFAULT 'cloudinary',
      reason TEXT DEFAULT 'article_deleted',
      attempts INTEGER DEFAULT 0,
      status TEXT DEFAULT 'pending',
      last_error TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_deletion_history (
      id TEXT PRIMARY KEY,
      media_id TEXT DEFAULT '',
      url TEXT DEFAULT '',
      public_id TEXT DEFAULT '',
      provider TEXT DEFAULT 'local',
      reason TEXT DEFAULT '',
      result TEXT DEFAULT 'deleted',
      deleted_by TEXT DEFAULT 'System',
      created_at INTEGER NOT NULL
    );
  `)
}

export function isCloudinaryConfigured(env = process.env) {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME?.trim() &&
    env.CLOUDINARY_API_KEY?.trim() &&
    env.CLOUDINARY_API_SECRET?.trim()
  )
}

export function getRootFolder(env = process.env) {
  return (env.CLOUDINARY_FOLDER || 'telangana-echo').trim().replace(/^\/+|\/+$/g, '') || 'telangana-echo'
}

export function resolveFolder(subfolder = 'articles', env = process.env) {
  const root = getRootFolder(env)
  const clean = String(subfolder || 'articles').trim().toLowerCase().replace(/[^a-z0-9-_]/g, '')
  const valid = CLOUDINARY_SUBFOLDERS.includes(clean) ? clean : 'articles'
  return `${root}/${valid}`
}

export function getCloudinaryStatus(env = process.env) {
  const configured = isCloudinaryConfigured(env)
  return {
    configured,
    cloudName: configured ? env.CLOUDINARY_CLOUD_NAME.trim() : '',
    folder: getRootFolder(env),
    subfolders: CLOUDINARY_SUBFOLDERS.map(s => `${getRootFolder(env)}/${s}`),
    detail: configured
      ? `Cloud: ${env.CLOUDINARY_CLOUD_NAME.trim()} • Folder: ${getRootFolder(env)}`
      : 'Optional — set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in .env (using local uploads/ fallback)'
  }
}

export function parseDataUrlMedia(dataUrl) {
  const raw = String(dataUrl || '')
  const imgMatch = raw.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/)
  if (imgMatch) {
    const buffer = Buffer.from(imgMatch[2], 'base64')
    if (buffer.length > 10_000_000) throw Object.assign(new Error('Image must be 10 MB or smaller.'), { status: 400 })
    const ext = imgMatch[1] === 'jpeg' ? 'jpg' : imgMatch[1]
    return { buffer, mime: `image/${imgMatch[1]}`, ext, resourceType: 'image' }
  }
  const vidMatch = raw.match(/^data:video\/(mp4|webm|quicktime|mov|ogg);base64,([A-Za-z0-9+/=]+)$/)
  if (vidMatch) {
    const buffer = Buffer.from(vidMatch[2], 'base64')
    if (buffer.length > 60_000_000) throw Object.assign(new Error('Video must be 60 MB or smaller.'), { status: 400 })
    const ext = vidMatch[1] === 'quicktime' ? 'mov' : vidMatch[1]
    return { buffer, mime: `video/${vidMatch[1] === 'mov' ? 'mp4' : vidMatch[1]}`, ext, resourceType: 'video' }
  }
  throw Object.assign(new Error('Unsupported format. Use PNG, JPEG, WEBP, GIF images or MP4, WEBM, MOV videos.'), { status: 400 })
}

export function signCloudinaryParams(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join('&')
  return createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex')
}

export function generateSignedUploadParams({ subfolder = 'articles', resourceType = 'image', env = process.env } = {}) {
  if (!isCloudinaryConfigured(env)) {
    throw Object.assign(new Error('Cloudinary is not configured in .env.'), { status: 503 })
  }
  const cloudName = env.CLOUDINARY_CLOUD_NAME.trim()
  const apiKey = env.CLOUDINARY_API_KEY.trim()
  const apiSecret = env.CLOUDINARY_API_SECRET.trim()
  const folder = resolveFolder(subfolder, env)
  const timestamp = Math.floor(Date.now() / 1000)
  const signature = signCloudinaryParams({ folder, timestamp }, apiSecret)
  const rType = resourceType === 'video' ? 'video' : 'image'
  return {
    cloudName,
    apiKey,
    timestamp,
    folder,
    signature,
    resourceType: rType,
    uploadUrl: `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${rType}/upload`
  }
}

export function buildCloudinaryVariants(publicId, { resourceType = 'image', env = process.env } = {}) {
  if (!publicId || !isCloudinaryConfigured(env)) return null
  const cloudName = env.CLOUDINARY_CLOUD_NAME.trim()
  const base = `https://res.cloudinary.com/${encodeURIComponent(cloudName)}/${resourceType}/upload`
  const encPid = publicId.split('/').map(encodeURIComponent).join('/')
  return {
    original: `${base}/${encPid}`,
    auto: `${base}/f_auto,q_auto/${encPid}`,
    thumbnail: `${base}/c_fill,w_320,h_200,f_auto,q_auto/${encPid}`,
    featured: `${base}/c_fill,w_1200,h_675,f_auto,q_auto/${encPid}`,
    breaking: `${base}/c_fill,w_640,h_360,f_auto,q_auto/${encPid}`,
    mobile: `${base}/c_limit,w_720,f_auto,q_auto/${encPid}`,
    desktop: `${base}/c_limit,w_1440,f_auto,q_auto/${encPid}`,
    social: `${base}/c_fill,w_1200,h_630,f_auto,q_auto/${encPid}`,
    epaper: `${base}/c_limit,w_1000,q_auto:best,f_auto/${encPid}`
  }
}

export async function uploadToCloudinary(buffer, { mime, filename, resourceType = 'image', subfolder = 'articles', env = process.env } = {}) {
  if (!isCloudinaryConfigured(env)) {
    throw new Error('Cloudinary is not configured.')
  }
  const cloudName = env.CLOUDINARY_CLOUD_NAME.trim()
  const apiKey = env.CLOUDINARY_API_KEY.trim()
  const apiSecret = env.CLOUDINARY_API_SECRET.trim()
  const folder = resolveFolder(subfolder, env)
  const timestamp = Math.floor(Date.now() / 1000)

  const signature = signCloudinaryParams({ folder, timestamp }, apiSecret)

  const form = new FormData()
  form.append('file', new Blob([buffer], { type: mime || (resourceType === 'video' ? 'video/mp4' : 'image/jpeg') }), filename || `upload.${resourceType === 'video' ? 'mp4' : 'jpg'}`)
  form.append('api_key', apiKey)
  form.append('timestamp', String(timestamp))
  form.append('folder', folder)
  form.append('signature', signature)

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`
  const r = await fetch(endpoint, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(resourceType === 'video' ? 120_000 : 30_000)
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.secure_url) {
    throw new Error(j.error?.message || `Cloudinary upload failed (${r.status})`)
  }
  return {
    url: j.secure_url,
    assetId: j.asset_id || '',
    publicId: j.public_id || '',
    folder,
    resourceType: j.resource_type || resourceType,
    bytes: Number(j.bytes || buffer.length),
    format: j.format || '',
    width: Number(j.width || 0),
    height: Number(j.height || 0),
    variants: buildCloudinaryVariants(j.public_id, { resourceType: j.resource_type || resourceType, env })
  }
}

export async function deleteFromCloudinary(publicId, resourceType = 'image', env = process.env) {
  const pid = String(publicId || '').trim()
  if (!pid || !isCloudinaryConfigured(env)) return { ok: false, skipped: true }

  const cloudName = env.CLOUDINARY_CLOUD_NAME.trim()
  const apiKey = env.CLOUDINARY_API_KEY.trim()
  const apiSecret = env.CLOUDINARY_API_SECRET.trim()
  const timestamp = Math.floor(Date.now() / 1000)

  const signature = signCloudinaryParams({ invalidate: 'true', public_id: pid, timestamp }, apiSecret)
  const form = new FormData()
  form.append('public_id', pid)
  form.append('invalidate', 'true')
  form.append('api_key', apiKey)
  form.append('timestamp', String(timestamp))
  form.append('signature', signature)

  const rType = resourceType === 'video' ? 'video' : 'image'
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${rType}/destroy`
  try {
    const r = await fetch(endpoint, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(15_000)
    })
    const j = await r.json().catch(() => ({}))
    return { ok: r.ok && (j.result === 'ok' || j.result === 'not found'), result: j.result || `http_${r.status}` }
  } catch (err) {
    return { ok: false, error: err.message }
  }
}

export async function testCloudinaryConnection(env = process.env) {
  if (!isCloudinaryConfigured(env)) {
    return { ok: false, status: 'not_configured', error: 'CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET are not set in .env' }
  }
  const cloudName = env.CLOUDINARY_CLOUD_NAME.trim()
  const apiKey = env.CLOUDINARY_API_KEY.trim()
  const apiSecret = env.CLOUDINARY_API_SECRET.trim()
  const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64')
  const startedAt = Date.now()
  try {
    const r = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/usage`, {
      headers: { Authorization: `Basic ${auth}` },
      signal: AbortSignal.timeout(12_000)
    })
    const j = await r.json().catch(() => ({}))
    if (!r.ok) {
      return { ok: false, status: 'failed', latencyMs: Date.now() - startedAt, error: j.error?.message || `HTTP ${r.status}` }
    }
    return {
      ok: true,
      status: 'connected',
      cloudName,
      folder: getRootFolder(env),
      latencyMs: Date.now() - startedAt,
      plan: j.plan || 'Free',
      storageUsedBytes: Number(j.storage?.usage || 0),
      creditsUsed: Number(j.credits?.usage || 0),
      creditsLimit: Number(j.credits?.limit || 0),
      objectsCount: Number(j.objects?.usage || 0)
    }
  } catch (err) {
    return { ok: false, status: 'failed', latencyMs: Date.now() - startedAt, error: err.message }
  }
}

// Check if a URL or public_id is referenced anywhere across active CMS content
export function isAssetStillReferenced(db, { url = '', publicId = '', excludeArticleId = '' } = {}) {
  const targetUrl = String(url || '').trim()
  const targetPid = String(publicId || '').trim()

  if (targetUrl) {
    const art = excludeArticleId
      ? db.prepare('SELECT id FROM articles WHERE (img=? OR video_url=? OR gallery_json LIKE ?) AND id!=? LIMIT 1').get(targetUrl, targetUrl, `%${targetUrl}%`, excludeArticleId)
      : db.prepare('SELECT id FROM articles WHERE (img=? OR video_url=? OR gallery_json LIKE ?) LIMIT 1').get(targetUrl, targetUrl, `%${targetUrl}%`)
    if (art) return { referenced: true, by: `article:${art.id}` }

    try {
      const ep = db.prepare('SELECT id FROM epapers WHERE pages_json LIKE ? OR ads_json LIKE ? LIMIT 1').get(`%${targetUrl}%`, `%${targetUrl}%`)
      if (ep) return { referenced: true, by: `epaper:${ep.id}` }
    } catch {}
    try {
      const ad = db.prepare('SELECT id FROM ads WHERE image LIKE ? LIMIT 1').get(`%${targetUrl}%`)
      if (ad) return { referenced: true, by: `ad:${ad.id}` }
    } catch {}
    try {
      const card = db.prepare('SELECT id FROM id_cards WHERE photo_url=? LIMIT 1').get(targetUrl)
      if (card) return { referenced: true, by: `id_card:${card.id}` }
    } catch {}
  }

  if (targetPid) {
    const art = excludeArticleId
      ? db.prepare('SELECT id FROM articles WHERE (img_public_id=? OR video_public_id=?) AND id!=? LIMIT 1').get(targetPid, targetPid, excludeArticleId)
      : db.prepare('SELECT id FROM articles WHERE (img_public_id=? OR video_public_id=?) LIMIT 1').get(targetPid, targetPid)
    if (art) return { referenced: true, by: `article:${art.id}` }
  }

  return { referenced: false }
}

function logDeletionHistory(db, { mediaId = '', url = '', publicId = '', provider = 'local', reason = '', result = 'deleted', deletedBy = 'System' }) {
  try {
    db.prepare(`
      INSERT INTO media_deletion_history (id, media_id, url, public_id, provider, reason, result, deleted_by, created_at)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(randomUUID(), mediaId, url, publicId, provider, reason, result, deletedBy, Date.now())
  } catch {}
}

export function enqueueMediaCleanup(db, { mediaId = '', url = '', publicId = '', resourceType = 'image', provider = 'cloudinary', reason = 'article_deleted' } = {}) {
  const now = Date.now()
  try {
    db.prepare(`
      INSERT INTO media_cleanup_queue (id, media_id, url, public_id, resource_type, provider, reason, attempts, status, last_error, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,0,'pending','',?,?)
    `).run(randomUUID(), mediaId, url, publicId, resourceType, provider, reason, now, now)
  } catch {}
}

// Safely deletes a media asset from Cloudinary or local uploads/ + media table
// ONLY if no other active content references the same URL/public_id.
export async function cleanupMediaAsset(db, { url = '', publicId = '', resourceType = 'image', excludeArticleId = '', mediaRow = null, reason = 'article_deleted', deletedBy = 'System' } = {}) {
  const targetUrl = String(url || mediaRow?.url || '').trim()
  const targetPid = String(publicId || mediaRow?.public_id || '').trim()
  const targetRes = String(resourceType || mediaRow?.resource_type || 'image').trim()
  if (!targetUrl && !targetPid && !mediaRow) return { deleted: false }

  // Skip built-in sprite indexes ("0".."3") and static /assets/ files
  if (/^[0-3]$/.test(targetUrl) || targetUrl.startsWith('/assets/')) return { deleted: false, skipped: 'static' }

  const refCheck = isAssetStillReferenced(db, { url: targetUrl, publicId: targetPid, excludeArticleId })
  if (refCheck.referenced) {
    return { deleted: false, skipped: 'still_referenced', referencedBy: refCheck.by }
  }

  const row = mediaRow || (targetUrl ? db.prepare('SELECT * FROM media WHERE url=?').get(targetUrl) : null) || (targetPid ? db.prepare('SELECT * FROM media WHERE public_id=?').get(targetPid) : null)
  const effectivePid = targetPid || row?.public_id || ''
  const effectiveRes = targetRes || row?.resource_type || 'image'
  const effectiveProvider = row?.provider || (effectivePid ? 'cloudinary' : (targetUrl.startsWith('/uploads/') ? 'local' : 'external'))

  let remoteResult = null
  let localDeleted = false

  if (effectiveProvider === 'cloudinary' && effectivePid) {
    remoteResult = await deleteFromCloudinary(effectivePid, effectiveRes)
    if (!remoteResult.ok && !remoteResult.skipped) {
      enqueueMediaCleanup(db, {
        mediaId: row?.id || '',
        url: targetUrl,
        publicId: effectivePid,
        resourceType: effectiveRes,
        provider: 'cloudinary',
        reason
      })
    }
  }
  if (targetUrl.startsWith('/uploads/')) {
    const fpath = path.join('uploads', path.basename(targetUrl))
    if (fs.existsSync(fpath)) {
      try { fs.unlinkSync(fpath); localDeleted = true } catch {}
    }
  } else if (row?.provider === 'local' && row?.filename) {
    const fpath = path.join('uploads', path.basename(row.filename))
    if (fs.existsSync(fpath)) {
      try { fs.unlinkSync(fpath); localDeleted = true } catch {}
    }
  }
  const deleted = Boolean(localDeleted || remoteResult?.ok || row)
  if (row && (!remoteResult || remoteResult.ok || remoteResult.skipped)) {
    db.prepare('DELETE FROM media WHERE id=?').run(row.id)
  }
  if (deleted) {
    logDeletionHistory(db, {
      mediaId: row?.id || '',
      url: targetUrl,
      publicId: effectivePid,
      provider: effectiveProvider,
      reason,
      result: remoteResult?.ok ? 'cloudinary_deleted' : (localDeleted ? 'local_deleted' : 'record_removed'),
      deletedBy
    })
  }
  return { deleted, provider: effectiveProvider, localDeleted, remoteResult }
}

export async function processMediaCleanupQueue(db, { limit = 20, deletedBy = 'Cleanup Job' } = {}) {
  const jobs = db.prepare("SELECT * FROM media_cleanup_queue WHERE status='pending' AND attempts < 5 ORDER BY created_at ASC LIMIT ?").all(limit)
  const results = []
  for (const job of jobs) {
    const res = await cleanupMediaAsset(db, {
      url: job.url,
      publicId: job.public_id,
      resourceType: job.resource_type,
      reason: job.reason,
      deletedBy
    })
    const now = Date.now()
    if (res.deleted || res.skipped === 'still_referenced' || res.skipped === 'static') {
      db.prepare("UPDATE media_cleanup_queue SET status='done', attempts=attempts+1, updated_at=? WHERE id=?").run(now, job.id)
      results.push({ id: job.id, status: 'done', detail: res.skipped || 'deleted' })
    } else {
      const err = res.remoteResult?.error || res.remoteResult?.result || 'retry_needed'
      db.prepare("UPDATE media_cleanup_queue SET attempts=attempts+1, last_error=?, status=CASE WHEN attempts+1 >= 5 THEN 'failed' ELSE 'pending' END, updated_at=? WHERE id=?").run(err, now, job.id)
      results.push({ id: job.id, status: 'retry', error: err })
    }
  }
  return { processed: jobs.length, results }
}

export function getMediaCleanupStatus(db) {
  const pending = db.prepare("SELECT COUNT(*) as c FROM media_cleanup_queue WHERE status='pending'").get().c
  const failed = db.prepare("SELECT COUNT(*) as c FROM media_cleanup_queue WHERE status='failed'").get().c
  const history = db.prepare('SELECT * FROM media_deletion_history ORDER BY created_at DESC LIMIT 20').all()
  const totalMedia = db.prepare('SELECT COUNT(*) as c, COALESCE(SUM(size),0) as bytes FROM media').get()
  const byProvider = db.prepare('SELECT provider, COUNT(*) as count, COALESCE(SUM(size),0) as bytes FROM media GROUP BY provider').all()
  return {
    pendingJobs: pending,
    failedJobs: failed,
    totalMediaCount: Number(totalMedia?.c || 0),
    totalMediaBytes: Number(totalMedia?.bytes || 0),
    byProvider,
    recentDeletions: history
  }
}
