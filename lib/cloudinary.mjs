// =====================================================================
// Telangana Echo — Zero-Dependency Cloudinary Media Service
// Supports signed image & video uploads + paired deletion via REST API.
// Uses built-in node:crypto (SHA-1) and native fetch/FormData/Blob.
// Gracefully falls back to persistent local uploads/ when env vars unset.
// =====================================================================
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'

export function isCloudinaryConfigured(env = process.env) {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME?.trim() &&
    env.CLOUDINARY_API_KEY?.trim() &&
    env.CLOUDINARY_API_SECRET?.trim()
  )
}

export function getCloudinaryStatus(env = process.env) {
  const configured = isCloudinaryConfigured(env)
  return {
    configured,
    cloudName: configured ? env.CLOUDINARY_CLOUD_NAME.trim() : '',
    folder: (env.CLOUDINARY_FOLDER || 'telangana-echo').trim() || 'telangana-echo',
    detail: configured
      ? `Cloud: ${env.CLOUDINARY_CLOUD_NAME.trim()} • Folder: ${(env.CLOUDINARY_FOLDER || 'telangana-echo').trim()}`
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

function signCloudinaryParams(params, apiSecret) {
  const sorted = Object.keys(params)
    .filter(k => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map(k => `${k}=${params[k]}`)
    .join('&')
  return createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex')
}

export async function uploadToCloudinary(buffer, { mime, filename, resourceType = 'image', env = process.env } = {}) {
  if (!isCloudinaryConfigured(env)) {
    throw new Error('Cloudinary is not configured.')
  }
  const cloudName = env.CLOUDINARY_CLOUD_NAME.trim()
  const apiKey = env.CLOUDINARY_API_KEY.trim()
  const apiSecret = env.CLOUDINARY_API_SECRET.trim()
  const folder = (env.CLOUDINARY_FOLDER || 'telangana-echo').trim() || 'telangana-echo'
  const timestamp = Math.floor(Date.now() / 1000)

  const signParams = { folder, timestamp }
  const signature = signCloudinaryParams(signParams, apiSecret)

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
    publicId: j.public_id || '',
    resourceType: j.resource_type || resourceType,
    bytes: Number(j.bytes || buffer.length),
    format: j.format || ''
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

// Safely deletes a media asset from Cloudinary or local uploads/ + media table
// ONLY if no other remaining article references the same URL/public_id.
export async function cleanupMediaAsset(db, { url = '', publicId = '', resourceType = 'image', excludeArticleId = '', mediaRow = null } = {}) {
  const targetUrl = String(url || mediaRow?.url || '').trim()
  const targetPid = String(publicId || mediaRow?.public_id || '').trim()
  const targetRes = String(resourceType || mediaRow?.resource_type || 'image').trim()
  if (!targetUrl && !targetPid && !mediaRow) return { deleted: false }

  // Skip built-in sprite indexes ("0".."3") and static /assets/ files
  if (/^[0-3]$/.test(targetUrl) || targetUrl.startsWith('/assets/')) return { deleted: false, skipped: 'static' }

  // Check if any OTHER article still uses this URL or public_id
  if (targetUrl) {
    const ref = excludeArticleId
      ? db.prepare('SELECT id FROM articles WHERE (img=? OR video_url=?) AND id!=? LIMIT 1').get(targetUrl, targetUrl, excludeArticleId)
      : db.prepare('SELECT id FROM articles WHERE img=? OR video_url=? LIMIT 1').get(targetUrl, targetUrl)
    if (ref) return { deleted: false, skipped: 'still_referenced' }
  }
  if (targetPid) {
    const ref = excludeArticleId
      ? db.prepare('SELECT id FROM articles WHERE (img_public_id=? OR video_public_id=?) AND id!=? LIMIT 1').get(targetPid, targetPid, excludeArticleId)
      : db.prepare('SELECT id FROM articles WHERE img_public_id=? OR video_public_id=? LIMIT 1').get(targetPid, targetPid)
    if (ref) return { deleted: false, skipped: 'still_referenced' }
  }

  const row = mediaRow || (targetUrl ? db.prepare('SELECT * FROM media WHERE url=?').get(targetUrl) : null) || (targetPid ? db.prepare('SELECT * FROM media WHERE public_id=?').get(targetPid) : null)
  const effectivePid = targetPid || row?.public_id || ''
  const effectiveRes = targetRes || row?.resource_type || 'image'
  const effectiveProvider = row?.provider || (effectivePid ? 'cloudinary' : (targetUrl.startsWith('/uploads/') ? 'local' : 'external'))

  let remoteResult = null
  let localDeleted = false

  if (effectiveProvider === 'cloudinary' && effectivePid) {
    remoteResult = await deleteFromCloudinary(effectivePid, effectiveRes)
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
  if (row) {
    db.prepare('DELETE FROM media WHERE id=?').run(row.id)
  }
  return { deleted: Boolean(localDeleted || remoteResult?.ok || row), provider: effectiveProvider, localDeleted, remoteResult }
}
