// =====================================================================
// Telangana Echo 6.0 — Google Drive OAuth 2.0 Video Storage Service
// Zero-dependency REST integration using node:crypto & native fetch.
// Keeps OAuth access/refresh tokens strictly server-side in SQLite.
// Never exposes private tokens to frontend responses.
// =====================================================================
import { randomUUID } from 'node:crypto'

const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.metadata.readonly'
].join(' ')

export const DRIVE_SUBFOLDERS = [
  'News Videos',
  'Ground Reports',
  'Interviews',
  'Breaking News',
  'Reporter Uploads',
  'Broadcast Recordings',
  'Video Archives'
]

export function initDriveSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS drive_tokens (
      id TEXT PRIMARY KEY,
      access_token TEXT DEFAULT '',
      refresh_token TEXT DEFAULT '',
      expiry_ms INTEGER DEFAULT 0,
      scope TEXT DEFAULT '',
      account_email TEXT DEFAULT '',
      root_folder_id TEXT DEFAULT '',
      connected_at INTEGER DEFAULT 0,
      updated_at INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS drive_folders (
      name TEXT PRIMARY KEY,
      folder_id TEXT NOT NULL,
      parent_id TEXT DEFAULT '',
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS videos (
      id TEXT PRIMARY KEY,
      drive_file_id TEXT DEFAULT '',
      folder_name TEXT DEFAULT 'News Videos',
      title TEXT NOT NULL,
      description TEXT DEFAULT '',
      file_name TEXT DEFAULT '',
      file_size INTEGER DEFAULT 0,
      mime_type TEXT DEFAULT 'video/mp4',
      duration_sec INTEGER DEFAULT 0,
      thumbnail_url TEXT DEFAULT '',
      preview_url TEXT DEFAULT '',
      external_url TEXT DEFAULT '',
      provider TEXT DEFAULT 'google_drive',
      uploader_id TEXT DEFAULT '',
      uploader_name TEXT DEFAULT '',
      article_id TEXT DEFAULT '',
      access_status TEXT DEFAULT 'private',
      processing_status TEXT DEFAULT 'ready',
      archived INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_videos_article ON videos(article_id);
    CREATE INDEX IF NOT EXISTS idx_videos_status ON videos(processing_status, archived);
  `)
}

export function isDriveConfigured(env = process.env) {
  return Boolean(
    env.GOOGLE_CLIENT_ID?.trim() &&
    env.GOOGLE_CLIENT_SECRET?.trim() &&
    env.GOOGLE_REDIRECT_URI?.trim()
  )
}

export function getDriveAuthUrl(state = '', env = process.env) {
  if (!isDriveConfigured(env)) {
    throw Object.assign(new Error('Google Drive OAuth is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI in .env.'), { status: 503 })
  }
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID.trim(),
    redirect_uri: env.GOOGLE_REDIRECT_URI.trim(),
    response_type: 'code',
    scope: DRIVE_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
    state
  })
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
}

export async function exchangeDriveCode(db, code, env = process.env) {
  if (!isDriveConfigured(env)) throw new Error('Google Drive OAuth not configured.')
  const body = new URLSearchParams({
    code: String(code || '').trim(),
    client_id: env.GOOGLE_CLIENT_ID.trim(),
    client_secret: env.GOOGLE_CLIENT_SECRET.trim(),
    redirect_uri: env.GOOGLE_REDIRECT_URI.trim(),
    grant_type: 'authorization_code'
  })
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(15_000)
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.access_token) {
    throw new Error(j.error_description || j.error || `Token exchange failed (${r.status})`)
  }
  const now = Date.now()
  const existing = db.prepare('SELECT * FROM drive_tokens WHERE id=?').get('primary')
  const refreshToken = j.refresh_token || existing?.refresh_token || ''
  const expiryMs = now + Number(j.expires_in || 3600) * 1000
  const rootFolder = (env.GOOGLE_DRIVE_FOLDER_ID || existing?.root_folder_id || '').trim()

  let accountEmail = ''
  try {
    const about = await fetch('https://www.googleapis.com/drive/v3/about?fields=user(emailAddress)', {
      headers: { Authorization: `Bearer ${j.access_token}` },
      signal: AbortSignal.timeout(10_000)
    }).then(x => x.json())
    accountEmail = about?.user?.emailAddress || ''
  } catch {}

  db.prepare(`
    INSERT INTO drive_tokens (id, access_token, refresh_token, expiry_ms, scope, account_email, root_folder_id, connected_at, updated_at)
    VALUES ('primary', ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      access_token=excluded.access_token,
      refresh_token=CASE WHEN excluded.refresh_token!='' THEN excluded.refresh_token ELSE refresh_token END,
      expiry_ms=excluded.expiry_ms,
      scope=excluded.scope,
      account_email=CASE WHEN excluded.account_email!='' THEN excluded.account_email ELSE account_email END,
      root_folder_id=CASE WHEN excluded.root_folder_id!='' THEN excluded.root_folder_id ELSE root_folder_id END,
      updated_at=excluded.updated_at
  `).run(j.access_token, refreshToken, expiryMs, j.scope || DRIVE_SCOPES, accountEmail, rootFolder, existing?.connected_at || now, now)

  return { ok: true, accountEmail, rootFolderId: rootFolder }
}

export async function getValidAccessToken(db, env = process.env) {
  const row = db.prepare('SELECT * FROM drive_tokens WHERE id=?').get('primary')
  if (!row || (!row.access_token && !row.refresh_token)) {
    throw Object.assign(new Error('Google Drive is not connected yet.'), { status: 503 })
  }
  if (row.access_token && row.expiry_ms > Date.now() + 60_000) {
    return { token: row.access_token, row }
  }
  if (!row.refresh_token || !isDriveConfigured(env)) {
    throw Object.assign(new Error('Google Drive session expired. Reconnect in /admin/integrations.'), { status: 401 })
  }
  const body = new URLSearchParams({
    refresh_token: row.refresh_token,
    client_id: env.GOOGLE_CLIENT_ID.trim(),
    client_secret: env.GOOGLE_CLIENT_SECRET.trim(),
    grant_type: 'refresh_token'
  })
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
    signal: AbortSignal.timeout(15_000)
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.access_token) {
    throw Object.assign(new Error(j.error_description || 'Google Drive refresh token failed'), { status: 401 })
  }
  const expiryMs = Date.now() + Number(j.expires_in || 3600) * 1000
  db.prepare('UPDATE drive_tokens SET access_token=?, expiry_ms=?, updated_at=? WHERE id=?').run(j.access_token, expiryMs, Date.now(), 'primary')
  return { token: j.access_token, row: { ...row, access_token: j.access_token, expiry_ms: expiryMs } }
}

export function disconnectDrive(db) {
  db.prepare('DELETE FROM drive_tokens WHERE id=?').run('primary')
  return { ok: true }
}

export async function getDriveStatus(db, env = process.env) {
  const configured = isDriveConfigured(env)
  const row = db.prepare('SELECT account_email, root_folder_id, connected_at, updated_at, expiry_ms, (refresh_token != \'\') as has_refresh FROM drive_tokens WHERE id=?').get('primary')
  const videoCount = db.prepare('SELECT COUNT(*) as c FROM videos').get().c
  const folders = db.prepare('SELECT name, folder_id FROM drive_folders ORDER BY name').all()

  if (!configured) {
    return {
      configured: false,
      connected: false,
      status: 'not_configured',
      detail: 'Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI in .env to enable OAuth 2.0 video storage.',
      videoCount,
      folders
    }
  }
  if (!row || !row.has_refresh) {
    return {
      configured: true,
      connected: false,
      status: 'disconnected',
      detail: 'OAuth credentials configured. Click Connect Google Drive to authorize.',
      videoCount,
      folders
    }
  }

  let storageQuota = null
  let liveOk = false
  let error = ''
  try {
    const { token } = await getValidAccessToken(db, env)
    const r = await fetch('https://www.googleapis.com/drive/v3/about?fields=storageQuota,user(emailAddress)', {
      headers: { Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10_000)
    })
    if (r.ok) {
      const j = await r.json()
      storageQuota = j.storageQuota || null
      liveOk = true
    } else {
      error = `HTTP ${r.status}`
    }
  } catch (err) {
    error = err.message
  }

  return {
    configured: true,
    connected: liveOk,
    status: liveOk ? 'connected' : 'error',
    accountEmail: row.account_email || '',
    rootFolderId: row.root_folder_id || (env.GOOGLE_DRIVE_FOLDER_ID || ''),
    connectedAt: row.connected_at || 0,
    storageQuota,
    videoCount,
    folders,
    error
  }
}

async function createDriveFolder(token, name, parentId = '') {
  const meta = { name, mimeType: 'application/vnd.google-apps.folder' }
  if (parentId) meta.parents = [parentId]
  const r = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(meta),
    signal: AbortSignal.timeout(15_000)
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.id) throw new Error(j.error?.message || `Folder creation failed (${r.status})`)
  return j.id
}

export async function ensureDriveFolders(db, env = process.env) {
  const { token, row } = await getValidAccessToken(db, env)
  const now = Date.now()
  let rootId = (env.GOOGLE_DRIVE_FOLDER_ID || row.root_folder_id || '').trim()
  if (!rootId) {
    rootId = await createDriveFolder(token, 'Telangana Echo Media')
    db.prepare('UPDATE drive_tokens SET root_folder_id=?, updated_at=? WHERE id=?').run(rootId, now, 'primary')
  }
  const existing = Object.fromEntries(db.prepare('SELECT name, folder_id FROM drive_folders').all().map(f => [f.name, f.folder_id]))
  const created = []
  for (const name of DRIVE_SUBFOLDERS) {
    if (existing[name]) continue
    const fid = await createDriveFolder(token, name, rootId)
    db.prepare('INSERT OR REPLACE INTO drive_folders (name, folder_id, parent_id, updated_at) VALUES (?,?,?,?)').run(name, fid, rootId, now)
    created.push({ name, folderId: fid })
  }
  return { rootFolderId: rootId, folders: db.prepare('SELECT name, folder_id FROM drive_folders ORDER BY name').all(), created }
}

// Initiate a resumable upload session on Google Drive (for large videos)
export async function initResumableVideoUpload(db, { fileName, mimeType = 'video/mp4', fileSize = 0, folderName = 'News Videos' } = {}) {
  const { token, row } = await getValidAccessToken(db)
  const folderRow = db.prepare('SELECT folder_id FROM drive_folders WHERE name=?').get(folderName)
  const parentId = folderRow?.folder_id || row.root_folder_id || ''
  const meta = { name: fileName, mimeType }
  if (parentId) meta.parents = [parentId]

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': mimeType
  }
  if (fileSize > 0) headers['X-Upload-Content-Length'] = String(fileSize)

  const r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size', {
    method: 'POST',
    headers,
    body: JSON.stringify(meta),
    signal: AbortSignal.timeout(20_000)
  })
  if (!r.ok) {
    const j = await r.json().catch(() => ({}))
    throw new Error(j.error?.message || `Failed to initiate Drive upload (${r.status})`)
  }
  const uploadUrl = r.headers.get('location')
  if (!uploadUrl) throw new Error('Google Drive did not return a resumable upload URL.')
  return { uploadUrl, parentId }
}

// Upload a video buffer to Google Drive via resumable upload & persist metadata
export async function uploadVideoBufferToDrive(db, buffer, { title, description = '', fileName = 'video.mp4', mimeType = 'video/mp4', folderName = 'News Videos', articleId = '', user = null } = {}) {
  const { uploadUrl } = await initResumableVideoUpload(db, { fileName, mimeType, fileSize: buffer.length, folderName })
  const r = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': mimeType,
      'Content-Length': String(buffer.length)
    },
    body: buffer,
    signal: AbortSignal.timeout(180_000)
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok || !j.id) {
    throw new Error(j.error?.message || `Google Drive upload failed (${r.status})`)
  }
  const now = Date.now()
  const id = randomUUID()
  const previewUrl = `https://drive.google.com/file/d/${j.id}/preview`
  db.prepare(`
    INSERT INTO videos (id, drive_file_id, folder_name, title, description, file_name, file_size, mime_type, preview_url, provider, uploader_id, uploader_name, article_id, access_status, processing_status, archived, created_at, updated_at)
    VALUES (?,?,?,?,?,?,?,?,?,'google_drive',?,?,?,'private','ready',0,?,?)
  `).run(
    id, j.id, folderName, title || fileName, description, fileName, buffer.length, mimeType, previewUrl,
    user?.id || '', user?.name || 'Admin', articleId, now, now
  )
  return db.prepare('SELECT * FROM videos WHERE id=?').get(id)
}
