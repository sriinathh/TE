// =====================================================================
// Telangana Echo — Signature Suite Backend
// Implements:
//  - Echo OneClick (One Article -> Multiple Formats Pack)
//  - Echo 48 Hours (Complaint follow-up SLA tracker)
//  - Echo Compare (Before & After public problem photo evidence)
//  - Echo Ask Your Officer (Public Q&A with verified official replies)
//  - Echo Right to Reply (Fair response submission for mentioned parties)
//  - Echo Poster Pack (14 announcement poster templates metadata)
// =====================================================================
import { randomUUID } from 'node:crypto'
import { formatArticleRow, safeParse } from './db.mjs'
import { runEchoAi } from './ai.mjs'

export const POSTER_PACK_TEMPLATES = [
  { id: 'breaking',       name: 'Breaking News',            badge: 'BREAKING NEWS',     color: '#DC2626' },
  { id: 'political',      name: 'Political Announcement',   badge: 'POLITICS',          color: '#0C2D6B' },
  { id: 'complaint',      name: 'Public Complaint',         badge: 'PUBLIC PROBLEM',    color: '#B45309' },
  { id: 'govt-notice',    name: 'Government Notification',  badge: 'OFFICIAL NOTICE',   color: '#071B38' },
  { id: 'missing-person', name: 'Missing Person Alert',     badge: 'MISSING ALERT',     color: '#991B1B' },
  { id: 'election',       name: 'Election Results',         badge: 'ELECTION UPDATE',   color: '#1D4ED8' },
  { id: 'weather',        name: 'Weather Alert',            badge: 'WEATHER ALERT',     color: '#0369A1' },
  { id: 'jobs',           name: 'Job Notification',         badge: 'JOBS & CAREERS',    color: '#059669' },
  { id: 'scholarship',    name: 'Scholarship Announcement', badge: 'SCHOLARSHIP',       color: '#7C3AED' },
  { id: 'greetings',      name: 'Birthday & Festival',      badge: 'GREETINGS',         color: '#C2410C' },
  { id: 'condolence',     name: 'Condolence Notice',        badge: 'TRIBUTE',           color: '#111827' },
  { id: 'sports',         name: 'Sports Results',           badge: 'SPORTS',            color: '#15803D' },
  { id: 'interview',      name: 'Interview Promotion',      badge: 'EXCLUSIVE TALK',    color: '#6B21A8' },
  { id: 'live-broadcast', name: 'Live Broadcast Alert',     badge: 'TE LIVE NOW',       color: '#E50914' }
]

