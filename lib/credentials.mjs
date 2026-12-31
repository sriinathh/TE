// =====================================================================
// Telangana Echo — Private "My Credentials" Backend Module
// Manages:
//  - Private editable profile (contacts private by default; no frontend leaks)
//  - Two certificate collections: Achievements & JMC / Marks Memos
//  - Private original storage (outside public/ & uploads/)
//  - Flattened solid-redacted public copies (zero metadata/text layers)
//  - Staff ID collection (4 templates, front/back, renewals, revocation)
//  - Opaque random QR verification URLs (zero private leaks)
//  - Full audit change history
// =====================================================================
import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, randomUUID } from 'node:crypto'
import { safeParse } from './db.mjs'

export const PRIVATE_DIR = path.resolve('private_credentials')
const ORIG_DIR = path.join(PRIVATE_DIR, 'originals')
const REDACT_DIR = path.join(PRIVATE_DIR, 'redacted')
const ASSETS_DIR = path.join(PRIVATE_DIR, 'assets')

const ALLOWED_MIMES = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
}

export function ensurePrivateDirs() {
  for (const d of [PRIVATE_DIR, ORIG_DIR, REDACT_DIR, ASSETS_DIR]) {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true })
  }
}

export function getIndiaTodayStr() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
}

export function initCredentialsSchema(db) {
  ensurePrivateDirs()

  db.exec(`
    CREATE TABLE IF NOT EXISTS credential_profile (
      user_id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      organization TEXT NOT NULL,
      staff_id TEXT NOT NULL,
      office TEXT DEFAULT '',
      mobile TEXT DEFAULT '',
      email TEXT DEFAULT '',
      portrait_file TEXT DEFAULT '',
      logo_file TEXT DEFAULT '',
      privacy_show_mobile INTEGER DEFAULT 0,
      privacy_show_email INTEGER DEFAULT 0,
      privacy_show_office INTEGER DEFAULT 1,
      privacy_show_achievements INTEGER DEFAULT 0,
      default_expiry_months INTEGER DEFAULT 24,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS credentials_docs (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      collection TEXT NOT NULL,
      title TEXT NOT NULL,
      institution TEXT DEFAULT '',
      cred_type TEXT DEFAULT '',
      issue_date TEXT DEFAULT '',
      expiry_date TEXT DEFAULT '',
      ref_no TEXT DEFAULT '',
      verify_url TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      tags TEXT DEFAULT '',
      orig_file TEXT NOT NULL,
      orig_name TEXT DEFAULT '',
      orig_mime TEXT NOT NULL,
      orig_size INTEGER DEFAULT 0,
      redacted_file TEXT DEFAULT '',
      redaction_regions_json TEXT DEFAULT '[]',
      public_approved INTEGER DEFAULT 0,
      archived INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_cred_docs_owner ON credentials_docs(owner_id, collection, archived);

    CREATE TABLE IF NOT EXISTS credential_staff_ids (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      parent_id TEXT DEFAULT '',
      version INTEGER DEFAULT 1,
      verify_token TEXT UNIQUE NOT NULL,
      template_id TEXT DEFAULT 'navy-skyline',
      full_name TEXT NOT NULL,
      role_title TEXT NOT NULL,
      organization TEXT NOT NULL,
      staff_id TEXT NOT NULL,
      city TEXT DEFAULT 'Hyderabad',
      office TEXT DEFAULT 'Hyderabad, Telangana',
      mobile TEXT DEFAULT '',
      email TEXT DEFAULT '',
      show_mobile_back INTEGER DEFAULT 0,
      show_email_back INTEGER DEFAULT 0,
      show_office_back INTEGER DEFAULT 1,
      qr_mode TEXT DEFAULT 'verify',
      qr_contact_fields_json TEXT DEFAULT '["name","org"]',
      issue_date TEXT DEFAULT '',
      expiry_date TEXT DEFAULT '',
      status TEXT DEFAULT 'draft',
      revoked_reason TEXT DEFAULT '',
      revoked_at INTEGER DEFAULT 0,
      signature_mode TEXT DEFAULT 'none',
      signature_file TEXT DEFAULT '',
      script_name TEXT DEFAULT '',
      portrait_file TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_cred_ids_token ON credential_staff_ids(verify_token);

    CREATE TABLE IF NOT EXISTS credentials_audit (
      id TEXT PRIMARY KEY,
      user_id TEXT DEFAULT '',
      user_name TEXT DEFAULT '',
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      detail TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_cred_audit_created ON credentials_audit(created_at DESC);

    CREATE TABLE IF NOT EXISTS org_documents (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      ref_no TEXT DEFAULT '',
      issue_date TEXT DEFAULT '',
      expiry_date TEXT DEFAULT '',
      status TEXT DEFAULT 'draft',
      notes TEXT DEFAULT '',
      orig_file TEXT DEFAULT '',
      orig_mime TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `)

  // Additive profile columns (safe on existing databases)
  try { db.exec("ALTER TABLE credential_profile ADD COLUMN bio TEXT DEFAULT '';") } catch {}
  try { db.exec("ALTER TABLE credential_profile ADD COLUMN skills TEXT DEFAULT '';") } catch {}
  try { db.exec("ALTER TABLE credential_profile ADD COLUMN slug TEXT DEFAULT 'srinath-potharaju';") } catch {}
  try { db.exec('ALTER TABLE credentials_docs ADD COLUMN locked INTEGER DEFAULT 1;') } catch {}

  // Prefill Chief Admin profile ONCE without overwriting existing records
  const hasProfile = db.prepare('SELECT user_id FROM credential_profile WHERE user_id=?').get('user-admin')
  if (!hasProfile) {
    db.prepare(`
      INSERT INTO credential_profile (
        user_id, full_name, role_title, organization, staff_id, office, mobile, email,
        privacy_show_mobile, privacy_show_email, privacy_show_office, privacy_show_achievements,
        default_expiry_months, updated_at
      ) VALUES (?,?,?,?,?,?,?,?,0,0,1,0,24,?)
    `).run(
      'user-admin',
      'Srinath Potharaju',
      'Chief Administrator',
      'Telangana Echo Media',
      'TE-ADMIN-0001',
      'Hyderabad, Telangana',
      '+91 97051 49936',
      'telanganaecho@gmail.com',
      Date.now()
    )
  }

  // Seed initial draft card record once (referencing the exact design template)
  const hasCard = db.prepare('SELECT id FROM credential_staff_ids WHERE owner_id=? LIMIT 1').get('user-admin')
  if (!hasCard) {
    const now = Date.now()
    const issue = getIndiaTodayStr()
    const exp = new Date()
    exp.setFullYear(exp.getFullYear() + 2)
    const expStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(exp)
    const token = 'TEV-' + randomBytes(12).toString('base64url')
    db.prepare(`
      INSERT INTO credential_staff_ids (
        id, owner_id, version, verify_token, template_id, full_name, role_title, organization,
        staff_id, city, office, mobile, email, show_mobile_back, show_email_back, show_office_back,
        qr_mode, qr_contact_fields_json, issue_date, expiry_date, status, created_at, updated_at
      ) VALUES (?,?,1,?,'navy-skyline',?,?,?,?,?,?,?,?,0,0,1,'verify','["name","org"]',?,?,'draft',?,?)
    `).run(
      'sid-admin-v1', 'user-admin', token,
      'Srinath Potharaju', 'Chief Administrator', 'Telangana Echo Media',
      'TE-ADMIN-0001', 'Hyderabad', 'Hyderabad, Telangana',
      '+91 97051 49936', 'telanganaecho@gmail.com',
      issue, expStr, now, now
    )
  }
}

