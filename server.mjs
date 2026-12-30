import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { randomBytes, randomUUID } from 'node:crypto'
import {
  DB_PATH, ROLES, ROLE_LABELS, initDatabase, getDb,
  hashPassword, verifyPassword, slugify, safeParse,
  formatArticleRow, formatEpaperRow, getAllSettings, setSetting,
  logAudit, exportFullJsonBackup
} from './lib/db.mjs'
import { initDynamicSchema } from './lib/dynamic.mjs'
import { handleDynamicGet, handleDynamicPost } from './lib/dynamic-routes.mjs'
import { initV3Schema, handleV3Get, handleV3Post } from './lib/v3.mjs'
import { initV4Schema, handleV4Get, handleV4Post } from './lib/v4.mjs'
import { isCloudinaryConfigured, parseDataUrlMedia, uploadToCloudinary, cleanupMediaAsset } from './lib/cloudinary.mjs'

process.chdir(import.meta.dirname)

// Load .env without overriding existing environment variables
if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/)
    if (m && !(m[1] in process.env)) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
  }
}

const env = process.env
const PORT = Number(env.PORT || 3000)
const HOST = env.HOST || '127.0.0.1'
const adminPassword = env.ADMIN_PASSWORD || randomBytes(12).toString('hex')
const reporterPassword = env.REPORTER_PASSWORD || randomBytes(12).toString('hex')

if (adminPassword.length < 8) throw Error('ADMIN_PASSWORD must be at least 8 characters')
if (!env.ADMIN_PASSWORD) console.log('Temporary admin password:', adminPassword)
if (!env.REPORTER_PASSWORD) console.log('Temporary reporter password:', reporterPassword)

if (!fs.existsSync('uploads')) fs.mkdirSync('uploads', { recursive: true })
const db = initDatabase({ adminPassword, reporterPassword })
initDynamicSchema(db)
initV3Schema(db)
initV4Schema(db)

// Rate limiters & live presence
const rateBuckets = new Map() // key -> { count, resetAt }
const liveReaders = new Map() // visitorId -> lastSeenMs
const sseClients = new Set()  // Server-Sent Events responses

function checkRate(key, max = 30, windowMs = 60_000) {
  const now = Date.now()
  let rec = rateBuckets.get(key)
  if (!rec || now > rec.resetAt) {
    rec = { count: 0, resetAt: now + windowMs }
  }
  rec.count += 1
  rateBuckets.set(key, rec)
  return rec.count <= max
}

function getLiveReadersCount() {
  const cutoff = Date.now() - 120_000
  for (const [k, ts] of liveReaders.entries()) {
    if (ts < cutoff) liveReaders.delete(k)
  }
  return liveReaders.size
}

let syncSeq = 0
const syncEvents = [] // ring buffer of recent events for zero-reset polling

function broadcastEvent(event, payload) {
  syncSeq += 1
  syncEvents.push({ seq: syncSeq, event, payload, at: Date.now() })
  if (syncEvents.length > 60) syncEvents.shift()
  const msg = `id: ${syncSeq}\nevent: ${event}\ndata: ${JSON.stringify(payload)}\n\n`
  for (const res of sseClients) {
    if (res.destroyed || res.writableEnded) { sseClients.delete(res); continue }
    try { res.write(msg) } catch { sseClients.delete(res) }
  }
}

function isArticlePublic(a, now = Date.now()) {
  if (a.status !== 'published') return false
  if (a.publish_at && Number(a.publish_at) > now) return false
  if (a.expires_at && Number(a.expires_at) <= now) return false
  return true
}

const ROLE_PERMS = {
  super_admin: ['*'],
  managing_director: ['*'],
  chief_editor: ['articles:write', 'articles:publish', 'articles:delete', 'categories', 'districts', 'epaper', 'live', 'comments', 'citizens', 'polls', 'civic', 'media', 'poster', 'settings', 'analytics', 'users:read', 'logs', 'assignments'],
  district_editor: ['articles:write', 'articles:publish', 'epaper', 'comments', 'citizens', 'media', 'poster', 'analytics', 'assignments'],
  sub_editor: ['articles:write', 'articles:publish', 'media', 'poster', 'comments'],
  editor: ['articles:write', 'articles:publish', 'epaper', 'live', 'comments', 'citizens', 'polls', 'civic', 'media', 'poster', 'analytics', 'assignments'],
  reporter: ['articles:write', 'media', 'poster', 'citizens:read'],
  photojournalist: ['media', 'articles:write', 'poster'],
  photographer: ['media', 'articles:write', 'poster'],
  video_editor: ['live', 'media', 'articles:write', 'poster'],
  social_manager: ['poster', 'media', 'analytics', 'comments'],
  moderator: ['comments', 'citizens', 'live:chat'],
  ad_manager: ['ads', 'media', 'analytics']
}

function hasPerm(user, perm) {
  if (!user) return false
  const list = ROLE_PERMS[user.role] || []
  return list.includes('*') || list.includes(perm)
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogg': 'video/ogg'
}

const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' https: http: data: blob:",
  "media-src 'self' https: http: blob:",
  "connect-src 'self' https: http:",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://www.instagram.com https://www.facebook.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'"
].join('; ')

function sendJson(res, data, status = 200, extraHeaders = {}) {
  const payload = JSON.stringify(data)
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Vary': 'Accept-Encoding',
    ...extraHeaders
  }
  const acceptGzip = /\bgzip\b/i.test(res.req?.headers?.['accept-encoding'] || '')
  if (acceptGzip && payload.length > 1024) {
    const gz = zlib.gzipSync(payload, { level: 6 })
    headers['Content-Encoding'] = 'gzip'
    headers['Content-Length'] = gz.length
    res.writeHead(status, headers)
    return res.end(gz)
  }
  res.writeHead(status, headers)
  res.end(payload)
}

function sendXml(res, xml, contentType = 'application/xml; charset=utf-8') {
  const headers = {
    'Content-Type': contentType,
    'Cache-Control': 'public, max-age=300',
    'X-Content-Type-Options': 'nosniff',
    'Vary': 'Accept-Encoding'
  }
  const acceptGzip = /\bgzip\b/i.test(res.req?.headers?.['accept-encoding'] || '')
  if (acceptGzip && xml.length > 1024) {
    const gz = zlib.gzipSync(xml, { level: 6 })
    headers['Content-Encoding'] = 'gzip'
    headers['Content-Length'] = gz.length
    res.writeHead(200, headers)
    return res.end(gz)
  }
  res.writeHead(200, headers)
  res.end(xml)
}

function serveFile(res, filePath, cacheControl = 'public, max-age=300') {
  const resolved = path.resolve(filePath)
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
    return res.end('Not found')
  }
  const stat = fs.statSync(resolved)
  const ext = path.extname(resolved).toLowerCase()
  const etag = `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}"`
  const reqObj = res.req
  if (ext !== '.html' && reqObj?.headers?.['if-none-match'] === etag) {
    res.writeHead(304, { ETag: etag, 'Cache-Control': cacheControl })
    return res.end()
  }
  const headers = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': ext === '.html' ? 'no-cache' : cacheControl,
    'ETag': etag,
    'Vary': 'Accept-Encoding'
  }
  if (ext === '.html') {
    headers['Content-Security-Policy'] = CSP
    headers['X-Frame-Options'] = 'DENY'
  }
  const compressible = ['.html', '.css', '.js', '.mjs', '.json', '.svg'].includes(ext)
  const acceptGzip = /\bgzip\b/i.test(reqObj?.headers?.['accept-encoding'] || '')
  if (compressible && acceptGzip && stat.size > 1024 && stat.size < 2_000_000) {
    const raw = fs.readFileSync(resolved)
    const gz = zlib.gzipSync(raw, { level: 6 })
    headers['Content-Encoding'] = 'gzip'
    headers['Content-Length'] = gz.length
    res.writeHead(200, headers)
    return res.end(gz)
  }
  res.writeHead(200, headers)
  fs.createReadStream(resolved).pipe(res)
}

async function readBody(req, limit = 8_000_000) {
  let raw = ''
  let size = 0
  req.setEncoding('utf8')
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Object.assign(new Error('Payload too large'), { status: 413 })
    raw += chunk
  }
  if (!raw) return {}
  try {
    return JSON.parse(raw)
  } catch {
    throw Object.assign(new Error('Invalid JSON payload'), { status: 400 })
  }
}

function parseCookies(req) {
  const out = {}
  const raw = req.headers.cookie || ''
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=')
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim())
    }
  }
  return out
}

function getAuthUser(req) {
  const token = parseCookies(req).te_session
  if (!token) return null
  const now = Date.now()
  const row = db.prepare(`
    SELECT u.id, u.username, u.name, u.email, u.role, u.district, u.avatar, u.bio, u.active, s.expires_at
    FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token = ? AND s.expires_at > ? AND u.active = 1
  `).get(token, now)
  if (!row) return null
  return row
}

function escXml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function getOrigin(req) {
  const proto = req.headers['x-forwarded-proto'] || 'http'
  return `${proto}://${req.headers.host || `localhost:${PORT}`}`
}

function incrementDailyStat(isNewVisitor = false) {
  const today = new Date().toISOString().slice(0, 10)
  db.prepare(`
    INSERT INTO daily_stats (date, views, unique_visitors) VALUES (?, 1, ?)
    ON CONFLICT(date) DO UPDATE SET
      views = views + 1,
      unique_visitors = unique_visitors + excluded.unique_visitors
  `).run(today, isNewVisitor ? 1 : 0)
}

// Weather cache (Open-Meteo — free, no API key needed)
const weatherCache = new Map()
const DISTRICT_COORDS = {
  Hyderabad: [17.385, 78.4867], Adilabad: [19.6641, 78.532], Bhadradri: [17.55, 80.6167],
  'Bhadradri Kothagudem': [17.55, 80.6167], Hanumakonda: [18.0, 79.56], Jagtial: [18.79, 78.91],
  Jangaon: [17.72, 79.16], 'Jayashankar Bhupalpally': [18.43, 79.86], 'Jogulamba Gadwal': [16.23, 77.80],
  Kamareddy: [18.32, 78.34], Karimnagar: [18.4386, 79.1288], Khammam: [17.2473, 80.1514],
  'Kumuram Bheem': [19.36, 79.28], Mahabubabad: [17.60, 80.00], Mahabubnagar: [16.7488, 78.0035],
  Mancherial: [18.87, 79.44], Medak: [18.0468, 78.2608], 'Medchal-Malkajgiri': [17.45, 78.55],
  Mulugu: [18.19, 79.94], Nagarkurnool: [16.48, 78.32], Nalgonda: [17.0575, 79.2684],
  Narayanpet: [16.74, 77.50], Nirmal: [19.10, 78.34], Nizamabad: [18.6725, 78.0941],
  Peddapalli: [18.62, 79.37], 'Rajanna Sircilla': [18.39, 78.81], Rangareddy: [17.30, 78.40],
  Sangareddy: [17.6186, 78.0816], Siddipet: [18.1019, 78.8521], Suryapet: [17.1415, 79.6236],
  Vikarabad: [17.34, 77.90], Wanaparthy: [16.36, 78.06], Warangal: [17.9689, 79.5941],
  'Yadadri Bhuvanagiri': [17.51, 78.89]
}
const WMO_LABELS = {
  0: 'Clear Sky', 1: 'Mainly Clear', 2: 'Partly Cloudy', 3: 'Overcast',
  45: 'Fog', 48: 'Mist', 51: 'Light Drizzle', 53: 'Drizzle', 61: 'Light Rain',
  63: 'Moderate Rain', 65: 'Heavy Rain', 80: 'Rain Showers', 95: 'Thunderstorm'
}