export function initEchoSuiteSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS oneclick_packs (
      id TEXT PRIMARY KEY,
      article_id TEXT NOT NULL,
      pack_json TEXT NOT NULL,
      provider TEXT DEFAULT '',
      created_by TEXT DEFAULT 'System',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_oneclick_art ON oneclick_packs(article_id, created_at DESC);

    CREATE TABLE IF NOT EXISTS echo_compare (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      district TEXT DEFAULT 'Hyderabad',
      mandal TEXT DEFAULT '',
      village TEXT DEFAULT '',
      before_img TEXT DEFAULT '',
      after_img TEXT DEFAULT '',
      before_date TEXT DEFAULT '',
      after_date TEXT DEFAULT '',
      explanation TEXT DEFAULT '',
      status TEXT DEFAULT 'open',
      created_by TEXT DEFAULT 'Newsroom',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS echo_48h_cases (
      id TEXT PRIMARY KEY,
      ref_id TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      district TEXT DEFAULT 'Hyderabad',
      department TEXT DEFAULT '',
      description TEXT DEFAULT '',
      due_at INTEGER NOT NULL,
      status TEXT DEFAULT 'tracking',
      followup_note TEXT DEFAULT '',
      resolved_at INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS echo_officer_qa (
      id TEXT PRIMARY KEY,
      question TEXT NOT NULL,
      asker_name TEXT DEFAULT 'Citizen',
      district TEXT DEFAULT 'Hyderabad',
      department TEXT DEFAULT '',
      official_name TEXT DEFAULT '',
      answer TEXT DEFAULT '',
      status TEXT DEFAULT 'pending',
      created_at INTEGER NOT NULL,
      answered_at INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS echo_right_to_reply (
      id TEXT PRIMARY KEY,
      article_id TEXT DEFAULT '',
      article_url TEXT DEFAULT '',
      respondent_name TEXT NOT NULL,
      organization TEXT DEFAULT '',
      email TEXT DEFAULT '',
      statement TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      editor_note TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );
  `)
}

export async function handleEchoSuiteRequest(ctx) {
  const { req, res, pathname, db, sendJson, getAuthUser, hasPerm, readBody } = ctx
  const method = req.method.toUpperCase()

  // Public: Poster Pack template definitions
  if (method === 'GET' && pathname === '/api/echo/poster-pack') {
    return sendJson(res, { templates: POSTER_PACK_TEMPLATES }), true
  }

  // Public: Echo Compare (Before & After)
  if (method === 'GET' && pathname === '/api/echo/compare') {
    const items = db.prepare('SELECT * FROM echo_compare ORDER BY created_at DESC LIMIT 60').all()
    return sendJson(res, { items }), true
  }

  // Public: Echo 48 Hours tracker
  if (method === 'GET' && pathname === '/api/echo/48hours') {
    const items = db.prepare('SELECT * FROM echo_48h_cases ORDER BY created_at DESC LIMIT 60').all()
    const now = Date.now()
    return sendJson(res, {
      items: items.map(c => ({
        ...c,
        overdue: c.status === 'tracking' && Number(c.due_at) < now,
        hoursRemaining: Math.max(0, Math.round((Number(c.due_at) - now) / 3_600_000))
      }))
    }), true
  }

  // Public: Ask Your Officer Q&A
  if (method === 'GET' && pathname === '/api/echo/ask-officer') {
    const user = getAuthUser(req)
    const rows = user
      ? db.prepare('SELECT * FROM echo_officer_qa ORDER BY created_at DESC LIMIT 80').all()
      : db.prepare("SELECT * FROM echo_officer_qa WHERE status='published' ORDER BY answered_at DESC LIMIT 50").all()
    return sendJson(res, { items: rows }), true
  }

  if (method === 'POST' && pathname === '/api/echo/ask-officer') {
    const body = await readBody(req, 128_000)
    const question = String(body.question || '').trim().slice(0, 1000)
    if (!question) return sendJson(res, { error: 'Question is required.' }, 400), true
    const id = randomUUID()
    db.prepare('INSERT INTO echo_officer_qa (id, question, asker_name, district, department, status, created_at) VALUES (?,?,?,?,?,\'pending\',?)')
      .run(id, question, String(body.name || 'Citizen').slice(0, 80), String(body.district || 'Hyderabad'), String(body.department || ''), Date.now())
    return sendJson(res, { ok: true, id, message: 'Your question was submitted for editorial & officer verification.' }, 201), true
  }

  // Public: Right to Reply submission
  if (method === 'POST' && pathname === '/api/echo/right-to-reply') {
    const body = await readBody(req, 256_000)
    const respondent = String(body.name || body.respondentName || '').trim().slice(0, 100)
    const statement = String(body.statement || '').trim().slice(0, 3000)
    if (!respondent || !statement) return sendJson(res, { error: 'Name and response statement are required.' }, 400), true
    const id = randomUUID()
    db.prepare('INSERT INTO echo_right_to_reply (id, article_id, article_url, respondent_name, organization, email, statement, status, created_at) VALUES (?,?,?,?,?,?,?,\'pending\',?)')
      .run(id, String(body.articleId || ''), String(body.articleUrl || ''), respondent, String(body.organization || ''), String(body.email || ''), statement, Date.now())
    return sendJson(res, { ok: true, id, message: 'Your Right to Reply statement was received for editorial review.' }, 201), true
  }

  // Admin: Echo OneClick — Generate All Formats from ONE Article
  if (method === 'POST' && pathname === '/api/echo/oneclick') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401), true
    const body = await readBody(req, 256_000)
    const articleId = String(body.articleId || '')
    const row = db.prepare('SELECT * FROM articles WHERE id=? OR slug=?').get(articleId, articleId)
    if (!row) return sendJson(res, { error: 'Article not found.' }, 404), true
    const art = formatArticleRow(row)
    const srcTitle = art.en?.[0] || art.te?.[0] || art.hi?.[0] || 'Telangana Echo News'
    const srcBody = art.en?.[1] || art.te?.[1] || art.hi?.[1] || ''
    const srcText = `Headline: ${srcTitle}\nLocation: ${art.district}\nDate: ${new Date(art.createdAt || Date.now()).toLocaleDateString('en-IN')}\nReporter: ${art.author}\n\n${srcBody}`.slice(0, 6000)
    const baseUrl = String(process.env.PUBLIC_BASE_URL || process.env.APP_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '')
    const articleUrl = `${baseUrl}/news/${encodeURIComponent(art.slug || art.id)}`
    const clippingUrl = `${baseUrl}/clipping/${encodeURIComponent(art.id)}`

    const pack = {
      articleId: art.id,
      slug: art.slug,
      websiteUrl: articleUrl,
      clippingUrl,
      qrUrl: articleUrl,
      audioUrl: `/api/tts?lang=${art.te?.[0] ? 'te' : 'en'}&text=${encodeURIComponent((art.te?.[0] || srcTitle).slice(0, 220))}`,
      teluguHeadline: art.te?.[0] || srcTitle,
      englishHeadline: art.en?.[0] || srcTitle,
      hindiHeadline: art.hi?.[0] || '',
      whatsappText: `${art.te?.[0] || srcTitle}\n\n${srcBody.slice(0, 180)}...\n\nRead more: ${articleUrl}`,
      instagramCaption: `${srcTitle}\n\nRead full report on Telangana Echo.\n#TelanganaEcho #${(art.district || 'Telangana').replace(/\s+/g, '')} #NewsUpdate`,
      facebookText: `${srcTitle}\n\n${srcBody.slice(0, 280)}\n\n${articleUrl}`,
      youtubeDescription: `${srcTitle}\n\nLocation: ${art.district}\nReporter: ${art.author}\n\nRead: ${articleUrl}\n#TelanganaEcho #TELive`,
      tickerLine: `BREAKING: ${srcTitle.slice(0, 120)}`,
      script60s: `Good evening, welcome to TE LIVE. ${srcTitle}. Reporting from ${art.district}, ${art.author} reports: ${srcBody.slice(0, 420)}. For verified updates, visit telanganaecho.in.`,
      aiEnhanced: false,
      provider: 'local-template'
    }

    // Optional AI enhancement (uses Groq / Mistral / OpenRouter automatically with fallback)
    if (body.useAi !== false) {
      try {
        const aiOut = await runEchoAi({
          db, user, task: 'writer', lang: 'en', maxTokens: 1200,
          customPrompt: `From ONLY these verified facts, return valid JSON with keys: whatsappText, instagramCaption, youtubeDescription, tickerLine, script60s, hindiHeadline, teluguHeadline. Do NOT invent facts.\n\n${srcText}`
        })
        const jsonMatch = aiOut.result.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          const parsed = safeParse(jsonMatch[0], null)
          if (parsed && typeof parsed === 'object') {
            for (const k of ['whatsappText', 'instagramCaption', 'youtubeDescription', 'tickerLine', 'script60s', 'hindiHeadline', 'teluguHeadline']) {
              if (parsed[k]) pack[k] = String(parsed[k])
            }
            pack.aiEnhanced = true
            pack.provider = aiOut.providerLabel
          }
        }
      } catch {
        // Gracefully keep instant template pack when AI is offline/unreachable
      }
    }

    const packId = `oc-${randomUUID().slice(0, 8)}`
    db.prepare('INSERT INTO oneclick_packs (id, article_id, pack_json, provider, created_by, created_at) VALUES (?,?,?,?,?,?)')
      .run(packId, art.id, JSON.stringify(pack), pack.provider, user.name, Date.now())

    return sendJson(res, { ok: true, id: packId, pack }), true
  }

  // Admin: Echo Compare CRUD
  if (method === 'POST' && pathname === '/api/echo/compare') {
    const user = getAuthUser(req)
    if (!user || !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const body = await readBody(req, 512_000)
    const id = randomUUID()
    db.prepare('INSERT INTO echo_compare (id, title, district, mandal, village, before_img, after_img, before_date, after_date, explanation, status, created_by, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(id, String(body.title || 'Before & After Report'), String(body.district || 'Hyderabad'), String(body.mandal || ''), String(body.village || ''), String(body.beforeImg || ''), String(body.afterImg || ''), String(body.beforeDate || ''), String(body.afterDate || ''), String(body.explanation || ''), String(body.status || 'resolved'), user.name, Date.now())
    return sendJson(res, { ok: true, id }, 201), true
  }

  // Admin: Echo 48 Hours create
  if (method === 'POST' && pathname === '/api/echo/48hours') {
    const user = getAuthUser(req)
    if (!user || !hasPerm(user, 'articles:write')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const body = await readBody(req, 128_000)
    const id = randomUUID()
    const refId = 'TE48-' + randomUUID().slice(0, 6).toUpperCase()
    const now = Date.now()
    db.prepare('INSERT INTO echo_48h_cases (id, ref_id, title, district, department, description, due_at, status, created_at) VALUES (?,?,?,?,?,?,?,\'tracking\',?)')
      .run(id, refId, String(body.title || 'Public Issue Follow-up'), String(body.district || 'Hyderabad'), String(body.department || ''), String(body.description || ''), now + 48 * 3_600_000, now)
    return sendJson(res, { ok: true, id, refId }, 201), true
  }

  // Admin: List Right to Reply submissions
  if (method === 'GET' && pathname === '/api/echo/right-to-reply') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401), true
    return sendJson(res, { items: db.prepare('SELECT * FROM echo_right_to_reply ORDER BY created_at DESC LIMIT 80').all() }), true
  }

  return false
}