function logCredAudit(db, user, action, entityType, entityId = '', detail = '') {
  try {
    db.prepare('INSERT INTO credentials_audit (id, user_id, user_name, action, entity_type, entity_id, detail, created_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(randomUUID(), user?.id || '', user?.name || 'System', action, entityType, entityId, String(detail).slice(0, 300), Date.now())
  } catch {}
}

function parseValidatedUpload(dataUrl, maxBytes = 15_000_000) {
  const raw = String(dataUrl || '')
  const m = raw.match(/^data:([a-z0-9/+-]+);base64,([A-Za-z0-9+/=]+)$/i)
  if (!m) throw Object.assign(new Error('Invalid file data URL.'), { status: 400 })
  const mime = m[1].toLowerCase()
  const ext = ALLOWED_MIMES[mime]
  if (!ext) throw Object.assign(new Error('Unsupported file type. Use PDF, JPG, PNG, or WebP.'), { status: 400 })
  const buffer = Buffer.from(m[2], 'base64')
  if (buffer.length === 0 || buffer.length > maxBytes) {
    throw Object.assign(new Error(`File must be between 1 byte and ${Math.round(maxBytes / 1_000_000)} MB.`), { status: 400 })
  }
  return { buffer, mime, ext }
}

function safeSaveFile(dir, prefix, ext, buffer) {
  ensurePrivateDirs()
  const fname = `${prefix}-${Date.now()}-${randomBytes(6).toString('hex')}.${ext}`
  fs.writeFileSync(path.join(dir, fname), buffer)
  return fname
}

function safeServePrivateFile(res, dir, fname, mime, { privateNoStore = true } = {}) {
  const clean = path.basename(String(fname || ''))
  if (!clean) return false
  const full = path.join(dir, clean)
  if (!fs.existsSync(full)) return false
  const buf = fs.readFileSync(full)
  res.writeHead(200, {
    'Content-Type': mime || 'application/octet-stream',
    'Content-Length': buf.length,
    'Cache-Control': privateNoStore ? 'private, no-store, no-cache, must-revalidate' : 'public, max-age=60',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex, nofollow'
  })
  res.end(buf)
  return true
}

function effectiveCardStatus(card) {
  if (!card) return 'invalid'
  if (card.status === 'revoked') return 'revoked'
  if (card.status === 'draft') return 'draft'
  const today = getIndiaTodayStr()
  if (card.status === 'active' && card.expiry_date && card.expiry_date < today) return 'expired'
  return card.status
}

function isAdminUser(user, hasPerm) {
  return Boolean(user && (user.id === 'user-admin' || hasPerm(user, '*') || hasPerm(user, 'settings')))
}

export async function handleCredentialsRequest(ctx) {
  const { req, res, pathname, parsed, db, sendJson, getAuthUser, hasPerm, readBody } = ctx
  const method = req.method.toUpperCase()

  // ---- PUBLIC: Opaque Staff ID QR Verification (overrides/extends safely) ----
  const verM = method === 'GET' && pathname.match(/^\/api(?:\/v1)?\/verify\/([^/]+)$/)
  if (verM) {
    const token = decodeURIComponent(verM[1]).trim()
    const card = db.prepare('SELECT verify_token, full_name, role_title, organization, staff_id, issue_date, expiry_date, status, updated_at FROM credential_staff_ids WHERE verify_token=?').get(token)
    if (card) {
      const eff = effectiveCardStatus(card)
      const isValid = eff === 'active'
      // STRICTLY return ONLY approved public fields — NEVER mobile, email, signature, portrait, certificates, or address!
      return sendJson(res, {
        valid: isValid,
        status: eff,
        full_name: card.full_name,
        designation: card.role_title,
        organisation: card.organization,
        staff_id: card.staff_id,
        issue_date: card.issue_date,
        expiry_date: card.expiry_date,
        disclaimer: 'Internal staff ID — not a government press accreditation.',
        updated_at: card.updated_at
      }), true
    }
    return false // fall through to legacy id_cards check in v3.mjs
  }

  // ---- PUBLIC: Optional Professional Profile (/api/public/profile/:slug) ----
  const pubProfM = method === 'GET' && pathname.match(/^\/api\/public\/profile\/([^/]+)$/)
  if (pubProfM) {
    const prof = db.prepare("SELECT full_name, role_title, organization, office, bio, skills, privacy_show_office, privacy_show_achievements, portrait_file, slug FROM credential_profile WHERE user_id='user-admin'").get()
    if (!prof) return sendJson(res, { error: 'Profile not found' }, 404), true
    const achievements = prof.privacy_show_achievements
      ? db.prepare("SELECT id, collection, title, institution, cred_type, issue_date FROM credentials_docs WHERE public_approved=1 AND archived=0 AND redacted_file!='' ORDER BY issue_date DESC").all()
          .map(r => ({ ...r, publicImageUrl: `/api/public/credentials/${encodeURIComponent(r.id)}/redacted` }))
      : []
    const articles = db.prepare("SELECT slug, en_title, te_title, district, created_at FROM articles WHERE status='published' ORDER BY created_at DESC LIMIT 12").all()
      .map(a => ({ slug: a.slug, title: a.en_title || a.te_title || 'Story', district: a.district, createdAt: a.created_at }))
    return sendJson(res, {
      fullName: prof.full_name,
      roleTitle: prof.role_title,
      organization: prof.organization,
      office: prof.privacy_show_office ? prof.office : '',
      bio: prof.bio || '',
      skills: prof.skills || '',
      achievements,
      articles
    }), true
  }

  // ---- PUBLIC: Approved & Redacted Achievements Gallery ONLY ----
  if (method === 'GET' && pathname === '/api/public/achievements') {
    const prof = db.prepare('SELECT privacy_show_achievements FROM credential_profile WHERE user_id=?').get('user-admin')
    if (!prof || !prof.privacy_show_achievements) {
      return sendJson(res, { enabled: false, items: [] }), true
    }
    const rows = db.prepare("SELECT id, collection, title, institution, cred_type, issue_date, expiry_date, tags, updated_at FROM credentials_docs WHERE public_approved=1 AND archived=0 AND redacted_file!='' ORDER BY issue_date DESC, created_at DESC").all()
    return sendJson(res, {
      enabled: true,
      items: rows.map(r => ({
        ...r,
        publicImageUrl: `/api/public/credentials/${encodeURIComponent(r.id)}/redacted`
      }))
    }), true
  }

  const pubRedM = method === 'GET' && pathname.match(/^\/api\/public\/credentials\/([^/]+)\/redacted$/)
  if (pubRedM) {
    const row = db.prepare("SELECT redacted_file, public_approved, archived FROM credentials_docs WHERE id=?").get(decodeURIComponent(pubRedM[1]))
    if (!row || !row.public_approved || row.archived || !row.redacted_file) {
      return sendJson(res, { error: 'Not publicly available.' }, 404), true
    }
    const ok = safeServePrivateFile(res, REDACT_DIR, row.redacted_file, 'image/png', { privateNoStore: true })
    if (!ok) return sendJson(res, { error: 'Redacted copy missing.' }, 404), true
    return true
  }

  // ---- ALL PRIVATE /api/credentials/* ROUTES REQUIRE ADMIN AUTH ----
  if (!pathname.startsWith('/api/credentials')) return false
  const user = getAuthUser(req)
  if (!isAdminUser(user, hasPerm)) {
    return sendJson(res, { error: 'Unauthorized — Private admin credentials require sign-in.' }, user ? 403 : 401), true
  }

  // GET /api/credentials/stats — real database KPI counts
  if (method === 'GET' && pathname === '/api/credentials/stats') {
    const today = getIndiaTodayStr()
    const totalCerts = db.prepare('SELECT COUNT(*) as c FROM credentials_docs WHERE archived=0').get().c
    const jmcCount = db.prepare("SELECT COUNT(*) as c FROM credentials_docs WHERE collection='jmc' AND archived=0").get().c
    const achCount = db.prepare("SELECT COUNT(*) as c FROM credentials_docs WHERE collection='achievement' AND archived=0").get().c
    const publicDocs = db.prepare('SELECT COUNT(*) as c FROM credentials_docs WHERE public_approved=1 AND archived=0').get().c
    const privateDocs = totalCerts - publicDocs
    const staffIds = db.prepare('SELECT COUNT(*) as c FROM credential_staff_ids').get().c
    const orgDocs = db.prepare('SELECT COUNT(*) as c FROM org_documents').get().c
    const expiringSoon = db.prepare("SELECT COUNT(*) as c FROM credentials_docs WHERE archived=0 AND expiry_date!='' AND expiry_date>=?").get(today).c
    return sendJson(res, { totalCerts, jmcCount, achCount, publicDocs, privateDocs, staffIds, orgDocs, expiringSoon }), true
  }

  // GET / POST / DELETE /api/credentials/org-docs — private organization documents
  if (method === 'GET' && pathname === '/api/credentials/org-docs') {
    return sendJson(res, { items: db.prepare('SELECT * FROM org_documents ORDER BY updated_at DESC').all() }), true
  }
  if (method === 'POST' && pathname === '/api/credentials/org-docs') {
    const body = await readBody(req, 15_000_000)
    const title = String(body.title || '').trim().slice(0, 140)
    if (!title) return sendJson(res, { error: 'Document title is required.' }, 400), true
    let origFile = '', origMime = ''
    if (body.dataUrl) {
      const up = parseValidatedUpload(body.dataUrl, 12_000_000)
      origFile = safeSaveFile(ORIG_DIR, 'org', up.ext, up.buffer)
      origMime = up.mime
    }
    const id = `org-${randomUUID().slice(0, 8)}`
    const now = Date.now()
    db.prepare('INSERT INTO org_documents (id, category, title, ref_no, issue_date, expiry_date, status, notes, orig_file, orig_mime, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(id, String(body.category || 'business'), title, String(body.refNo || ''), String(body.issueDate || ''), String(body.expiryDate || ''), String(body.status || 'draft'), String(body.notes || ''), origFile, origMime, now, now)
    logCredAudit(db, user, 'org_doc_create', 'org_doc', id, title)
    return sendJson(res, { ok: true, id }, 201), true
  }
  const orgDelM = method === 'DELETE' && pathname.match(/^\/api\/credentials\/org-docs\/([^/]+)$/)
  if (orgDelM) {
    const id = decodeURIComponent(orgDelM[1])
    const row = db.prepare('SELECT orig_file FROM org_documents WHERE id=?').get(id)
    if (row?.orig_file) try { fs.unlinkSync(path.join(ORIG_DIR, path.basename(row.orig_file))) } catch {}
    db.prepare('DELETE FROM org_documents WHERE id=?').run(id)
    logCredAudit(db, user, 'org_doc_delete', 'org_doc', id, 'Deleted organization document')
    return sendJson(res, { ok: true }), true
  }

  // GET /api/credentials/state — full private studio payload
  if (method === 'GET' && pathname === '/api/credentials/state') {
    const profile = db.prepare('SELECT * FROM credential_profile WHERE user_id=?').get('user-admin') || {}
    const docs = db.prepare('SELECT * FROM credentials_docs ORDER BY created_at DESC').all().map(d => ({
      ...d,
      redactionRegions: safeParse(d.redaction_regions_json, []),
      originalUrl: `/api/credentials/docs/${encodeURIComponent(d.id)}/original`,
      redactedUrl: d.redacted_file ? `/api/credentials/docs/${encodeURIComponent(d.id)}/redacted` : ''
    }))
    const cards = db.prepare('SELECT * FROM credential_staff_ids ORDER BY version DESC, created_at DESC').all().map(c => ({
      ...c,
      effectiveStatus: effectiveCardStatus(c),
      qrContactFields: safeParse(c.qr_contact_fields_json, ['name', 'org']),
      signatureUrl: c.signature_file ? `/api/credentials/assets/${encodeURIComponent(c.signature_file)}` : '',
      portraitUrl: c.portrait_file ? `/api/credentials/assets/${encodeURIComponent(c.portrait_file)}` : ''
    }))
    const audit = db.prepare('SELECT * FROM credentials_audit ORDER BY created_at DESC LIMIT 80').all()
    return sendJson(res, {
      profile: {
        ...profile,
        portraitUrl: profile.portrait_file ? `/api/credentials/assets/${encodeURIComponent(profile.portrait_file)}` : '',
        logoUrl: profile.logo_file ? `/api/credentials/assets/${encodeURIComponent(profile.logo_file)}` : '/logo.svg'
      },
      todayIst: getIndiaTodayStr(),
      docs,
      cards,
      audit
    }), true
  }

  // Private asset serving (portrait / logo / signature)
  const assetM = method === 'GET' && pathname.match(/^\/api\/credentials\/assets\/([^/]+)$/)
  if (assetM) {
    const fname = path.basename(decodeURIComponent(assetM[1]))
    const ext = path.extname(fname).toLowerCase()
    const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg'
    if (!safeServePrivateFile(res, ASSETS_DIR, fname, mime, { privateNoStore: true })) {
      return sendJson(res, { error: 'Asset not found' }, 404), true
    }
    return true
  }

  // Private original certificate serving
  const origM = method === 'GET' && pathname.match(/^\/api\/credentials\/docs\/([^/]+)\/original$/)
  if (origM) {
    const row = db.prepare('SELECT orig_file, orig_mime FROM credentials_docs WHERE id=?').get(decodeURIComponent(origM[1]))
    if (!row || !safeServePrivateFile(res, ORIG_DIR, row.orig_file, row.orig_mime, { privateNoStore: true })) {
      return sendJson(res, { error: 'Document not found' }, 404), true
    }
    return true
  }

  // Private preview of redacted copy
  const redM = method === 'GET' && pathname.match(/^\/api\/credentials\/docs\/([^/]+)\/redacted$/)
  if (redM) {
    const row = db.prepare('SELECT redacted_file FROM credentials_docs WHERE id=?').get(decodeURIComponent(redM[1]))
    if (!row || !row.redacted_file || !safeServePrivateFile(res, REDACT_DIR, row.redacted_file, 'image/png', { privateNoStore: true })) {
      return sendJson(res, { error: 'Redacted copy not created yet' }, 404), true
    }
    return true
  }

  // POST /api/credentials/profile — save private profile + optional privacy toggles
  if (method === 'POST' && pathname === '/api/credentials/profile') {
    const body = await readBody(req, 10_000_000)
    const cur = db.prepare('SELECT * FROM credential_profile WHERE user_id=?').get('user-admin') || {}
    let portraitFile = cur.portrait_file || ''
    let logoFile = cur.logo_file || ''
    if (body.portraitDataUrl) {
      const p = parseValidatedUpload(body.portraitDataUrl, 8_000_000)
      if (p.ext === 'pdf') return sendJson(res, { error: 'Portrait must be JPG, PNG, or WebP.' }, 400), true
      portraitFile = safeSaveFile(ASSETS_DIR, 'portrait', p.ext, p.buffer)
    }
    if (body.logoDataUrl) {
      const l = parseValidatedUpload(body.logoDataUrl, 5_000_000)
      if (l.ext === 'pdf') return sendJson(res, { error: 'Logo must be JPG, PNG, or WebP.' }, 400), true
      logoFile = safeSaveFile(ASSETS_DIR, 'logo', l.ext, l.buffer)
    }
    const now = Date.now()
    db.prepare(`
      UPDATE credential_profile SET
        full_name=?, role_title=?, organization=?, staff_id=?, office=?, mobile=?, email=?,
        portrait_file=?, logo_file=?,
        privacy_show_mobile=?, privacy_show_email=?, privacy_show_office=?, privacy_show_achievements=?,
        default_expiry_months=?, updated_at=?
      WHERE user_id='user-admin'
    `).run(
      String(body.fullName ?? cur.full_name ?? ''),
      String(body.roleTitle ?? cur.role_title ?? ''),
      String(body.organization ?? cur.organization ?? ''),
      String(body.staffId ?? cur.staff_id ?? ''),
      String(body.office ?? cur.office ?? ''),
      String(body.mobile ?? cur.mobile ?? ''),
      String(body.email ?? cur.email ?? ''),
      portraitFile, logoFile,
      body.privacyShowMobile !== undefined ? (body.privacyShowMobile ? 1 : 0) : (cur.privacy_show_mobile || 0),
      body.privacyShowEmail !== undefined ? (body.privacyShowEmail ? 1 : 0) : (cur.privacy_show_email || 0),
      body.privacyShowOffice !== undefined ? (body.privacyShowOffice ? 1 : 0) : (cur.privacy_show_office ?? 1),
      body.privacyShowAchievements !== undefined ? (body.privacyShowAchievements ? 1 : 0) : (cur.privacy_show_achievements || 0),
      Math.max(1, Math.min(120, Number(body.defaultExpiryMonths ?? cur.default_expiry_months ?? 24))),
      now
    )
    logCredAudit(db, user, 'profile_update', 'profile', 'user-admin', 'Updated private credentials profile & privacy settings')
    return sendJson(res, { ok: true }), true
  }

  // POST /api/credentials/docs — upload private certificate (achievement | jmc)
  if (method === 'POST' && pathname === '/api/credentials/docs') {
    const body = await readBody(req, 22_000_000)
    const collection = body.collection === 'jmc' ? 'jmc' : 'achievement'
    const title = String(body.title || '').trim().slice(0, 140)
    if (!title) return sendJson(res, { error: 'Document title is required.' }, 400), true
    const up = parseValidatedUpload(body.dataUrl, 15_000_000)
    const origFile = safeSaveFile(ORIG_DIR, collection, up.ext, up.buffer)
    const id = `doc-${randomUUID().slice(0, 8)}`
    const now = Date.now()
    db.prepare(`
      INSERT INTO credentials_docs (
        id, owner_id, collection, title, institution, cred_type, issue_date, expiry_date,
        ref_no, verify_url, notes, tags, orig_file, orig_name, orig_mime, orig_size,
        redacted_file, redaction_regions_json, public_approved, archived, created_at, updated_at
      ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'','[]',0,0,?,?)
    `).run(
      id, 'user-admin', collection, title,
      String(body.institution || ''), String(body.credType || ''),
      String(body.issueDate || ''), String(body.expiryDate || ''),
      String(body.refNo || ''), String(body.verifyUrl || ''),
      String(body.notes || ''), String(body.tags || ''),
      origFile, String(body.filename || `${title}.${up.ext}`).slice(0, 120),
      up.mime, up.buffer.length, now, now
    )
    logCredAudit(db, user, 'doc_upload', collection, id, title)
    return sendJson(res, { ok: true, id }), true
  }

  // POST /api/credentials/docs/:id/redact — store flattened solid-redacted PNG (NO original text/metadata!)
  const docRedM = method === 'POST' && pathname.match(/^\/api\/credentials\/docs\/([^/]+)\/redact$/)
  if (docRedM) {
    const id = decodeURIComponent(docRedM[1])
    const row = db.prepare('SELECT * FROM credentials_docs WHERE id=?').get(id)
    if (!row) return sendJson(res, { error: 'Document not found' }, 404), true
    const body = await readBody(req, 18_000_000)
    const up = parseValidatedUpload(body.redactedDataUrl, 12_000_000)
    if (up.ext !== 'png') return sendJson(res, { error: 'Flattened redacted copy must be PNG.' }, 400), true
    // Delete previous redacted copy if replacing
    if (row.redacted_file) {
      try { fs.unlinkSync(path.join(REDACT_DIR, path.basename(row.redacted_file))) } catch {}
    }
    const redFile = safeSaveFile(REDACT_DIR, `red-${id}`, 'png', up.buffer)
    const regions = Array.isArray(body.regions) ? body.regions : []
    db.prepare('UPDATE credentials_docs SET redacted_file=?, redaction_regions_json=?, public_approved=0, updated_at=? WHERE id=?')
      .run(redFile, JSON.stringify(regions), Date.now(), id)
    logCredAudit(db, user, 'doc_redacted', row.collection, id, `${regions.length} solid redaction region(s) saved`)
    return sendJson(res, { ok: true, redactedUrl: `/api/credentials/docs/${encodeURIComponent(id)}/redacted` }), true
  }

  // POST /api/credentials/docs/:id/approve — explicit approval OR unpublish
  const docAppM = method === 'POST' && pathname.match(/^\/api\/credentials\/docs\/([^/]+)\/approve$/)
  if (docAppM) {
    const id = decodeURIComponent(docAppM[1])
    const row = db.prepare('SELECT * FROM credentials_docs WHERE id=?').get(id)
    if (!row) return sendJson(res, { error: 'Document not found' }, 404), true
    const body = await readBody(req, 64_000)
    const approve = Boolean(body.approve)
    if (approve && !row.redacted_file) {
      return sendJson(res, { error: 'Create and preview a flattened redacted copy before approving for public display.' }, 400), true
    }
    db.prepare('UPDATE credentials_docs SET public_approved=?, updated_at=? WHERE id=?').run(approve ? 1 : 0, Date.now(), id)
    logCredAudit(db, user, approve ? 'doc_public_approved' : 'doc_unpublished', row.collection, id, row.title)
    return sendJson(res, { ok: true, publicApproved: approve }), true
  }

  // PATCH / DELETE /api/credentials/docs/:id
  const docIdM = pathname.match(/^\/api\/credentials\/docs\/([^/]+)$/)
  if (docIdM && method === 'PATCH') {
    const id = decodeURIComponent(docIdM[1])
    const row = db.prepare('SELECT * FROM credentials_docs WHERE id=?').get(id)
    if (!row) return sendJson(res, { error: 'Document not found' }, 404), true
    const body = await readBody(req, 128_000)
    db.prepare('UPDATE credentials_docs SET title=?, institution=?, cred_type=?, issue_date=?, expiry_date=?, ref_no=?, verify_url=?, notes=?, tags=?, archived=?, updated_at=? WHERE id=?')
      .run(
        String(body.title ?? row.title), String(body.institution ?? row.institution),
        String(body.credType ?? row.cred_type), String(body.issueDate ?? row.issue_date),
        String(body.expiryDate ?? row.expiry_date), String(body.refNo ?? row.ref_no),
        String(body.verifyUrl ?? row.verify_url), String(body.notes ?? row.notes),
        String(body.tags ?? row.tags), body.archived !== undefined ? (body.archived ? 1 : 0) : row.archived,
        Date.now(), id
      )
    logCredAudit(db, user, 'doc_update', row.collection, id, String(body.title ?? row.title))
    return sendJson(res, { ok: true }), true
  }
  if (docIdM && method === 'DELETE') {
    const id = decodeURIComponent(docIdM[1])
    const row = db.prepare('SELECT * FROM credentials_docs WHERE id=?').get(id)
    if (!row) return sendJson(res, { error: 'Document not found' }, 404), true
    if (row.locked !== 0) {
      return sendJson(res, { error: 'Permanent record: this certificate/memo is locked in the backend and cannot be deleted from the UI.' }, 403), true
    }
    try { fs.unlinkSync(path.join(ORIG_DIR, path.basename(row.orig_file))) } catch {}
    if (row.redacted_file) try { fs.unlinkSync(path.join(REDACT_DIR, path.basename(row.redacted_file))) } catch {}
    db.prepare('DELETE FROM credentials_docs WHERE id=?').run(id)
    logCredAudit(db, user, 'doc_delete', row.collection, id, row.title)
    return sendJson(res, { ok: true }), true
  }

  // POST /api/credentials/cards — save draft / duplicate / renew as new version
  if (method === 'POST' && pathname === '/api/credentials/cards') {
    const body = await readBody(req, 12_000_000)
    const issueDate = String(body.issueDate || '')
    const expiryDate = String(body.expiryDate || '')
    if (issueDate && expiryDate && expiryDate < issueDate) {
      return sendJson(res, { error: 'Expiry date cannot be before issue date.' }, 400), true
    }
    const existing = (!body.asNew && body.id) ? db.prepare('SELECT * FROM credential_staff_ids WHERE id=?').get(String(body.id)) : null
    const id = existing ? existing.id : `sid-${randomUUID().slice(0, 8)}`
    let sigFile = existing?.signature_file || ''
    let portFile = existing?.portrait_file || ''
    if (body.signatureDataUrl) {
      const s = parseValidatedUpload(body.signatureDataUrl, 4_000_000)
      sigFile = safeSaveFile(ASSETS_DIR, 'sig', s.ext, s.buffer)
    }
    if (body.portraitDataUrl) {
      const p = parseValidatedUpload(body.portraitDataUrl, 6_000_000)
      portFile = safeSaveFile(ASSETS_DIR, 'card-port', p.ext, p.buffer)
    }
    const now = Date.now()
    const token = existing ? existing.verify_token : ('TEV-' + randomBytes(12).toString('base64url'))
    const version = body.parentId ? ((db.prepare('SELECT MAX(version) as v FROM credential_staff_ids').get().v || 1) + 1) : (existing?.version || 1)
    const qrFields = Array.isArray(body.qrContactFields) ? body.qrContactFields : ['name', 'org']

    if (existing) {
      db.prepare(`
        UPDATE credential_staff_ids SET
          template_id=?, full_name=?, role_title=?, organization=?, staff_id=?, city=?, office=?, mobile=?, email=?,
          show_mobile_back=?, show_email_back=?, show_office_back=?, qr_mode=?, qr_contact_fields_json=?,
          issue_date=?, expiry_date=?, signature_mode=?, signature_file=?, script_name=?, portrait_file=?, updated_at=?
        WHERE id=?
      `).run(
        String(body.templateId || existing.template_id), String(body.fullName || existing.full_name),
        String(body.roleTitle || existing.role_title), String(body.organization || existing.organization),
        String(body.staffId || existing.staff_id), String(body.city || existing.city),
        String(body.office || existing.office), String(body.mobile ?? existing.mobile),
        String(body.email ?? existing.email), body.showMobileBack ? 1 : 0, body.showEmailBack ? 1 : 0,
        body.showOfficeBack !== false ? 1 : 0, body.qrMode === 'contact' ? 'contact' : 'verify',
        JSON.stringify(qrFields), issueDate, expiryDate,
        ['draw', 'upload', 'script', 'none'].includes(body.signatureMode) ? body.signatureMode : existing.signature_mode,
        sigFile, String(body.scriptName ?? existing.script_name), portFile, now, id
      )
      logCredAudit(db, user, 'card_update', 'staff_id', id, `Updated draft/card v${version}`)
    } else {
      db.prepare(`
        INSERT INTO credential_staff_ids (
          id, owner_id, parent_id, version, verify_token, template_id, full_name, role_title, organization,
          staff_id, city, office, mobile, email, show_mobile_back, show_email_back, show_office_back,
          qr_mode, qr_contact_fields_json, issue_date, expiry_date, status, signature_mode, signature_file,
          script_name, portrait_file, created_at, updated_at
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'draft',?,?,?,?,?,?)
      `).run(
        id, 'user-admin', String(body.parentId || ''), version, token,
        String(body.templateId || 'navy-skyline'), String(body.fullName || 'Srinath Potharaju'),
        String(body.roleTitle || 'Chief Administrator'), String(body.organization || 'Telangana Echo Media'),
        String(body.staffId || 'TE-ADMIN-0001'), String(body.city || 'Hyderabad'),
        String(body.office || 'Hyderabad, Telangana'), String(body.mobile || ''),
        String(body.email || ''), body.showMobileBack ? 1 : 0, body.showEmailBack ? 1 : 0,
        body.showOfficeBack !== false ? 1 : 0, body.qrMode === 'contact' ? 'contact' : 'verify',
        JSON.stringify(qrFields), issueDate, expiryDate,
        ['draw', 'upload', 'script', 'none'].includes(body.signatureMode) ? body.signatureMode : 'none',
        sigFile, String(body.scriptName || ''), portFile, now, now
      )
      logCredAudit(db, user, body.parentId ? 'card_renewed' : 'card_created', 'staff_id', id, `Created card v${version} (${token.slice(0, 8)}…)`)
    }
    return sendJson(res, { ok: true, id, verifyToken: token }), true
  }

  // POST /api/credentials/cards/:id/issue — confirm & issue active card (validates expiry >= issue)
  const cardIssM = method === 'POST' && pathname.match(/^\/api\/credentials\/cards\/([^/]+)\/issue$/)
  if (cardIssM) {
    const id = decodeURIComponent(cardIssM[1])
    const card = db.prepare('SELECT * FROM credential_staff_ids WHERE id=?').get(id)
    if (!card) return sendJson(res, { error: 'Card not found' }, 404), true
    const body = await readBody(req, 64_000)
    const issueDate = String(body.issueDate || card.issue_date || getIndiaTodayStr())
    const expiryDate = String(body.expiryDate || card.expiry_date || '')
    if (!issueDate || !expiryDate) return sendJson(res, { error: 'Issue date and expiry date are required to issue.' }, 400), true
    if (expiryDate < issueDate) return sendJson(res, { error: 'Expiry date cannot be before issue date.' }, 400), true
    db.prepare("UPDATE credential_staff_ids SET status='active', issue_date=?, expiry_date=?, revoked_at=0, revoked_reason='', updated_at=? WHERE id=?")
      .run(issueDate, expiryDate, Date.now(), id)
    logCredAudit(db, user, 'card_issued', 'staff_id', id, `Issued active ${issueDate} → ${expiryDate}`)
    return sendJson(res, { ok: true, status: 'active' }), true
  }

  // POST /api/credentials/cards/:id/revoke — immediate revocation
  const cardRevM = method === 'POST' && pathname.match(/^\/api\/credentials\/cards\/([^/]+)\/revoke$/)
  if (cardRevM) {
    const id = decodeURIComponent(cardRevM[1])
    const card = db.prepare('SELECT * FROM credential_staff_ids WHERE id=?').get(id)
    if (!card) return sendJson(res, { error: 'Card not found' }, 404), true
    const body = await readBody(req, 64_000)
    const reason = String(body.reason || 'Revoked by administrator').slice(0, 200)
    db.prepare("UPDATE credential_staff_ids SET status='revoked', revoked_reason=?, revoked_at=?, updated_at=? WHERE id=?")
      .run(reason, Date.now(), Date.now(), id)
    logCredAudit(db, user, 'card_revoked', 'staff_id', id, reason)
    return sendJson(res, { ok: true, status: 'revoked' }), true
  }

  return false
}