const server = http.createServer(async (req, res) => {
  try {
    const parsed = new URL(req.url, getOrigin(req))
    const pathname = parsed.pathname
    const ip = req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.socket.remoteAddress || 'local'

    // Clean up expired sessions occasionally
    if (Math.random() < 0.02) {
      db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now())
    }

    // ===============================================================
    // GET ROUTES
    // ===============================================================
    if (req.method === 'GET') {
      if (pathname === '/favicon.ico') return serveFile(res, path.join('public', 'icon.svg'))

      // Fast zero-reset real-time sync endpoint (works on localhost, proxies, CDNs & dev reloads)
      if (pathname === '/api/sync') {
        const sinceRaw = parsed.searchParams.get('since')
        const since = sinceRaw === null ? syncSeq : Number(sinceRaw)
        const events = Number.isFinite(since) ? syncEvents.filter(e => e.seq > since) : []
        return sendJson(res, { seq: syncSeq, events, liveReaders: getLiveReadersCount(), at: Date.now() })
      }

      // Real-time Server-Sent Events stream (with keepalive heartbeat)
      if (pathname === '/api/events') {
        try {
          req.setTimeout?.(0)
          res.setTimeout?.(0)
          req.socket?.setTimeout?.(0)
          req.socket?.setNoDelay?.(true)
          req.socket?.setKeepAlive?.(true, 15_000)
        } catch {}
        res.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          'Connection': 'keep-alive',
          'X-Accel-Buffering': 'no'
        })
        res.flushHeaders?.()
        res.write(`retry: 10000\nid: ${syncSeq}\nevent: connected\ndata: ${JSON.stringify({ ok: true, seq: syncSeq, at: Date.now() })}\n\n`)
        sseClients.add(res)
        const cleanup = () => { sseClients.delete(res) }
        req.on('close', cleanup)
        req.on('error', cleanup)
        res.on('error', cleanup)
        return
      }

      // SEO Files (fixed: BEFORE any 404 catch-all!)
      if (pathname === '/robots.txt') {
        res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
        return res.end(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin/\nSitemap: ${getOrigin(req)}/sitemap.xml\nSitemap: ${getOrigin(req)}/news-sitemap.xml\n`)
      }

      if (pathname === '/sitemap.xml') {
        const origin = getOrigin(req)
        const now = Date.now()
        const articles = db.prepare("SELECT slug, updated_at FROM articles WHERE status='published' ORDER BY created_at DESC LIMIT 500").all()
        const cats = db.prepare('SELECT slug FROM categories WHERE active=1').all()
        const staticUrls = ['/', '/live', '/epaper', '/districts', '/submit', '/page/about', '/page/contact', '/page/editorial-policy']
        const urls = [
          ...staticUrls.map(u => `  <url><loc>${escXml(origin + u)}</loc><changefreq>daily</changefreq></url>`),
          ...cats.map(c => `  <url><loc>${escXml(origin + '/category/' + c.slug)}</loc><changefreq>hourly</changefreq></url>`),
          ...articles.map(a => `  <url><loc>${escXml(origin + '/news/' + a.slug)}</loc><lastmod>${new Date(a.updated_at || now).toISOString()}</lastmod></url>`),
          ...articles.map(a => `  <url><loc>${escXml(origin + '/te/news/' + a.slug)}</loc><lastmod>${new Date(a.updated_at || now).toISOString()}</lastmod></url>`),
          ...articles.map(a => `  <url><loc>${escXml(origin + '/hi/news/' + a.slug)}</loc><lastmod>${new Date(a.updated_at || now).toISOString()}</lastmod></url>`)
        ]
        return sendXml(res, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`)
      }

      if (pathname === '/news-sitemap.xml') {
        const origin = getOrigin(req)
        const articles = db.prepare("SELECT slug, en_title, te_title, created_at FROM articles WHERE status='published' ORDER BY created_at DESC LIMIT 100").all()
        const items = articles.map(a => {
          const pubDate = new Date(a.created_at).toISOString()
          return `  <url>\n    <loc>${escXml(origin + '/news/' + a.slug)}</loc>\n    <news:news>\n      <news:publication><news:name>Telangana Echo</news:name><news:language>en</news:language></news:publication>\n      <news:publication_date>${pubDate}</news:publication_date>\n      <news:title>${escXml(a.en_title || a.te_title || 'Telangana Echo News')}</news:title>\n    </news:news>\n  </url>`
        }).join('\n')
        return sendXml(res, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n${items}\n</urlset>`)
      }

      if (pathname.startsWith('/rss/')) {
        if (handleDynamicGet({ req, res, pathname, parsed, db, sendJson, sendXml, getOrigin, getAuthUser }) !== false) return
      }

      if (pathname === '/rss.xml') {
        const origin = getOrigin(req)
        const settings = getAllSettings()
        const lang = ['te', 'hi'].includes(parsed.searchParams.get('lang')) ? parsed.searchParams.get('lang') : 'en'
        const articles = db.prepare("SELECT * FROM articles WHERE status='published' ORDER BY created_at DESC LIMIT 50").all()
        const items = articles.map(r => {
          const title = (lang === 'te' ? r.te_title : lang === 'hi' ? r.hi_title : r.en_title) || r.en_title || r.te_title
          const desc = ((lang === 'te' ? r.te_body : lang === 'hi' ? r.hi_body : r.en_body) || r.en_body || '').slice(0, 280)
          const link = `${origin}${lang === 'en' ? '' : '/' + lang}/news/${r.slug}`
          return `    <item><title>${escXml(title)}</title><link>${escXml(link)}</link><guid>${escXml(link)}</guid><description>${escXml(desc)}</description><pubDate>${new Date(r.created_at).toUTCString()}</pubDate><category>${escXml(r.cat_slug)}</category></item>`
        }).join('\n')
        return sendXml(res, `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${escXml(settings.siteName)} (${lang.toUpperCase()})</title><link>${escXml(origin)}</link><description>${escXml(settings.seoDescription)}</description><language>${lang}-in</language>\n${items}\n</channel></rss>`, 'application/rss+xml; charset=utf-8')
      }

      // Static Assets
      if (pathname === '/photos.png') return serveFile(res, 'photos.png', 'public, max-age=86400')
      if (pathname.startsWith('/uploads/')) {
        const safe = path.basename(pathname)
        return serveFile(res, path.join('uploads', safe), 'public, max-age=86400')
      }
      if (pathname.startsWith('/assets/')) {
        const safe = path.basename(pathname)
        return serveFile(res, path.join('public', 'assets', safe), 'public, max-age=86400')
      }
      if (pathname === '/sw.js') {
        return serveFile(res, path.join('public', 'sw.js'), 'no-store, no-cache, must-revalidate')
      }
      if (['/styles.css', '/app.js', '/pages.js', '/v4-pages.js', '/voice.js', '/echo-ai.js', '/i18n.js', '/poster.js', '/photo-editor.js', '/admin-cms.js', '/admin-v4.js', '/admin.js', '/icon.svg', '/logo.svg', '/manifest.json'].includes(pathname)) {
        const isCode = /\.(js|css)$/i.test(pathname)
        return serveFile(res, path.join('public', pathname.slice(1)), isCode ? 'no-cache' : 'public, max-age=300')
      }

      // Public Staff ID QR Verification page
      if (pathname === '/verify' || pathname.startsWith('/verify/')) {
        return serveFile(res, path.join('public', 'verify.html'))
      }

      // OBS Browser Source Overlay (transparent live graphics)
      if (pathname === '/overlay') {
        return serveFile(res, path.join('public', 'overlay.html'))
      }

      // Admin, Editor, Reporter & Studio Workspace Routes
      if (
        pathname === '/admin' || pathname === '/admin.html' ||
        pathname === '/admin/login' || pathname === '/reporter/login' ||
        pathname === '/editor' || pathname === '/reporter' ||
        pathname.startsWith('/admin/')
      ) {
        return serveFile(res, path.join('public', 'admin.html'))
      }

      // Article SSR Permalink with NewsArticle JSON-LD + OpenGraph + Canonical + hreflang
      const articleRoute = pathname.match(/^\/(?:news|te\/news|hi\/news)\/([^/]+)$/)
      if (articleRoute) {
        const slug = decodeURIComponent(articleRoute[1])
        const row = db.prepare('SELECT * FROM articles WHERE slug = ? OR id = ?').get(slug, slug)
        if (!row || !isArticlePublic(row)) {
          return serveFile(res, path.join('public', 'index.html'))
        }
        const lang = pathname.startsWith('/te/') ? 'te' : pathname.startsWith('/hi/') ? 'hi' : 'en'
        const origin = getOrigin(req)
        const title = (lang === 'te' ? row.te_title : lang === 'hi' ? row.hi_title : row.en_title) || row.en_title || row.te_title || 'Telangana Echo'
        const bodyText = (lang === 'te' ? row.te_body : lang === 'hi' ? row.hi_body : row.en_body) || row.en_body || ''
        const desc = (row.seo_desc || bodyText.replace(/\s+/g, ' ').slice(0, 220))
        const img = /^https?:\/\//i.test(row.img || '') ? row.img : (row.img?.startsWith('/') ? origin + row.img : `${origin}/assets/og-default.svg`)
        const canonical = `${origin}${pathname}`
        const jsonLd = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'NewsArticle',
          headline: title,
          description: desc,
          image: [img],
          datePublished: new Date(row.created_at).toISOString(),
          dateModified: new Date(row.updated_at || row.created_at).toISOString(),
          author: [{ '@type': 'Person', name: row.author_name || 'Telangana Echo Desk' }],
          publisher: {
            '@type': 'Organization',
            name: 'Telangana Echo Media',
            logo: { '@type': 'ImageObject', url: `${origin}/logo.svg` }
          },
          mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
          inLanguage: lang
        })
        let html = fs.readFileSync(path.join('public', 'index.html'), 'utf8')
        html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escXml(title)} — Telangana Echo</title>`)
          .replace(/<meta name="description" content="[^"]*">/i, `<meta name="description" content="${escXml(desc)}">`)
          .replace('</head>',
            `<link rel="canonical" href="${escXml(canonical)}">` +
            `<link rel="alternate" hreflang="en" href="${escXml(origin + '/news/' + row.slug)}">` +
            `<link rel="alternate" hreflang="te" href="${escXml(origin + '/te/news/' + row.slug)}">` +
            `<link rel="alternate" hreflang="hi" href="${escXml(origin + '/hi/news/' + row.slug)}">` +
            `<meta property="og:type" content="article">` +
            `<meta property="og:site_name" content="Telangana Echo">` +
            `<meta property="og:title" content="${escXml(title)}">` +
            `<meta property="og:description" content="${escXml(desc)}">` +
            `<meta property="og:image" content="${escXml(img)}">` +
            `<meta property="og:url" content="${escXml(canonical)}">` +
            `<meta name="twitter:card" content="summary_large_image">` +
            `<script type="application/ld+json">${jsonLd.replace(/</g, '\\u003c')}</script></head>`
          )
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Security-Policy': CSP,
          'X-Frame-Options': 'DENY',
          'X-Content-Type-Options': 'nosniff'
        })
        return res.end(html)
      }

      // Public SPA Routes
      if (!pathname.startsWith('/api/')) {
        return serveFile(res, path.join('public', 'index.html'))
      }

      // ===============================================================
      // PUBLIC READ APIs
      // ===============================================================
      if (pathname === '/api/health') {
        const counts = {
          articles: db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='published'").get().c,
          categories: db.prepare('SELECT COUNT(*) as c FROM categories WHERE active=1').get().c,
          districts: db.prepare('SELECT COUNT(*) as c FROM districts WHERE active=1').get().c,
          epapers: db.prepare('SELECT COUNT(*) as c FROM epapers WHERE published=1').get().c
        }
        return sendJson(res, { ok: true, version: '8.0.0', db: 'sqlite', uptimeSec: Math.round(process.uptime()), ...counts })
      }

      if (pathname === '/api/bootstrap') {
        const vid = parsed.searchParams.get('vid')
        if (vid) {
          const isNew = !liveReaders.has(vid.slice(0, 64))
          liveReaders.set(vid.slice(0, 64), Date.now())
          if (isNew) {
            const today = new Date().toISOString().slice(0, 10)
            db.prepare('INSERT INTO daily_stats (date, views, unique_visitors) VALUES (?,0,1) ON CONFLICT(date) DO UPDATE SET unique_visitors = unique_visitors + 1').run(today)
          }
        }
        const now = Date.now()
        const categories = db.prepare('SELECT * FROM categories WHERE active=1 ORDER BY sort_order ASC').all()
        const districts = db.prepare('SELECT * FROM districts WHERE active=1 ORDER BY sort_order ASC').all()
        const articles = db.prepare("SELECT * FROM articles WHERE status='published' ORDER BY featured DESC, position ASC, created_at DESC").all()
          .filter(a => isArticlePublic(a, now))
          .map(formatArticleRow)
        const settings = getAllSettings()
        const polls = db.prepare('SELECT * FROM polls WHERE active=1 ORDER BY created_at DESC').all()
          .map(p => ({ id: p.id, questionEn: p.question_en, questionTe: p.question_te, questionHi: p.question_hi, options: safeParse(p.options_json, []), active: true }))
        const promises = db.prepare('SELECT * FROM promises').all()
          .map(p => ({ id: p.id, titleEn: p.title_en, titleTe: p.title_te, district: p.district, announcedDate: p.announced_date, budget: p.budget, progress: p.progress, status: p.status, officialResponse: p.official_response }))
        const factChecks = db.prepare('SELECT * FROM fact_checks ORDER BY date DESC').all()
          .map(f => ({ id: f.id, claimEn: f.claim_en, claimTe: f.claim_te, claimHi: f.claim_hi, verdict: f.verdict, summaryEn: f.summary_en, summaryTe: f.summary_te, source: f.source, date: f.date }))
        const ads = db.prepare('SELECT * FROM ads WHERE active=1 ORDER BY created_at DESC').all()
        const ePapers = db.prepare('SELECT * FROM epapers WHERE published=1 ORDER BY date DESC, updated_at DESC').all().map(formatEpaperRow)
        const programs = db.prepare('SELECT * FROM broadcast_programs ORDER BY sort_order ASC, start_time ASC').all()
        const broadcastUpdates = db.prepare('SELECT * FROM broadcast_updates ORDER BY created_at DESC LIMIT 30').all()
        const liveChat = db.prepare("SELECT id, name, message, created_at FROM live_chat WHERE status='approved' ORDER BY created_at DESC LIMIT 40").all().reverse()
        const team = db.prepare('SELECT id, name, role, district, avatar, bio FROM users WHERE active=1 ORDER BY created_at ASC').all()
          .map(u => ({ ...u, roleLabel: ROLE_LABELS[u.role] || u.role }))

        return sendJson(res, {
          settings,
          categories,
          districts,
          posts: articles,
          polls,
          promises,
          factChecks,
          ads,
          ePapers,
          programs,
          broadcastUpdates,
          liveChat,
          team,
          liveReaders: getLiveReadersCount()
        })
      }

      if (pathname === '/api/articles') {
        const now = Date.now()
        const cat = parsed.searchParams.get('cat')
        const dist = parsed.searchParams.get('district')
        const q = (parsed.searchParams.get('q') || '').toLowerCase().trim()
        let rows = db.prepare("SELECT * FROM articles WHERE status='published' ORDER BY created_at DESC").all()
          .filter(a => isArticlePublic(a, now))
        if (cat && cat !== 'all') rows = rows.filter(a => a.cat_slug === cat)
        if (dist && dist !== 'All') rows = rows.filter(a => a.district === dist)
        if (q) rows = rows.filter(a => `${a.en_title} ${a.te_title} ${a.hi_title} ${a.en_body} ${a.te_body} ${a.district}`.toLowerCase().includes(q))
        return sendJson(res, rows.map(formatArticleRow))
      }

      if (pathname === '/api/comments') {
        const articleId = parsed.searchParams.get('articleId') || ''
        const rows = db.prepare("SELECT id, article_id, name, body, created_at FROM comments WHERE article_id=? AND status='approved' ORDER BY created_at DESC").all(articleId)
        return sendJson(res, rows)
      }

      if (pathname === '/api/live') {
        const settings = getAllSettings()
        const programs = db.prepare('SELECT * FROM broadcast_programs ORDER BY sort_order ASC, start_time ASC').all()
        const updates = db.prepare('SELECT * FROM broadcast_updates ORDER BY created_at DESC LIMIT 30').all()
        const chat = db.prepare("SELECT id, name, message, created_at FROM live_chat WHERE status='approved' ORDER BY created_at DESC LIMIT 40").all().reverse()
        return sendJson(res, {
          status: settings.liveStatus || 'offline',
          title: settings.liveTitle,
          location: settings.liveLocation,
          reporter: settings.liveReporter,
          lowerThird: settings.liveLowerThird,
          streamType: settings.liveStreamType,
          youtubeEmbed: settings.liveYoutubeEmbed,
          hlsUrl: settings.liveHlsUrl,
          programs,
          updates,
          chat
        })
      }

      if (pathname === '/api/epapers') {
        const rows = db.prepare('SELECT * FROM epapers WHERE published=1 ORDER BY date DESC, updated_at DESC').all()
        return sendJson(res, rows.map(formatEpaperRow))
      }

      if (pathname === '/api/citizen/track') {
        const id = (parsed.searchParams.get('id') || '').trim().toUpperCase()
        const row = db.prepare('SELECT tracking_id, type, category, district, mandal, title, status, note, created_at FROM citizens WHERE UPPER(tracking_id)=?').get(id)
        if (!row) return sendJson(res, { error: 'Tracking ID not found' }, 404)
        return sendJson(res, row)
      }

      if (pathname === '/api/weather') {
        const dist = parsed.searchParams.get('district') || 'Hyderabad'
        const coords = DISTRICT_COORDS[dist] || DISTRICT_COORDS.Hyderabad
        const cached = weatherCache.get(dist)
        if (cached && Date.now() - cached.at < 900_000) {
          return sendJson(res, cached.data)
        }
        try {
          const [wRes, aqiRes] = await Promise.all([
            fetch(
              `https://api.open-meteo.com/v1/forecast?latitude=${coords[0]}&longitude=${coords[1]}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=1&timezone=Asia%2FKolkata`,
              { signal: AbortSignal.timeout(4500) }
            ),
            fetch(
              `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${coords[0]}&longitude=${coords[1]}&current=us_aqi,pm2_5,pm10&timezone=Asia%2FKolkata`,
              { signal: AbortSignal.timeout(4500) }
            ).catch(() => null)
          ])
          if (!wRes.ok) throw new Error('Weather unavailable')
          const j = await wRes.json()
          const aq = aqiRes && aqiRes.ok ? await aqiRes.json().catch(() => null) : null
          const aqiVal = aq?.current?.us_aqi ?? null
          const aqiLabel = aqiVal == null ? null : aqiVal <= 50 ? 'Good' : aqiVal <= 100 ? 'Moderate' : aqiVal <= 150 ? 'Sensitive' : aqiVal <= 200 ? 'Unhealthy' : 'Very Unhealthy'
          const data = {
            available: true,
            district: dist,
            tempC: Math.round(j.current.temperature_2m),
            feelsLikeC: Math.round(j.current.apparent_temperature ?? j.current.temperature_2m),
            minC: j.daily?.temperature_2m_min?.[0] != null ? Math.round(j.daily.temperature_2m_min[0]) : null,
            maxC: j.daily?.temperature_2m_max?.[0] != null ? Math.round(j.daily.temperature_2m_max[0]) : null,
            rainChance: j.daily?.precipitation_probability_max?.[0] ?? null,
            humidity: j.current.relative_humidity_2m,
            windKmh: Math.round(j.current.wind_speed_10m),
            code: j.current.weather_code,
            condition: WMO_LABELS[j.current.weather_code] || 'Fair',
            aqi: aqiVal != null ? Math.round(aqiVal) : null,
            aqiLabel,
            pm25: aq?.current?.pm2_5 != null ? Math.round(aq.current.pm2_5) : null,
            updatedAt: new Date().toISOString()
          }
          weatherCache.set(dist, { at: Date.now(), data })
          return sendJson(res, data)
        } catch {
          return sendJson(res, { available: false, district: dist, note: 'Live weather requires outbound internet access.' })
        }
      }

      // Auth & Admin GET APIs
      if (pathname === '/api/auth/me') {
        const user = getAuthUser(req)
        if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
        return sendJson(res, {
          user: { id: user.id, username: user.username, name: user.name, email: user.email, role: user.role, roleLabel: ROLE_LABELS[user.role], district: user.district, permissions: ROLE_PERMS[user.role] || [] }
        })
      }

      if (pathname === '/api/admin/state' || pathname === '/api/reporter/state') {
        const user = getAuthUser(req)
        if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
        const now = Date.now()
        const today = new Date().toISOString().slice(0, 10)
        const todayStat = db.prepare('SELECT views, unique_visitors FROM daily_stats WHERE date=?').get(today) || { views: 0, unique_visitors: 0 }
        const statsHistory = db.prepare('SELECT date, views, unique_visitors FROM daily_stats ORDER BY date DESC LIMIT 14').all().reverse()
        const posts = db.prepare('SELECT * FROM articles ORDER BY created_at DESC').all().map(formatArticleRow)
        const categories = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all()
        const districts = db.prepare('SELECT * FROM districts ORDER BY sort_order ASC').all()
        const settings = getAllSettings()
        const epapers = db.prepare('SELECT * FROM epapers ORDER BY date DESC, updated_at DESC').all().map(formatEpaperRow)
        const programs = db.prepare('SELECT * FROM broadcast_programs ORDER BY sort_order ASC, start_time ASC').all()
        const broadcastUpdates = db.prepare('SELECT * FROM broadcast_updates ORDER BY created_at DESC LIMIT 50').all()
        const liveChat = db.prepare('SELECT * FROM live_chat ORDER BY created_at DESC LIMIT 80').all()
        const citizens = db.prepare('SELECT * FROM citizens ORDER BY created_at DESC').all()
        const comments = db.prepare(`
          SELECT c.*, a.en_title as article_title FROM comments c
          LEFT JOIN articles a ON a.id = c.article_id ORDER BY c.created_at DESC LIMIT 150
        `).all()
        const errorReports = db.prepare(`
          SELECT e.*, a.en_title as article_title FROM error_reports e
          LEFT JOIN articles a ON a.id = e.article_id ORDER BY e.created_at DESC LIMIT 100
        `).all()
        const polls = db.prepare('SELECT * FROM polls ORDER BY created_at DESC').all()
          .map(p => ({ id: p.id, questionEn: p.question_en, questionTe: p.question_te, questionHi: p.question_hi, options: safeParse(p.options_json, []), active: !!p.active }))
        const promises = db.prepare('SELECT * FROM promises').all()
          .map(p => ({ id: p.id, titleEn: p.title_en, titleTe: p.title_te, district: p.district, announcedDate: p.announced_date, budget: p.budget, progress: p.progress, status: p.status, officialResponse: p.official_response }))
        const factChecks = db.prepare('SELECT * FROM fact_checks ORDER BY date DESC').all()
          .map(f => ({ id: f.id, claimEn: f.claim_en, claimTe: f.claim_te, claimHi: f.claim_hi, verdict: f.verdict, summaryEn: f.summary_en, summaryTe: f.summary_te, source: f.source, date: f.date }))
        const ads = db.prepare('SELECT * FROM ads ORDER BY created_at DESC').all()
        const subscribers = db.prepare('SELECT * FROM subscribers ORDER BY created_at DESC LIMIT 200').all()
        const media = db.prepare('SELECT * FROM media ORDER BY created_at DESC LIMIT 200').all()
        const mediaEdits = db.prepare('SELECT * FROM media_edits ORDER BY created_at DESC LIMIT 100').all()
        const assignments = db.prepare('SELECT * FROM assignments ORDER BY created_at DESC LIMIT 100').all()
        const notifications = db.prepare('SELECT * FROM editorial_notifications ORDER BY created_at DESC LIMIT 40').all()
        const aiUsageRows = db.prepare('SELECT * FROM ai_usage ORDER BY created_at DESC LIMIT 50').all()
        const aiUsageTotal = db.prepare('SELECT COUNT(*) as c FROM ai_usage').get().c
        const users = db.prepare('SELECT id, username, name, email, role, district, avatar, bio, active, created_at FROM users ORDER BY created_at ASC').all()
          .map(u => ({ ...u, roleLabel: ROLE_LABELS[u.role] || u.role }))
        const logs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200').all()

        const totalViewsAllTime = posts.reduce((n, p) => n + (p.views || 0), 0)
        const kpis = {
          totalArticles: posts.filter(p => p.status === 'published').length,
          draftArticles: posts.filter(p => p.status === 'draft').length,
          reviewArticles: posts.filter(p => p.status === 'review').length,
          scheduledArticles: posts.filter(p => p.status === 'scheduled' || (p.publishAt && p.publishAt > now)).length,
          breakingCount: posts.filter(p => p.status === 'published' && p.breaking).length,
          totalViewsAllTime,
          todayViews: todayStat.views,
          todayVisitors: todayStat.unique_visitors,
          liveReaders: getLiveReadersCount(),
          pendingCitizens: citizens.filter(c => c.status !== 'Resolved' && c.status !== 'Rejected').length,
          pendingComments: comments.filter(c => c.status === 'pending').length,
          pendingErrors: errorReports.filter(e => e.status === 'pending').length,
          subscribers: subscribers.length,
          totalEpapers: epapers.length,
          totalUsers: users.length,
          activeAds: ads.filter(a => a.active).length,
          aiUsageTotal,
          openAssignments: assignments.filter(a => a.status !== 'completed').length,
          districtsCovered: new Set(posts.filter(p => p.status === 'published').map(p => p.district)).size
        }

        const aiStatus = {
          translateConfigured: !!env.TRANSLATE_KEY,
          geminiConfigured: !!env.GEMINI_API_KEY,
          mistralConfigured: !!env.MISTRAL_API_KEY,
          mistralModel: env.MISTRAL_MODEL || 'mistral-small-latest'
        }

        return sendJson(res, {
          user: { id: user.id, username: user.username, name: user.name, role: user.role, roleLabel: ROLE_LABELS[user.role], district: user.district, permissions: ROLE_PERMS[user.role] || [] },
          roles: ROLES.map(r => ({ id: r, label: ROLE_LABELS[r] })),
          kpis,
          statsHistory,
          posts,
          categories,
          districts,
          settings,
          epapers,
          programs,
          broadcastUpdates,
          liveChat,
          citizens,
          comments,
          errorReports,
          polls,
          promises,
          factChecks,
          ads,
          subscribers,
          media,
          mediaEdits,
          assignments,
          notifications,
          aiUsage: aiUsageRows,
          users: hasPerm(user, 'users:read') || hasPerm(user, 'assignments') || hasPerm(user, '*') ? users : [],
          logs: hasPerm(user, 'logs') || hasPerm(user, '*') ? logs : [],
          aiStatus
        })
      }

      // V4 Hyperlocal, Public Issues, Reader Prefs, HR, CRM, Teleprompter, Automations & Performance
      if (handleV4Get({ req, res, pathname, parsed, db, sendJson, getAuthUser, hasPerm }) !== false) {
        return
      }

      // V3 ID Cards, QR Verification, Audio Stats, /api/v1/* & System Health
      if (handleV3Get({ req, res, pathname, parsed, db, sendJson, getAuthUser, getLiveReadersCount, sseCount: sseClients.size }) !== false) {
        return
      }

      // Dynamic RSS, Org Pages, Author Profiles, Verified Tracker & Central Inbox GET routes
      if (handleDynamicGet({ req, res, pathname, parsed, db, sendJson, sendXml, getOrigin, getAuthUser }) !== false) {
        return
      }

      if (pathname === '/api/admin/backup') {
        const user = getAuthUser(req)
        if (!hasPerm(user, '*') && !hasPerm(user, 'logs')) return sendJson(res, { error: 'Forbidden' }, 403)
        const format = parsed.searchParams.get('format') || 'json'
        if (format === 'sqlite') {
          const stamp = new Date().toISOString().slice(0, 10)
          const tmpSnap = path.join(os.tmpdir(), `te_backup_${Date.now()}.db`)
          try {
            db.exec(`VACUUM INTO '${tmpSnap.replace(/'/g, "''")}'`)
            const buf = fs.readFileSync(tmpSnap)
            res.writeHead(200, {
              'Content-Type': 'application/octet-stream',
              'Content-Length': String(buf.length),
              'Content-Disposition': `attachment; filename="telangana-echo-${stamp}.db"`
            })
            return res.end(buf)
          } finally {
            try { if (fs.existsSync(tmpSnap)) fs.unlinkSync(tmpSnap) } catch {}
          }
        }
        const data = exportFullJsonBackup()
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="telangana-echo-backup-${new Date().toISOString().slice(0, 10)}.json"`
        })
        return res.end(JSON.stringify(data, null, 2))
      }

      return sendJson(res, { error: 'API endpoint not found' }, 404)
    }

    // ===============================================================
    // POST ROUTES (JSON only)
    // ===============================================================
    if (req.method !== 'POST') return sendJson(res, { error: 'Method not allowed' }, 405)
    if (!(req.headers['content-type'] || '').startsWith('application/json')) {
      return sendJson(res, { error: 'Expected application/json' }, 415)
    }
    const body = await readBody(req, pathname === '/api/admin/upload' ? 85_000_000 : 8_000_000)

    // V4 Hyperlocal, Reader Prefs, HR, CRM, Teleprompter & Automations POST routes
    if (handleV4Post({ req, res, pathname, body, db, ip, sendJson, getAuthUser, hasPerm }) !== false) {
      return
    }

    // V3 ID Cards, Public Echo AI & Audio Play tracking POST routes
    if ((await handleV3Post({ req, res, pathname, body, db, ip, sendJson, checkRate, getAuthUser, hasPerm })) !== false) {
      return
    }

    // Dynamic Org / Policies / Grievance / Central Inbox POST routes
    if (handleDynamicPost({ req, res, pathname, body, db, ip, sendJson, checkRate, getAuthUser, hasPerm }) !== false) {
      return
    }

    // Public engagement APIs
    if (pathname === '/api/view') {
      if (body.id) {
        db.prepare('UPDATE articles SET views = views + 1 WHERE id=?').run(String(body.id))
      }
      const vid = body.vid ? String(body.vid).slice(0, 64) : ''
      const isNew = vid && !liveReaders.has(vid)
      if (vid) liveReaders.set(vid, Date.now())
      incrementDailyStat(isNew)
      const row = body.id ? db.prepare('SELECT views FROM articles WHERE id=?').get(String(body.id)) : null
      return sendJson(res, { ok: true, views: row?.views || 0 })
    }

    if (pathname === '/api/react' || pathname === '/api/like') {
      if (!checkRate(`react:${ip}`, 40, 60_000)) return sendJson(res, { error: 'Too many requests' }, 429)
      const id = String(body.id || '')
      const type = ['like', 'insightful', 'support', 'concern'].includes(body.type) ? body.type : 'like'
      const row = db.prepare('SELECT likes, reactions_json FROM articles WHERE id=?').get(id)
      if (!row) return sendJson(res, { error: 'Article not found' }, 404)
      const reactions = safeParse(row.reactions_json, { like: 0, insightful: 0, support: 0, concern: 0 })
      reactions[type] = (reactions[type] || 0) + 1
      const likes = type === 'like' ? (row.likes || 0) + 1 : (row.likes || 0)
      db.prepare('UPDATE articles SET likes=?, reactions_json=? WHERE id=?').run(likes, JSON.stringify(reactions), id)
      return sendJson(res, { ok: true, likes, reactions })
    }

    if (pathname === '/api/comments') {
      if (!checkRate(`comment:${ip}`, 10, 60_000)) return sendJson(res, { error: 'Please wait before posting again.' }, 429)
      const articleId = String(body.articleId || '')
      const name = String(body.name || '').trim().slice(0, 80)
      const commentBody = String(body.body || '').trim().slice(0, 1500)
      const contact = String(body.contact || '').trim().slice(0, 120)
      if (!articleId || !name || commentBody.length < 3) return sendJson(res, { error: 'Name and comment are required.' }, 400)
      const art = db.prepare('SELECT id, allow_comments FROM articles WHERE id=?').get(articleId)
      if (!art) return sendJson(res, { error: 'Article not found' }, 404)
      if (!art.allow_comments) return sendJson(res, { error: 'Comments are disabled for this article.' }, 403)
      const id = randomUUID()
      db.prepare('INSERT INTO comments (id, article_id, name, contact, body, status, created_at) VALUES (?,?,?,?,?,?,?)')
        .run(id, articleId, name, contact, commentBody, 'pending', Date.now())
      return sendJson(res, { ok: true, message: 'Comment submitted and awaiting editorial moderation.' })
    }

    if (pathname === '/api/error-report') {
      if (!checkRate(`err:${ip}`, 8, 60_000)) return sendJson(res, { error: 'Rate limit exceeded' }, 429)
      const reason = String(body.reason || 'Factual error').trim().slice(0, 100)
      const details = String(body.details || '').trim().slice(0, 1500)
      if (!details) return sendJson(res, { error: 'Please describe the issue.' }, 400)
      const id = randomUUID()
      db.prepare('INSERT INTO error_reports (id, article_id, reporter_name, email, reason, details, status, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .run(id, body.articleId || null, String(body.name || 'Anonymous').slice(0, 80), String(body.email || '').slice(0, 120), reason, details, 'pending', Date.now())
      return sendJson(res, { ok: true, id })
    }

    if (pathname === '/api/poll/vote') {
      if (!checkRate(`poll:${ip}`, 15, 60_000)) return sendJson(res, { error: 'Too many votes' }, 429)
      const p = db.prepare('SELECT * FROM polls WHERE id=? AND active=1').get(String(body.pollId || ''))
      if (!p) return sendJson(res, { error: 'Poll not found' }, 404)
      const opts = safeParse(p.options_json, [])
      const target = opts.find(o => o.id === body.optionId)
      if (!target) return sendJson(res, { error: 'Option not found' }, 404)
      target.votes = (target.votes || 0) + 1
      db.prepare('UPDATE polls SET options_json=? WHERE id=?').run(JSON.stringify(opts), p.id)
      return sendJson(res, { id: p.id, questionEn: p.question_en, questionTe: p.question_te, options: opts, active: true })
    }

    if (pathname === '/api/upload-public') {
      if (!checkRate(`pubup:${ip}`, 8, 300_000)) return sendJson(res, { error: 'Too many uploads. Please wait.' }, 429)
      const dataUrl = String(body.dataUrl || '')
      const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/)
      if (!m) return sendJson(res, { error: 'Only PNG, JPEG, or WEBP images are allowed.' }, 400)
      const buf = Buffer.from(m[2], 'base64')
      if (buf.length > 4_000_000) return sendJson(res, { error: 'Image must be 4 MB or smaller.' }, 400)
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1]
      const fname = `citizen-${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`
      fs.writeFileSync(path.join('uploads', fname), buf)
      db.prepare('INSERT INTO media (id, filename, url, mime, size, alt_text, uploaded_by, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .run(randomUUID(), fname, `/uploads/${fname}`, `image/${m[1]}`, buf.length, 'Citizen submission attachment', 'public', Date.now())
      return sendJson(res, { url: `/uploads/${fname}` })
    }

    if (pathname === '/api/citizen/submit') {
      if (!checkRate(`cit:${ip}`, 10, 300_000)) return sendJson(res, { error: 'Please wait before submitting again.' }, 429)
      const title = String(body.title || '').trim().slice(0, 180)
      const description = String(body.description || '').trim().slice(0, 3000)
      if (!title || !description) return sendJson(res, { error: 'Headline/title and description are required.' }, 400)
      const count = db.prepare('SELECT COUNT(*) as c FROM citizens').get().c
      const trackingId = `TE-${new Date().getFullYear()}-${String(1001 + count).padStart(4, '0')}`
      const anon = !!body.anonymous
      const name = anon ? 'Anonymous Source' : (String(body.name || 'Anonymous Citizen').trim().slice(0, 80) || 'Anonymous Citizen')
      const contact = anon ? '' : String(body.contact || '').trim().slice(0, 120)
      const mediaArr = Array.isArray(body.media) ? body.media.filter(u => /^(\/uploads\/|https:\/\/)/.test(String(u))).slice(0, 5) : []
      db.prepare(`
        INSERT INTO citizens (id, tracking_id, type, category, district, mandal, title, description, media_json, name, contact, anonymous, status, note, created_at)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `).run(
        trackingId, trackingId, String(body.type || 'problem').slice(0, 40),
        String(body.category || 'Public problem').slice(0, 80),
        String(body.district || 'Hyderabad').slice(0, 80),
        String(body.mandal || '').slice(0, 80),
        title, description, JSON.stringify(mediaArr), name, contact, anon ? 1 : 0,
        'Under Review', 'Received into editorial review queue.', Date.now()
      )
      return sendJson(res, { ok: true, id: trackingId, tracking_id: trackingId, status: 'Under Review' })
    }

    if (pathname === '/api/live/chat') {
      if (!checkRate(`chat:${ip}`, 10, 60_000)) return sendJson(res, { error: 'Please slow down.' }, 429)
      const settings = getAllSettings()
      if (!settings.liveChatEnabled) return sendJson(res, { error: 'Live discussion is currently paused.' }, 403)
      const name = String(body.name || '').trim().slice(0, 50)
      const message = String(body.message || '').trim().slice(0, 400)
      if (!name || !message) return sendJson(res, { error: 'Name and message required.' }, 400)
      const id = randomUUID()
      db.prepare('INSERT INTO live_chat (id, name, message, status, created_at) VALUES (?,?,?,?,?)')
        .run(id, name, message, 'pending', Date.now())
      return sendJson(res, { ok: true, message: 'Message sent to moderator queue.' })
    }

    if (pathname === '/api/subscribe') {
      const email = String(body.email || '').trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, { error: 'Valid email required' }, 400)
      db.prepare('INSERT OR IGNORE INTO subscribers (id, email, district, lang, created_at) VALUES (?,?,?,?,?)')
        .run(randomUUID(), email, String(body.district || 'All'), String(body.lang || 'en'), Date.now())
      const count = db.prepare('SELECT COUNT(*) as c FROM subscribers').get().c
      return sendJson(res, { ok: true, count })
    }

    if (pathname === '/api/ad/event') {
      const id = String(body.id || '')
      if (body.type === 'click') db.prepare('UPDATE ads SET clicks = clicks + 1 WHERE id=?').run(id)
      else db.prepare('UPDATE ads SET impressions = impressions + 1 WHERE id=?').run(id)
      return sendJson(res, { ok: true })
    }

    // ===============================================================
    // AUTHENTICATION APIs
    // ===============================================================
    if (pathname === '/api/auth/login' || pathname === '/api/login' || pathname === '/api/reporter/login') {
      if (!checkRate(`login:${ip}`, 10, 600_000)) {
        return sendJson(res, { error: 'Too many login attempts. Try again in 10 minutes.' }, 429)
      }
      const isLegacyReporter = pathname === '/api/reporter/login'
      const username = String(body.username || (isLegacyReporter ? 'reporter' : 'admin')).trim().toLowerCase()
      const password = String(body.password || '')

      const user = db.prepare('SELECT * FROM users WHERE LOWER(username)=? AND active=1').get(username)
      const valid = user && verifyPassword(password, user.password_hash)
      if (!valid) {
        logAudit({ name: username }, 'login_failed', `Failed sign-in attempt (${username})`, ip)
        return sendJson(res, { error: 'Invalid username or password' }, 401)
      }

      const token = randomBytes(32).toString('hex')
      const now = Date.now()
      const exp = now + 12 * 3600_000
      db.prepare('INSERT INTO sessions (token, user_id, role, created_at, expires_at) VALUES (?,?,?,?,?)')
        .run(token, user.id, user.role, now, exp)
      logAudit(user, 'login_success', `${ROLE_LABELS[user.role]} signed in`, ip)
      const cookie = `te_session=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${12 * 3600}${env.SECURE_COOKIE ? '; Secure' : ''}`
      return sendJson(
        res,
        { ok: true, user: { id: user.id, username: user.username, name: user.name, role: user.role, roleLabel: ROLE_LABELS[user.role], permissions: ROLE_PERMS[user.role] || [] } },
        200,
        { 'Set-Cookie': cookie }
      )
    }

    if (pathname === '/api/auth/logout' || pathname === '/api/logout') {
      const token = parseCookies(req).te_session
      if (token) db.prepare('DELETE FROM sessions WHERE token=?').run(token)
      return sendJson(res, { ok: true }, 200, { 'Set-Cookie': 'te_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' })
    }

    // ===============================================================
    // PROTECTED ADMIN / NEWSROOM APIs
    // ===============================================================
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)

    // Media Upload (Images & Videos — Cloudinary CDN if configured, local uploads/ fallback)
    if (pathname === '/api/admin/upload') {
      if (!hasPerm(user, 'media') && !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403)
      let parsedMedia
      try {
        parsedMedia = parseDataUrlMedia(body.dataUrl)
      } catch (err) {
        return sendJson(res, { error: err.message }, err.status || 400)
      }
      const { buffer, mime, ext, resourceType } = parsedMedia
      const id = randomUUID()
      const origName = String(body.filename || `upload.${ext}`).slice(0, 120)
      const altText = String(body.alt || origName).slice(0, 160)

      if (isCloudinaryConfigured()) {
        try {
          const uploaded = await uploadToCloudinary(buffer, { mime, filename: origName, resourceType })
          const storedName = uploaded.publicId ? uploaded.publicId.split('/').pop() : origName
          db.prepare('INSERT INTO media (id, filename, url, mime, size, alt_text, uploaded_by, provider, public_id, resource_type, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
            .run(id, storedName, uploaded.url, mime, uploaded.bytes, altText, user.name, 'cloudinary', uploaded.publicId, uploaded.resourceType, Date.now())
          logAudit(user, 'media_upload_cloudinary', `${uploaded.resourceType}:${uploaded.publicId}`, ip)
          return sendJson(res, {
            id, url: uploaded.url, filename: storedName,
            provider: 'cloudinary', publicId: uploaded.publicId, resourceType: uploaded.resourceType
          })
        } catch (err) {
          return sendJson(res, { error: `Cloudinary upload failed: ${err.message}` }, 502)
        }
      }

      const fname = `${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`
      fs.writeFileSync(path.join('uploads', fname), buffer)
      const url = `/uploads/${fname}`
      db.prepare('INSERT INTO media (id, filename, url, mime, size, alt_text, uploaded_by, provider, public_id, resource_type, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, fname, url, mime, buffer.length, altText, user.name, 'local', '', resourceType, Date.now())
      logAudit(user, 'media_upload', `${resourceType}:${fname}`, ip)
      return sendJson(res, { id, url, filename: fname, provider: 'local', publicId: '', resourceType })
    }

    if (pathname === '/api/admin/media/delete') {
      if (!hasPerm(user, 'media') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      const row = db.prepare('SELECT * FROM media WHERE id=?').get(String(body.id || ''))
      if (row) {
        const resDel = await cleanupMediaAsset(db, { mediaRow: row })
        logAudit(user, 'media_delete', `${row.provider || 'local'}:${row.public_id || row.filename}`, ip)
        return sendJson(res, { ok: true, cleanup: resDel })
      }
      return sendJson(res, { ok: true })
    }

    // Article Save / Publish / Review Workflow
    if (pathname === '/api/admin/post/save') {
      if (!hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403)
      const canPublish = hasPerm(user, 'articles:publish')
      const en = Array.isArray(body.en) ? [String(body.en[0] || ''), String(body.en[1] || '')] : ['', '']
      const te = Array.isArray(body.te) ? [String(body.te[0] || ''), String(body.te[1] || '')] : ['', '']
      const hi = Array.isArray(body.hi) ? [String(body.hi[0] || ''), String(body.hi[1] || '')] : ['', '']
      let status = ['draft', 'review', 'scheduled', 'published', 'trashed'].includes(body.status) ? body.status : (body.live ? 'published' : 'draft')
      if (status === 'published' && !canPublish) status = 'review'
      if (status === 'published' && !(en[0].trim() || te[0].trim() || hi[0].trim())) {
        return sendJson(res, { error: 'At least one language headline is required to publish.' }, 400)
      }
      const img = String(body.img || '0').trim()
      if (!/^([0-3]|https?:\/\/.+|\/uploads\/.+|\/assets\/.+)$/.test(img)) {
        return sendJson(res, { error: 'Cover must be 0-3, an image URL, or an uploaded image path.' }, 400)
      }
      const catSlug = String(body.catSlug || 'telangana')
      const existing = body.id ? db.prepare('SELECT * FROM articles WHERE id=?').get(String(body.id)) : null
      const now = Date.now()
      const id = existing ? existing.id : randomUUID()
      let slug = slugify(body.slug || en[0] || te[0] || hi[0], `story-${id.slice(0, 6)}`)
      const clash = db.prepare('SELECT id FROM articles WHERE slug=? AND id!=?').get(slug, id)
      if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`

      const revisions = existing
        ? [{ at: now, by: user.name, enTitle: existing.en_title, teTitle: existing.te_title, hiTitle: existing.hi_title }, ...safeParse(existing.revisions_json, [])].slice(0, 15)
        : []
      const corrections = Array.isArray(body.corrections) ? body.corrections : (existing ? safeParse(existing.corrections_json, []) : [])
      const sources = Array.isArray(body.sources) ? body.sources : (existing ? safeParse(existing.sources_json, []) : [])
      const gallery = Array.isArray(body.gallery) ? body.gallery.filter(Boolean).slice(0, 12) : (existing ? safeParse(existing.gallery_json, []) : [])

      const imgPublicId = String(body.imgPublicId ?? existing?.img_public_id ?? '').trim()
      const videoUrl = String(body.videoUrl ?? existing?.video_url ?? '').trim()
      const videoPublicId = String(body.videoPublicId ?? existing?.video_public_id ?? '').trim()
      const clearNote = status === 'review' || status === 'published'
      const nextEditorNote = clearNote ? '' : String(existing?.editor_note || '')

      if (existing) {
        db.prepare(`
          UPDATE articles SET
            slug=?, cat_slug=?, district=?, mandal=?, village=?, location=?,
            img=?, img_public_id=?, img_credit=?, gallery_json=?, video_url=?, video_public_id=?,
            en_title=?, en_sub=?, en_body=?, te_title=?, te_sub=?, te_body=?, hi_title=?, hi_sub=?, hi_body=?,
            sources_json=?, corrections_json=?, seo_title=?, seo_desc=?, status=?,
            featured=?, breaking=?, is_ground_report=?, is_investigation=?, is_editor_pick=?,
            is_video=?, is_short=?, is_photo=?, allow_comments=?, position=?,
            author_name=?, author_photo=?, publish_at=?, expires_at=?, editor_note=?, updated_at=?, demo=0, revisions_json=?
          WHERE id=?
        `).run(
          slug, catSlug, String(body.district || 'Hyderabad'), String(body.mandal || ''), String(body.village || ''), String(body.location || body.district || 'Hyderabad'),
          img, imgPublicId, String(body.imgCredit || ''), JSON.stringify(gallery), videoUrl, videoPublicId,
          en[0], String(body.enSub || ''), en[1], te[0], String(body.teSub || ''), te[1], hi[0], String(body.hiSub || ''), hi[1],
          JSON.stringify(sources), JSON.stringify(corrections), String(body.seoTitle || ''), String(body.seoDescription || ''), status,
          body.featured ? 1 : 0, body.breaking ? 1 : 0, body.isGroundReport ? 1 : 0, body.isInvestigation ? 1 : 0, body.isEditorPick ? 1 : 0,
          (body.isVideo || videoUrl) ? 1 : 0, body.isShort ? 1 : 0, body.isPhoto ? 1 : 0, body.allowComments === false ? 0 : 1, Number(body.position || 0),
          String(body.author || user.name), String(body.authorPhoto || ''), body.publishAt ? Number(body.publishAt) : null, body.expiresAt ? Number(body.expiresAt) : null,
          nextEditorNote, now, JSON.stringify(revisions), id
        )
      } else {
        db.prepare(`
          INSERT INTO articles (
            id, slug, cat_slug, district, mandal, village, location, img, img_public_id, img_credit, gallery_json, video_url, video_public_id,
            en_title, en_sub, en_body, te_title, te_sub, te_body, hi_title, hi_sub, hi_body,
            sources_json, corrections_json, seo_title, seo_desc, status,
            featured, breaking, is_ground_report, is_investigation, is_editor_pick,
            is_video, is_short, is_photo, allow_comments, position,
            author_id, author_name, author_photo, publish_at, expires_at, created_at, updated_at, demo, revisions_json
          ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?)
        `).run(
          id, slug, catSlug, String(body.district || 'Hyderabad'), String(body.mandal || ''), String(body.village || ''), String(body.location || body.district || 'Hyderabad'),
          img, imgPublicId, String(body.imgCredit || ''), JSON.stringify(gallery), videoUrl, videoPublicId,
          en[0], String(body.enSub || ''), en[1], te[0], String(body.teSub || ''), te[1], hi[0], String(body.hiSub || ''), hi[1],
          JSON.stringify(sources), JSON.stringify(corrections), String(body.seoTitle || ''), String(body.seoDescription || ''), status,
          body.featured ? 1 : 0, body.breaking ? 1 : 0, body.isGroundReport ? 1 : 0, body.isInvestigation ? 1 : 0, body.isEditorPick ? 1 : 0,
          (body.isVideo || videoUrl) ? 1 : 0, body.isShort ? 1 : 0, body.isPhoto ? 1 : 0, body.allowComments === false ? 0 : 1, Number(body.position || 0),
          user.id, String(body.author || user.name), String(body.authorPhoto || ''), body.publishAt ? Number(body.publishAt) : null, body.expiresAt ? Number(body.expiresAt) : null,
          now, now, JSON.stringify(revisions)
        )
      }
      logAudit(user, existing ? 'article_update' : 'article_create', `${en[0] || te[0] || hi[0]} [${status}]`, ip)
      if (status === 'review') {
        db.prepare('INSERT INTO editorial_notifications (id, user_id, title, body, link, is_read, created_at) VALUES (?,?,?,?,?,0,?)')
          .run(randomUUID(), '', `Story Submitted: ${(en[0] || te[0] || hi[0]).slice(0, 60)}`, `By ${user.name} (${String(body.district || 'Hyderabad')})`, '/admin', now)
      }
      if (status === 'published' && body.breaking) {
        broadcastEvent('breaking', { id, slug, en: en[0], te: te[0], hi: hi[0] })
      }
      broadcastEvent('newsroom_update', { type: 'article', id, status, title: en[0] || te[0] || hi[0], district: String(body.district || 'Hyderabad'), by: user.name })
      const saved = formatArticleRow(db.prepare('SELECT * FROM articles WHERE id=?').get(id))
      return sendJson(res, saved)
    }

    // Editorial Review Action (Approve / Publish / Request Changes / Reject)
    if (pathname === '/api/admin/post/review') {
      if (!hasPerm(user, 'articles:publish')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = String(body.id || '')
      const action = String(body.action || '')
      const note = String(body.note || '').trim().slice(0, 1000)
      const row = db.prepare('SELECT * FROM articles WHERE id=?').get(id)
      if (!row) return sendJson(res, { error: 'Article not found' }, 404)
      if ((action === 'request_changes' || action === 'reject') && !note) {
        return sendJson(res, { error: 'Please explain what changes are required.' }, 400)
      }
      const now = Date.now()
      let nextStatus = row.status
      let notifTitle = ''
      if (action === 'approve' || action === 'publish') {
        nextStatus = 'published'
        notifTitle = `Published: ${(row.en_title || row.te_title || row.hi_title).slice(0, 60)}`
      } else if (action === 'request_changes') {
        nextStatus = 'draft'
        notifTitle = `Changes Requested: ${(row.en_title || row.te_title || row.hi_title).slice(0, 50)}`
      } else if (action === 'reject') {
        nextStatus = 'trashed'
        notifTitle = `Rejected: ${(row.en_title || row.te_title || row.hi_title).slice(0, 55)}`
      } else {
        return sendJson(res, { error: 'Invalid review action' }, 400)
      }
      db.prepare('UPDATE articles SET status=?, editor_note=?, reviewed_by=?, updated_at=? WHERE id=?')
        .run(nextStatus, action === 'publish' || action === 'approve' ? '' : note, user.name, now, id)
      db.prepare('INSERT INTO editorial_notifications (id, user_id, title, body, link, is_read, created_at) VALUES (?,?,?,?,?,0,?)')
        .run(randomUUID(), row.author_id || '', notifTitle, note || `Reviewed by ${user.name}`, '/reporter', now)
      logAudit(user, `article_${action}`, `${row.en_title || row.te_title || id}${note ? ` — ${note}` : ''}`, ip)
      if (nextStatus === 'published' && row.breaking) {
        broadcastEvent('breaking', { id, slug: row.slug, en: row.en_title, te: row.te_title, hi: row.hi_title })
      }
      broadcastEvent('newsroom_update', { type: 'review', action, id, status: nextStatus, note, by: user.name })
      return sendJson(res, formatArticleRow(db.prepare('SELECT * FROM articles WHERE id=?').get(id)))
    }

    if (pathname === '/api/admin/post/bulk') {
      const ids = Array.isArray(body.ids) ? body.ids.map(String) : (body.id ? [String(body.id)] : [])
      const op = String(body.op || '')
      if (!ids.length) return sendJson(res, { error: 'No articles selected' }, 400)
      if ((op === 'publish' || op === 'unpublish' || op === 'breaking_on' || op === 'breaking_off') && !hasPerm(user, 'articles:publish')) {
        return sendJson(res, { error: 'Forbidden' }, 403)
      }
      if ((op === 'purge' || op === 'trash') && !hasPerm(user, 'articles:delete') && !hasPerm(user, 'articles:publish')) {
        return sendJson(res, { error: 'Forbidden' }, 403)
      }
      const mediaCleanupResults = []
      for (const id of ids) {
        if (op === 'purge') {
          const row = db.prepare('SELECT * FROM articles WHERE id=?').get(id)
          db.prepare('DELETE FROM articles WHERE id=?').run(id)
          if (row) {
            if (row.img || row.img_public_id) {
              mediaCleanupResults.push(await cleanupMediaAsset(db, { url: row.img, publicId: row.img_public_id, resourceType: 'image', excludeArticleId: id }))
            }
            if (row.video_url || row.video_public_id) {
              mediaCleanupResults.push(await cleanupMediaAsset(db, { url: row.video_url, publicId: row.video_public_id, resourceType: 'video', excludeArticleId: id }))
            }
            const gal = safeParse(row.gallery_json, [])
            for (const gUrl of gal) {
              if (gUrl && typeof gUrl === 'string') {
                mediaCleanupResults.push(await cleanupMediaAsset(db, { url: gUrl, resourceType: 'image', excludeArticleId: id }))
              }
            }
          }
        }
        else if (op === 'trash') db.prepare("UPDATE articles SET status='trashed', updated_at=? WHERE id=?").run(Date.now(), id)
        else if (op === 'restore') db.prepare("UPDATE articles SET status='draft', updated_at=? WHERE id=?").run(Date.now(), id)
        else if (op === 'publish') db.prepare("UPDATE articles SET status='published', editor_note='', reviewed_by=?, updated_at=? WHERE id=?").run(user.name, Date.now(), id)
        else if (op === 'unpublish') db.prepare("UPDATE articles SET status='draft', updated_at=? WHERE id=?").run(Date.now(), id)
        else if (op === 'breaking_on') db.prepare('UPDATE articles SET breaking=1, updated_at=? WHERE id=?').run(Date.now(), id)
        else if (op === 'breaking_off') db.prepare('UPDATE articles SET breaking=0, updated_at=? WHERE id=?').run(Date.now(), id)
      }
      logAudit(user, 'article_bulk', `${op} (${ids.length} items)`, ip)
      broadcastEvent('newsroom_update', { type: 'bulk', op, count: ids.length, by: user.name })
      return sendJson(res, { ok: true, mediaDeleted: mediaCleanupResults.filter(x => x?.deleted).length })
    }

    // Categories CRUD & Reorder
    if (pathname === '/api/admin/categories/save') {
      if (!hasPerm(user, 'categories')) return sendJson(res, { error: 'Forbidden' }, 403)
      const slug = slugify(body.slug || body.name_en, 'category')
      const id = body.id || slug
      const existing = db.prepare('SELECT id FROM categories WHERE id=?').get(id)
      if (existing) {
        db.prepare('UPDATE categories SET slug=?, name_en=?, name_te=?, name_hi=?, parent_id=?, sort_order=?, active=?, show_in_nav=? WHERE id=?')
          .run(slug, String(body.name_en || ''), String(body.name_te || ''), String(body.name_hi || ''), body.parent_id || null, Number(body.sort_order || 0), body.active === false ? 0 : 1, body.show_in_nav ? 1 : 0, id)
      } else {
        const maxOrd = db.prepare('SELECT COALESCE(MAX(sort_order),0) as m FROM categories').get().m
        db.prepare('INSERT INTO categories (id, slug, name_en, name_te, name_hi, parent_id, sort_order, active, show_in_nav) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(id, slug, String(body.name_en || ''), String(body.name_te || body.name_en || ''), String(body.name_hi || body.name_en || ''), body.parent_id || null, maxOrd + 1, body.active === false ? 0 : 1, body.show_in_nav ? 1 : 0)
      }
      logAudit(user, 'category_save', slug, ip)
      broadcastEvent('newsroom_update', { type: 'category', slug, by: user.name })
      return sendJson(res, db.prepare('SELECT * FROM categories ORDER BY sort_order').all())
    }

    if (pathname === '/api/admin/categories/reorder') {
      if (!hasPerm(user, 'categories')) return sendJson(res, { error: 'Forbidden' }, 403)
      const order = Array.isArray(body.ids) ? body.ids : []
      const stmt = db.prepare('UPDATE categories SET sort_order=? WHERE id=?')
      order.forEach((id, idx) => stmt.run(idx + 1, String(id)))
      broadcastEvent('newsroom_update', { type: 'category', by: user.name })
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/districts/save') {
      if (!hasPerm(user, 'districts')) return sendJson(res, { error: 'Forbidden' }, 403)
      const slug = slugify(body.slug || body.name_en, 'district')
      const id = body.id || slug
      const existing = db.prepare('SELECT id FROM districts WHERE id=?').get(id)
      if (existing) {
        db.prepare('UPDATE districts SET name_en=?, name_te=?, name_hi=?, active=? WHERE id=?')
          .run(String(body.name_en || ''), String(body.name_te || ''), String(body.name_hi || ''), body.active === false ? 0 : 1, id)
      } else {
        const maxOrd = db.prepare('SELECT COALESCE(MAX(sort_order),0) as m FROM districts').get().m
        db.prepare('INSERT INTO districts (id, slug, name_en, name_te, name_hi, sort_order, active) VALUES (?,?,?,?,?,?,1)')
          .run(id, slug, String(body.name_en || ''), String(body.name_te || ''), String(body.name_hi || ''), maxOrd + 1)
      }
      broadcastEvent('newsroom_update', { type: 'district', slug, by: user.name })
      return sendJson(res, db.prepare('SELECT * FROM districts ORDER BY sort_order').all())
    }

    // Users / Reporters / RBAC CRUD
    if (pathname === '/api/admin/users/save') {
      if (!hasPerm(user, '*')) return sendJson(res, { error: 'Only Super Admin can manage accounts.' }, 403)
      const role = ROLES.includes(body.role) ? body.role : 'reporter'
      const id = body.id || `user-${randomBytes(4).toString('hex')}`
      const existing = db.prepare('SELECT * FROM users WHERE id=?').get(id)
      if (existing) {
        db.prepare('UPDATE users SET name=?, email=?, role=?, district=?, avatar=?, bio=?, active=? WHERE id=?')
          .run(String(body.name || existing.name), String(body.email || ''), role, String(body.district || 'Hyderabad'), String(body.avatar || ''), String(body.bio || ''), body.active === false ? 0 : 1, id)
        if (body.password && String(body.password).length >= 8) {
          db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(hashPassword(body.password), id)
        }
      } else {
        const uname = slugify(body.username || body.name, `user-${randomBytes(2).toString('hex')}`)
        if (!body.password || String(body.password).length < 8) return sendJson(res, { error: 'Password must be at least 8 characters.' }, 400)
        db.prepare('INSERT INTO users (id, username, name, email, role, district, avatar, bio, password_hash, active, created_at) VALUES (?,?,?,?,?,?,?,?,?,1,?)')
          .run(id, uname, String(body.name || uname), String(body.email || ''), role, String(body.district || 'Hyderabad'), String(body.avatar || ''), String(body.bio || ''), hashPassword(body.password), Date.now())
      }
      logAudit(user, 'user_save', `${body.name || body.username} (${role})`, ip)
      broadcastEvent('newsroom_update', { type: 'user', id, by: user.name })
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/users/delete') {
      if (!hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      if (String(body.id) === user.id) return sendJson(res, { error: 'Cannot delete your own account.' }, 400)
      db.prepare('DELETE FROM users WHERE id=?').run(String(body.id || ''))
      logAudit(user, 'user_delete', String(body.id), ip)
      broadcastEvent('newsroom_update', { type: 'user', id: String(body.id || ''), by: user.name })
      return sendJson(res, { ok: true })
    }

    // Settings & Homepage Layout
    if (pathname === '/api/admin/settings') {
      if (!hasPerm(user, 'settings') && !hasPerm(user, 'live')) return sendJson(res, { error: 'Forbidden' }, 403)
      for (const [k, v] of Object.entries(body)) {
        if (k.startsWith('live') && !hasPerm(user, 'live') && !hasPerm(user, '*')) continue
        if (!k.startsWith('live') && !hasPerm(user, 'settings') && !hasPerm(user, '*')) continue
        setSetting(k, v)
      }
      const next = getAllSettings()
      logAudit(user, 'settings_update', Object.keys(body).join(', '), ip)
      if (Object.keys(body).some(k => k.startsWith('live'))) {
        broadcastEvent('live_status', { status: next.liveStatus, title: next.liveTitle, lowerThird: next.liveLowerThird, location: next.liveLocation, reporter: next.liveReporter })
      } else {
        broadcastEvent('newsroom_update', { type: 'settings', by: user.name })
      }
      return sendJson(res, next)
    }

    // Live TV Programs, Updates & Chat Moderation
    if (pathname === '/api/admin/live/program/save') {
      if (!hasPerm(user, 'live')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || randomUUID()
      const existing = db.prepare('SELECT id FROM broadcast_programs WHERE id=?').get(id)
      if (existing) {
        db.prepare('UPDATE broadcast_programs SET title=?, title_te=?, host=?, description=?, category=?, start_time=?, end_time=?, day_of_week=?, is_special=?, status=?, stream_url=?, thumbnail=?, sort_order=? WHERE id=?')
          .run(String(body.title || ''), String(body.title_te || ''), String(body.host || ''), String(body.description || ''), String(body.category || 'bulletin'), String(body.start_time || '09:00'), String(body.end_time || '10:00'), String(body.day_of_week || 'Daily'), body.is_special ? 1 : 0, String(body.status || 'scheduled'), String(body.stream_url || ''), String(body.thumbnail || '0'), Number(body.sort_order || 0), id)
      } else {
        db.prepare('INSERT INTO broadcast_programs (id, title, title_te, host, description, category, start_time, end_time, day_of_week, is_special, status, stream_url, thumbnail, sort_order, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(id, String(body.title || ''), String(body.title_te || ''), String(body.host || ''), String(body.description || ''), String(body.category || 'bulletin'), String(body.start_time || '09:00'), String(body.end_time || '10:00'), String(body.day_of_week || 'Daily'), body.is_special ? 1 : 0, String(body.status || 'scheduled'), String(body.stream_url || ''), String(body.thumbnail || '0'), Number(body.sort_order || 0), Date.now())
      }
      logAudit(user, 'program_save', body.title, ip)
      return sendJson(res, { ok: true, id })
    }

    if (pathname === '/api/admin/live/program/delete') {
      if (!hasPerm(user, 'live')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('DELETE FROM broadcast_programs WHERE id=?').run(String(body.id || ''))
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/live/update-ticker/save') {
      if (!hasPerm(user, 'live')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = randomUUID()
      const textEn = String(body.text_en || '').trim()
      if (!textEn) return sendJson(res, { error: 'Update text required' }, 400)
      db.prepare('INSERT INTO broadcast_updates (id, text_en, text_te, text_hi, location, reporter, is_breaking, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .run(id, textEn, String(body.text_te || ''), String(body.text_hi || ''), String(body.location || 'Hyderabad'), String(body.reporter || user.name), body.is_breaking ? 1 : 0, Date.now())
      broadcastEvent('live_update', { id, text_en: textEn, text_te: body.text_te || '', location: body.location || 'Hyderabad', is_breaking: !!body.is_breaking })
      return sendJson(res, { ok: true, id })
    }

    if (pathname === '/api/admin/live/update-ticker/delete') {
      if (!hasPerm(user, 'live')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('DELETE FROM broadcast_updates WHERE id=?').run(String(body.id || ''))
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/live/chat/moderate') {
      if (!hasPerm(user, 'comments') && !hasPerm(user, 'live:chat') && !hasPerm(user, 'live')) return sendJson(res, { error: 'Forbidden' }, 403)
      const status = ['approved', 'hidden', 'pending'].includes(body.status) ? body.status : 'approved'
      db.prepare('UPDATE live_chat SET status=? WHERE id=?').run(status, String(body.id || ''))
      if (status === 'approved') {
        const msg = db.prepare('SELECT id, name, message, created_at FROM live_chat WHERE id=?').get(String(body.id || ''))
        if (msg) broadcastEvent('live_chat', msg)
      }
      return sendJson(res, { ok: true })
    }

    // E-Paper Studio CRUD
    if (pathname === '/api/admin/epaper/save') {
      if (!hasPerm(user, 'epaper')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = String(body.id || randomUUID())
      const existing = db.prepare('SELECT id FROM epapers WHERE id=?').get(id)
      const now = Date.now()
      const articleIds = Array.isArray(body.articleIds) ? body.articleIds.map(String).slice(0, 80) : []
      const pages = Array.isArray(body.pages) ? body.pages : []
      const ads = Array.isArray(body.ads) ? body.ads : []
      if (existing) {
        db.prepare(`
          UPDATE epapers SET title=?, title_te=?, edition_no=?, vol_no=?, issue_label=?, date=?, district=?, language=?, template=?, paper_size=?, columns=?, accent=?, price=?, editor=?, publisher=?, allow_download=?, pages_json=?, article_ids_json=?, ads_json=?, published=?, updated_at=?
          WHERE id=?
        `).run(
          String(body.title || 'Telangana Echo Daily'), String(body.titleTe || 'తెలంగాణ ఎకో'),
          String(body.editionNo || '1'), String(body.volNo || 'Vol. 1'), String(body.issue || 'Daily Edition'),
          String(body.date || new Date().toISOString().slice(0, 10)), String(body.district || 'All Telangana'),
          ['en', 'te', 'hi'].includes(body.language) ? body.language : 'te',
          String(body.template || 'daily'), String(body.paperSize || 'A3'), Math.max(2, Math.min(6, Number(body.columns) || 3)),
          /^#[0-9a-f]{6}$/i.test(String(body.accent || '')) ? body.accent : '#E50914',
          String(body.price || ''), String(body.editor || 'Editorial Desk'), String(body.publisher || 'Telangana Echo Media'),
          body.allowDownload === false ? 0 : 1, JSON.stringify(pages), JSON.stringify(articleIds), JSON.stringify(ads),
          body.published ? 1 : 0, now, id
        )
      } else {
        db.prepare(`
          INSERT INTO epapers (id, title, title_te, edition_no, vol_no, issue_label, date, district, language, template, paper_size, columns, accent, price, editor, publisher, allow_download, pages_json, article_ids_json, ads_json, published, created_at, updated_at)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        `).run(
          id, String(body.title || 'Telangana Echo Daily'), String(body.titleTe || 'తెలంగాణ ఎకో'),
          String(body.editionNo || '1'), String(body.volNo || 'Vol. 1'), String(body.issue || 'Daily Edition'),
          String(body.date || new Date().toISOString().slice(0, 10)), String(body.district || 'All Telangana'),
          ['en', 'te', 'hi'].includes(body.language) ? body.language : 'te',
          String(body.template || 'daily'), String(body.paperSize || 'A3'), Math.max(2, Math.min(6, Number(body.columns) || 3)),
          /^#[0-9a-f]{6}$/i.test(String(body.accent || '')) ? body.accent : '#E50914',
          String(body.price || ''), String(body.editor || 'Editorial Desk'), String(body.publisher || 'Telangana Echo Media'),
          body.allowDownload === false ? 0 : 1, JSON.stringify(pages), JSON.stringify(articleIds), JSON.stringify(ads),
          body.published ? 1 : 0, now, now
        )
      }
      logAudit(user, body.published ? 'epaper_publish' : 'epaper_save', `${body.title} (${body.date})`, ip)
      broadcastEvent('newsroom_update', { type: 'epaper', id, by: user.name })
      return sendJson(res, formatEpaperRow(db.prepare('SELECT * FROM epapers WHERE id=?').get(id)))
    }

    if (pathname === '/api/admin/epaper/delete') {
      if (!hasPerm(user, 'epaper')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('DELETE FROM epapers WHERE id=?').run(String(body.id || ''))
      logAudit(user, 'epaper_delete', String(body.id), ip)
      broadcastEvent('newsroom_update', { type: 'epaper', id: String(body.id || ''), by: user.name })
      return sendJson(res, { ok: true })
    }

    // Comments & Error Reports Moderation
    if (pathname === '/api/admin/comments/moderate') {
      if (!hasPerm(user, 'comments')) return sendJson(res, { error: 'Forbidden' }, 403)
      const status = ['approved', 'rejected', 'pending', 'flagged'].includes(body.status) ? body.status : 'approved'
      if (body.op === 'delete') db.prepare('DELETE FROM comments WHERE id=?').run(String(body.id || ''))
      else db.prepare('UPDATE comments SET status=? WHERE id=?').run(status, String(body.id || ''))
      logAudit(user, 'comment_moderate', `${body.id} -> ${body.op || status}`, ip)
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/error-reports/update') {
      if (!hasPerm(user, 'comments') && !hasPerm(user, 'articles:publish')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('UPDATE error_reports SET status=?, note=? WHERE id=?')
        .run(String(body.status || 'resolved'), String(body.note || ''), String(body.id || ''))
      return sendJson(res, { ok: true })
    }

    // Citizen Submissions Moderation
    if (pathname === '/api/admin/citizen/update') {
      if (!hasPerm(user, 'citizens') && !hasPerm(user, 'comments')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('UPDATE citizens SET status=?, note=? WHERE id=? OR tracking_id=?')
        .run(String(body.status || 'Under Review'), String(body.note || ''), String(body.id || ''), String(body.id || ''))
      logAudit(user, 'citizen_update', `${body.id} -> ${body.status}`, ip)
      return sendJson(res, { ok: true })
    }

    // Polls, Promises, Fact Checks, Ads
    if (pathname === '/api/admin/poll/save') {
      if (!hasPerm(user, 'polls')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || `poll-${randomBytes(3).toString('hex')}`
      const opts = Array.isArray(body.options) ? body.options : []
      const existing = db.prepare('SELECT id FROM polls WHERE id=?').get(id)
      if (existing) {
        db.prepare('UPDATE polls SET question_en=?, question_te=?, question_hi=?, options_json=?, active=? WHERE id=?')
          .run(String(body.questionEn || ''), String(body.questionTe || ''), String(body.questionHi || ''), JSON.stringify(opts), body.active === false ? 0 : 1, id)
      } else {
        db.prepare('INSERT INTO polls (id, question_en, question_te, question_hi, options_json, active, created_at) VALUES (?,?,?,?,?,?,?)')
          .run(id, String(body.questionEn || ''), String(body.questionTe || ''), String(body.questionHi || ''), JSON.stringify(opts), body.active === false ? 0 : 1, Date.now())
      }
      return sendJson(res, { ok: true, id })
    }

    if (pathname === '/api/admin/poll/delete') {
      if (!hasPerm(user, 'polls')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('DELETE FROM polls WHERE id=?').run(String(body.id || ''))
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/promise/save') {
      if (!hasPerm(user, 'civic')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || `pr-${randomBytes(3).toString('hex')}`
      db.prepare(`
        INSERT INTO promises (id, title_en, title_te, district, announced_date, budget, progress, status, official_response)
        VALUES (?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET title_en=excluded.title_en, title_te=excluded.title_te, district=excluded.district, budget=excluded.budget, progress=excluded.progress, status=excluded.status, official_response=excluded.official_response
      `).run(id, String(body.titleEn || ''), String(body.titleTe || ''), String(body.district || 'Hyderabad'), String(body.announcedDate || new Date().toISOString().slice(0, 10)), String(body.budget || ''), Math.max(0, Math.min(100, Number(body.progress || 0))), String(body.status || 'In Progress'), String(body.officialResponse || ''))
      return sendJson(res, { ok: true, id })
    }

    if (pathname === '/api/admin/factcheck/save') {
      if (!hasPerm(user, 'civic')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || `fc-${randomBytes(3).toString('hex')}`
      db.prepare(`
        INSERT INTO fact_checks (id, claim_en, claim_te, claim_hi, verdict, summary_en, summary_te, source, date)
        VALUES (?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET claim_en=excluded.claim_en, claim_te=excluded.claim_te, claim_hi=excluded.claim_hi, verdict=excluded.verdict, summary_en=excluded.summary_en, summary_te=excluded.summary_te, source=excluded.source
      `).run(id, String(body.claimEn || ''), String(body.claimTe || ''), String(body.claimHi || ''), String(body.verdict || 'Misleading'), String(body.summaryEn || ''), String(body.summaryTe || ''), String(body.source || ''), Date.now())
      return sendJson(res, { ok: true, id })
    }

    if (pathname === '/api/admin/ad/save') {
      if (!hasPerm(user, 'ads')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || `ad-${randomBytes(3).toString('hex')}`
      const existing = db.prepare('SELECT id FROM ads WHERE id=?').get(id)
      if (existing) {
        db.prepare('UPDATE ads SET slot=?, sponsor=?, title=?, image_url=?, target_url=?, district=?, active=? WHERE id=?')
          .run(String(body.slot || 'banner'), String(body.sponsor || ''), String(body.title || ''), String(body.imageUrl || ''), String(body.targetUrl || ''), String(body.district || 'All'), body.active === false ? 0 : 1, id)
      } else {
        db.prepare('INSERT INTO ads (id, slot, sponsor, title, image_url, target_url, district, active, impressions, clicks, created_at) VALUES (?,?,?,?,?,?,?,?,0,0,?)')
          .run(id, String(body.slot || 'banner'), String(body.sponsor || ''), String(body.title || ''), String(body.imageUrl || ''), String(body.targetUrl || ''), String(body.district || 'All'), body.active === false ? 0 : 1, Date.now())
      }
      return sendJson(res, { ok: true, id })
    }

    if (pathname === '/api/admin/ad/delete') {
      if (!hasPerm(user, 'ads')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('DELETE FROM ads WHERE id=?').run(String(body.id || ''))
      return sendJson(res, { ok: true })
    }

    // Reporter Assignments CRUD
    if (pathname === '/api/admin/assignments/save') {
      const canAssign = hasPerm(user, 'assignments') || hasPerm(user, '*')
      if (body.id && !canAssign) {
        // Reporters can update status of their own assigned tasks
        db.prepare('UPDATE assignments SET status=?, updated_at=? WHERE id=?').run(String(body.status || 'in_progress'), Date.now(), String(body.id))
        broadcastEvent('newsroom_update', { type: 'assignment', id: String(body.id), status: String(body.status || 'in_progress'), by: user.name })
        return sendJson(res, { ok: true })
      }
      if (!canAssign) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || randomUUID()
      const now = Date.now()
      const existing = db.prepare('SELECT id FROM assignments WHERE id=?').get(id)
      if (existing) {
        db.prepare('UPDATE assignments SET title=?, topic=?, district=?, mandal=?, village=?, priority=?, deadline=?, instructions=?, expected_media=?, status=?, assigned_to=?, assigned_name=?, updated_at=? WHERE id=?')
          .run(String(body.title || ''), String(body.topic || ''), String(body.district || 'Hyderabad'), String(body.mandal || ''), String(body.village || ''), String(body.priority || 'normal'), String(body.deadline || ''), String(body.instructions || ''), String(body.expected_media || 'Photos'), String(body.status || 'assigned'), String(body.assigned_to || ''), String(body.assigned_name || ''), now, id)
      } else {
        db.prepare('INSERT INTO assignments (id, title, topic, district, mandal, village, priority, deadline, instructions, expected_media, status, assigned_to, assigned_name, created_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(id, String(body.title || ''), String(body.topic || ''), String(body.district || 'Hyderabad'), String(body.mandal || ''), String(body.village || ''), String(body.priority || 'normal'), String(body.deadline || ''), String(body.instructions || ''), String(body.expected_media || 'Photos'), 'assigned', String(body.assigned_to || ''), String(body.assigned_name || ''), user.name, now, now)
        db.prepare('INSERT INTO editorial_notifications (id, user_id, title, body, link, is_read, created_at) VALUES (?,?,?,?,?,0,?)')
          .run(randomUUID(), String(body.assigned_to || ''), `New Assignment: ${String(body.title || '').slice(0, 60)}`, `${body.district || 'Hyderabad'} — Due ${body.deadline || 'ASAP'}`, '/reporter', now)
      }
      logAudit(user, 'assignment_save', String(body.title || id), ip)
      broadcastEvent('newsroom_update', { type: 'assignment', id, by: user.name })
      return sendJson(res, { ok: true, id })
    }

    if (pathname === '/api/admin/assignments/delete') {
      if (!hasPerm(user, 'assignments') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('DELETE FROM assignments WHERE id=?').run(String(body.id || ''))
      broadcastEvent('newsroom_update', { type: 'assignment', id: String(body.id || ''), by: user.name })
      return sendJson(res, { ok: true })
    }

    // Notifications Read
    if (pathname === '/api/admin/notifications/read') {
      if (body.id) db.prepare('UPDATE editorial_notifications SET is_read=1 WHERE id=?').run(String(body.id))
      else db.prepare('UPDATE editorial_notifications SET is_read=1').run()
      return sendJson(res, { ok: true })
    }

    // Save Edited Photo Derivative (preserves original image & logs edit history)
    if (pathname === '/api/admin/media/save-edited') {
      if (!hasPerm(user, 'media') && !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403)
      const dataUrl = String(body.dataUrl || '')
      const m = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/)
      if (!m) return sendJson(res, { error: 'Invalid edited image data.' }, 400)
      const buf = Buffer.from(m[2], 'base64')
      if (buf.length > 8_000_000) return sendJson(res, { error: 'Edited image exceeds 8 MB limit.' }, 400)
      const ext = m[1] === 'jpeg' ? 'jpg' : m[1]
      const fname = `edited-${Date.now()}-${randomBytes(3).toString('hex')}.${ext}`
      fs.writeFileSync(path.join('uploads', fname), buf)
      const editedUrl = `/uploads/${fname}`
      const id = randomUUID()
      db.prepare('INSERT INTO media (id, filename, url, mime, size, alt_text, uploaded_by, created_at) VALUES (?,?,?,?,?,?,?,?)')
        .run(id, fname, editedUrl, `image/${m[1]}`, buf.length, 'Edited derivative', user.name, Date.now())
      db.prepare('INSERT INTO media_edits (id, media_id, original_url, edited_url, ops_summary, edited_by, created_at) VALUES (?,?,?,?,?,?,?)')
        .run(randomUUID(), String(body.mediaId || ''), String(body.originalUrl || ''), editedUrl, String(body.opsSummary || 'Adjusted in Photo Studio').slice(0, 300), user.name, Date.now())
      logAudit(user, 'media_edit', `${fname} (${body.opsSummary || 'edited'})`, ip)
      return sendJson(res, { ok: true, id, url: editedUrl })
    }

    // Local Duplicate Check (works offline, zero API key needed)
    if (pathname === '/api/admin/ai/duplicates') {
      const q = String(body.text || '').toLowerCase()
      const tokens = new Set(q.split(/[^a-z0-9\u0C00-\u0C7F\u0900-\u097F]+/).filter(w => w.length > 3))
      if (!tokens.size) return sendJson(res, { matches: [] })
      const rows = db.prepare("SELECT id, slug, en_title, te_title, district, created_at, status FROM articles WHERE status!='trashed'").all()
      const matches = rows.map(r => {
        const words = `${r.en_title} ${r.te_title}`.toLowerCase().split(/[^a-z0-9\u0C00-\u0C7F\u0900-\u097F]+/).filter(w => w.length > 3)
        let overlap = 0
        for (const w of new Set(words)) if (tokens.has(w)) overlap++
        const score = words.length ? overlap / Math.max(tokens.size, new Set(words).size) : 0
        return { id: r.id, slug: r.slug, title: r.en_title || r.te_title, district: r.district, status: r.status, score: Math.round(score * 100) }
      }).filter(m => m.score >= 25).sort((a, b) => b.score - a.score).slice(0, 6)
      return sendJson(res, { matches })
    }

    // AI & Translation (Echo AI — Mistral primary + Gemini + Google Translate)
    if (pathname === '/api/admin/translate') {
      if (!env.TRANSLATE_KEY) return sendJson(res, { error: 'Set TRANSLATE_KEY in .env to enable Google Cloud Translation.' }, 503)
      const r = await fetch('https://translation.googleapis.com/language/translate/v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': env.TRANSLATE_KEY },
        body: JSON.stringify({ q: body.q, target: body.target || 'te', format: 'text' }),
        signal: AbortSignal.timeout(20_000)
      })
      if (!r.ok) return sendJson(res, { error: 'Google Translation API error' }, 502)
      const j = await r.json()
      return sendJson(res, { translations: j.data.translations.map(t => t.translatedText) })
    }

    if (pathname === '/api/admin/ai') {
      const task = String(body.task || 'headline')
      const text = String(body.text || '').trim().slice(0, 8000)
      const targetLang = body.target === 'te' ? 'Telugu' : body.target === 'hi' ? 'Hindi' : 'English'
      const lang = body.lang === 'te' ? 'Telugu' : body.lang === 'hi' ? 'Hindi' : 'English'
      if (!text) return sendJson(res, { error: 'Enter headline, reporter notes, or article text first.' }, 400)

      const prompts = {
        writer: `Convert these reporter field notes into a clean, structured, neutral ${lang} news article (headline + lead + body paragraphs). Use ONLY facts given; do NOT invent quotes or numbers:\n\n${text}`,
        headline: `Suggest 5 crisp, factual, journalistic ${lang} headlines (no clickbait, no invented facts) for:\n\n${text}`,
        subheadline: `Write 3 informative 1-line subheadlines in ${lang} for:\n\n${text}`,
        summary: `Summarize this article neutrally in 2-3 sentences in ${lang}, using ONLY facts present in the text:\n\n${text}`,
        grammar: `Correct spelling, grammar, and clarity in ${lang} while keeping original meaning and facts unchanged:\n\n${text}`,
        breaking: `Write 1 urgent breaking news flash (max 140 chars) and 1 scrolling ticker line in ${lang} for:\n\n${text}`,
        categories: `Suggest the best 1 primary category, 2 subcategories, and 6 newsroom tags in ${lang} for:\n\n${text}`,
        seo: `Write an SEO Title (max 60 chars), Meta Description (max 155 chars), and 6 keywords in ${lang} for:\n\n${text}`,
        social: `Create tailored social captions (Instagram, Facebook, WhatsApp forward, YouTube description) with 4 hashtags in ${lang} for:\n\n${text}`,
        script: `Draft a 45-second TV news anchor broadcast script (TE LIVE format, neutral tone, no fabricated quotes) in ${lang} based ONLY on:\n\n${text}`,
        interview: `Suggest 7 sharp, fair, journalistic interview questions related to:\n\n${text}`,
        layout: `Suggest an optimal newspaper broadsheet front-page layout (lead placement, column count, sidebar box, photo caption idea) for:\n\n${text}`,
        push: `Write 2 concise mobile push alert notifications (title max 45 chars, body max 90 chars) in ${lang} for:\n\n${text}`,
        digest: `Create a clean morning/evening Daily News Digest briefing in ${lang} from these headlines/notes:\n\n${text}`,
        translate: `Translate the following news text accurately into ${targetLang}, preserving names, dates, numbers, and journalistic tone:\n\n${text}`,
        factcheck: `List specific factual claims (dates, statistics, quotes, official orders) in this text that a Telangana Echo editor should verify before publishing:\n\n${text}`
      }
      const prompt = prompts[task] || prompts.headline
      const sysPrompt = 'You are Echo AI, the editorial assistant for Telangana Echo Media (Telugu, English, Hindi). Never invent news, quotes, statistics, or sources. Always produce neutral journalism ready for human editorial review.'

      if (env.MISTRAL_API_KEY) {
        const model = env.MISTRAL_MODEL || 'mistral-small-latest'
        const r = await fetch('https://api.mistral.ai/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${env.MISTRAL_API_KEY}` },
          body: JSON.stringify({
            model,
            messages: [{ role: 'system', content: sysPrompt }, { role: 'user', content: prompt }],
            temperature: 0.3
          }),
          signal: AbortSignal.timeout(25_000)
        })
        if (!r.ok) return sendJson(res, { error: `Mistral API error (${r.status})` }, 502)
        const j = await r.json()
        const result = j.choices?.[0]?.message?.content || ''
        db.prepare('INSERT INTO ai_usage (id, user_id, user_name, task, provider, model, chars_in, chars_out, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), user.id, user.name, task, 'mistral', model, text.length, result.length, Date.now())
        logAudit(user, 'echo_ai', `${task} (mistral:${model})`, ip)
        return sendJson(res, { result, provider: `Echo AI — Mistral (${model})` })
      }

      if (env.GEMINI_API_KEY) {
        const model = env.GEMINI_MODEL || 'gemini-2.0-flash'
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3 }
          }),
          signal: AbortSignal.timeout(25_000)
        })
        if (!r.ok) return sendJson(res, { error: `Gemini API error (${r.status})` }, 502)
        const j = await r.json()
        const result = j.candidates?.[0]?.content?.parts?.[0]?.text || ''
        db.prepare('INSERT INTO ai_usage (id, user_id, user_name, task, provider, model, chars_in, chars_out, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), user.id, user.name, task, 'gemini', model, text.length, result.length, Date.now())
        logAudit(user, 'echo_ai', `${task} (gemini:${model})`, ip)
        return sendJson(res, { result, provider: `Echo AI — Gemini (${model})` })
      }

      return sendJson(res, {
        error: 'Echo AI is not configured yet. Add MISTRAL_API_KEY (and MISTRAL_MODEL) or GEMINI_API_KEY to .env and restart the server.'
      }, 503)
    }

    // Restore JSON backup
    if (pathname === '/api/admin/restore') {
      if (!hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      if (!body || !Array.isArray(body.articles)) return sendJson(res, { error: 'Invalid backup JSON (expected articles array)' }, 400)
      if (body.settings && typeof body.settings === 'object') {
        for (const [k, v] of Object.entries(body.settings)) setSetting(k, v)
      }
      logAudit(user, 'backup_restore', `Restored settings from backup (${body.articles.length} articles in file)`, ip)
      return sendJson(res, { ok: true, message: 'Settings restored. For full article table restore, replace telangana_echo.db from SQLite backup.' })
    }

    return sendJson(res, { error: 'Unknown API route' }, 404)
  } catch (err) {
    console.error('Server error:', err)
    const status = err.status || 400
    return sendJson(res, { error: status >= 500 ? 'Internal server error' : (err.message || 'Bad request') }, status)
  }
})

const sseHeartbeat = setInterval(() => {
  for (const r of sseClients) {
    if (r.destroyed || r.writableEnded) { sseClients.delete(r); continue }
    try { r.write(': keepalive\n\n') } catch { sseClients.delete(r) }
  }
}, 15_000)
sseHeartbeat.unref?.()

// Prevent Node.js 24 default requestTimeout from killing long-lived SSE sockets
server.requestTimeout = 0
server.keepAliveTimeout = 65_000
server.headersTimeout = 66_000

server.listen(PORT, HOST, () => {
  console.log(`Telangana Echo 8.0 running at http://${HOST}:${PORT}`)
  console.log(`Admin Studio: http://${HOST}:${PORT}/admin`)
  console.log(`Database: ${path.resolve(DB_PATH)}`)
})

function shutdown(sig) {
  console.log(`Received ${sig}, closing Telangana Echo cleanly...`)
  clearInterval(sseHeartbeat)
  for (const r of sseClients) { try { r.end() } catch {} }
  server.close(() => {
    try { db.close() } catch {}
    process.exit(0)
  })
  setTimeout(() => process.exit(0), 3000).unref()
}
process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
