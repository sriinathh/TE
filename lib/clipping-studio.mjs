// =====================================================================
// Telangana Echo — News Design Studio Backend (Templates & Clippings)
// Persists custom newspaper templates & shareable public clippings.
// Never exposes unpublished drafts through public /clipping/:id links.
// =====================================================================
import { randomUUID } from 'node:crypto'
import { formatArticleRow, safeParse } from './db.mjs'

export function initClippingStudioSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS clipping_templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      base_template_id TEXT DEFAULT 't01-classic-te',
      theme_id TEXT DEFAULT 'crimson-white',
      config_json TEXT NOT NULL,
      created_by TEXT DEFAULT 'Admin',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS clippings (
      id TEXT PRIMARY KEY,
      article_id TEXT DEFAULT '',
      article2_id TEXT DEFAULT '',
      template_id TEXT DEFAULT 't01-classic-te',
      theme_id TEXT DEFAULT 'crimson-white',
      title TEXT NOT NULL,
      config_json TEXT NOT NULL,
      is_public INTEGER DEFAULT 1,
      views INTEGER DEFAULT 0,
      downloads INTEGER DEFAULT 0,
      shares INTEGER DEFAULT 0,
      created_by TEXT DEFAULT 'Admin',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_clippings_article ON clippings(article_id);
  `)
}

export async function handleClippingStudioRequest(ctx) {
  const { req, res, pathname, db, sendJson, getAuthUser, hasPerm, readBody } = ctx
  const method = req.method.toUpperCase()

  // Public: GET /api/public/clipping/:id (supports clipping ID OR published article ID/slug!)
  const pubM = method === 'GET' && pathname.match(/^\/api\/public\/clipping\/([^/]+)$/)
  if (pubM) {
    const key = decodeURIComponent(pubM[1]).trim()
    const clip = db.prepare('SELECT * FROM clippings WHERE id=? AND is_public=1').get(key)
    if (clip) {
      db.prepare('UPDATE clippings SET views=views+1 WHERE id=?').run(clip.id)
      const art1 = clip.article_id ? db.prepare("SELECT * FROM articles WHERE id=? AND status='published'").get(clip.article_id) : null
      const art2 = clip.article2_id ? db.prepare("SELECT * FROM articles WHERE id=? AND status='published'").get(clip.article2_id) : null
      return sendJson(res, {
        mode: 'clipping',
        id: clip.id,
        title: clip.title,
        templateId: clip.template_id,
        themeId: clip.theme_id,
        config: safeParse(clip.config_json, {}),
        article: art1 ? formatArticleRow(art1) : null,
        article2: art2 ? formatArticleRow(art2) : null,
        views: Number(clip.views || 0) + 1,
        downloads: Number(clip.downloads || 0),
        shares: Number(clip.shares || 0),
        createdAt: clip.created_at
      }), true
    }
    const art = db.prepare("SELECT * FROM articles WHERE (id=? OR slug=?) AND status='published'").get(key, key)
    if (art) {
      const f = formatArticleRow(art)
      return sendJson(res, {
        mode: 'article',
        id: art.id,
        title: f.te?.[0] || f.en?.[0] || f.hi?.[0] || 'Telangana Echo',
        templateId: 't01-classic-te',
        themeId: 'crimson-white',
        config: {},
        article: f,
        article2: null,
        views: f.views || 0,
        downloads: 0,
        shares: 0,
        createdAt: art.created_at
      }), true
    }
    return sendJson(res, { error: 'Published newspaper clipping not found.' }, 404), true
  }

  // Public: track genuine download/share counts
  const evM = method === 'POST' && pathname.match(/^\/api\/public\/clipping\/([^/]+)\/event$/)
  if (evM) {
    const key = decodeURIComponent(evM[1]).trim()
    const body = await readBody(req, 64_000)
    const type = String(body.type || '')
    if (type === 'download') db.prepare('UPDATE clippings SET downloads=downloads+1 WHERE id=?').run(key)
    else if (type === 'share') db.prepare('UPDATE clippings SET shares=shares+1 WHERE id=?').run(key)
    return sendJson(res, { ok: true }), true
  }

  // Admin/Editor routes below
  if (!pathname.startsWith('/api/studio/')) return false
  const user = getAuthUser(req)
  if (!user) return sendJson(res, { error: 'Unauthorized' }, 401), true

  if (method === 'GET' && pathname === '/api/studio/templates') {
    const rows = db.prepare('SELECT * FROM clipping_templates ORDER BY updated_at DESC').all()
    return sendJson(res, {
      templates: rows.map(r => ({ ...r, config: safeParse(r.config_json, {}) }))
    }), true
  }

  if (method === 'POST' && pathname === '/api/studio/templates') {
    if (!hasPerm(user, 'articles:write') && !hasPerm(user, 'poster')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const body = await readBody(req, 2_000_000)
    const name = String(body.name || '').trim().slice(0, 80)
    if (!name) return sendJson(res, { error: 'Template name is required.' }, 400), true
    const id = body.id ? String(body.id) : `tpl-${randomUUID().slice(0, 8)}`
    const now = Date.now()
    db.prepare(`
      INSERT INTO clipping_templates (id, name, base_template_id, theme_id, config_json, created_by, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET
        name=excluded.name, base_template_id=excluded.base_template_id, theme_id=excluded.theme_id,
        config_json=excluded.config_json, updated_at=excluded.updated_at
    `).run(id, name, String(body.baseTemplateId || 't01-classic-te'), String(body.themeId || 'crimson-white'), JSON.stringify(body.config || {}), user.name, now, now)
    return sendJson(res, { ok: true, id, name }), true
  }

  const tplDelM = method === 'DELETE' && pathname.match(/^\/api\/studio\/templates\/([^/]+)$/)
  if (tplDelM) {
    if (!hasPerm(user, 'articles:write') && !hasPerm(user, 'poster')) return sendJson(res, { error: 'Forbidden' }, 403), true
    db.prepare('DELETE FROM clipping_templates WHERE id=?').run(decodeURIComponent(tplDelM[1]))
    return sendJson(res, { ok: true }), true
  }

  if (method === 'GET' && pathname === '/api/studio/clippings') {
    const rows = db.prepare('SELECT id, article_id, article2_id, template_id, theme_id, title, is_public, views, downloads, shares, created_by, created_at, updated_at FROM clippings ORDER BY updated_at DESC LIMIT 80').all()
    return sendJson(res, { clippings: rows }), true
  }

  if (method === 'POST' && pathname === '/api/studio/clippings') {
    if (!hasPerm(user, 'articles:write') && !hasPerm(user, 'poster')) return sendJson(res, { error: 'Forbidden' }, 403), true
    const body = await readBody(req, 4_000_000)
    const id = body.id ? String(body.id) : `clip-${randomUUID().slice(0, 8)}`
    const now = Date.now()
    const title = String(body.title || 'Telangana Echo Clipping').slice(0, 140)
    const isPublic = body.isPublic === false ? 0 : 1
    db.prepare(`
      INSERT INTO clippings (id, article_id, article2_id, template_id, theme_id, title, config_json, is_public, created_by, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(id) DO UPDATE SET
        article_id=excluded.article_id, article2_id=excluded.article2_id, template_id=excluded.template_id,
        theme_id=excluded.theme_id, title=excluded.title, config_json=excluded.config_json,
        is_public=excluded.is_public, updated_at=excluded.updated_at
    `).run(id, String(body.articleId || ''), String(body.article2Id || ''), String(body.templateId || 't01-classic-te'), String(body.themeId || 'crimson-white'), title, JSON.stringify(body.config || {}), isPublic, user.name, now, now)
    return sendJson(res, { ok: true, id, shareUrl: `/clipping/${id}` }), true
  }

  const clipDelM = method === 'DELETE' && pathname.match(/^\/api\/studio\/clippings\/([^/]+)$/)
  if (clipDelM) {
    if (!hasPerm(user, 'articles:write') && !hasPerm(user, 'poster')) return sendJson(res, { error: 'Forbidden' }, 403), true
    db.prepare('DELETE FROM clippings WHERE id=?').run(decodeURIComponent(clipDelM[1]))
    return sendJson(res, { ok: true }), true
  }

  return false
}
