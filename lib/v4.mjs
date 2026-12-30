import { randomBytes, randomUUID } from 'node:crypto'
import { logAudit, safeParse } from './db.mjs'

export function initV4Schema(db) {
  db.exec(`
    -- Hyperlocal Geographical Hierarchy (Country -> State -> District -> Mandal -> Village/Ward)
    CREATE TABLE IF NOT EXISTS locations (
      id TEXT PRIMARY KEY,
      parent_id TEXT DEFAULT '',
      level TEXT NOT NULL, -- district | mandal | village | ward
      name_en TEXT NOT NULL,
      name_te TEXT DEFAULT '',
      name_hi TEXT DEFAULT '',
      slug TEXT NOT NULL,
      district_name TEXT DEFAULT '',
      mandal_name TEXT DEFAULT '',
      verified INTEGER DEFAULT 1,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_locations_level ON locations(level, parent_id);
    CREATE INDEX IF NOT EXISTS idx_locations_slug ON locations(slug);

    -- Citizen Issue Timelines (extends existing citizens table)
    CREATE TABLE IF NOT EXISTS issue_timelines (
      id TEXT PRIMARY KEY,
      tracking_id TEXT NOT NULL,
      status TEXT NOT NULL,
      note TEXT DEFAULT '',
      updated_by TEXT DEFAULT 'Newsroom Desk',
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_issue_tl_trk ON issue_timelines(tracking_id, created_at);

    -- Reporter HR Management System (Admin/HR protected only!)
    CREATE TABLE IF NOT EXISTS hr_employees (
      id TEXT PRIMARY KEY,
      employee_id TEXT UNIQUE NOT NULL,
      full_name TEXT NOT NULL,
      designation TEXT NOT NULL,
      department TEXT DEFAULT 'Editorial',
      district TEXT DEFAULT 'Hyderabad',
      joining_date TEXT DEFAULT '',
      employment_status TEXT DEFAULT 'active',
      email TEXT DEFAULT '',
      emergency_contact TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hr_attendance (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL,
      employee_name TEXT DEFAULT '',
      date TEXT NOT NULL,
      status TEXT DEFAULT 'present', -- present | remote | field | leave | absent
      check_in TEXT DEFAULT '',
      check_out TEXT DEFAULT '',
      note TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hr_leave_requests (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL,
      employee_name TEXT DEFAULT '',
      leave_type TEXT DEFAULT 'casual',
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      reason TEXT DEFAULT '',
      status TEXT DEFAULT 'pending', -- pending | approved | rejected
      reviewer_note TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hr_expenses (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL,
      employee_name TEXT DEFAULT '',
      category TEXT DEFAULT 'travel',
      amount_inr REAL DEFAULT 0,
      date TEXT NOT NULL,
      description TEXT DEFAULT '',
      status TEXT DEFAULT 'pending', -- pending | approved | reimbursed | rejected
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS hr_equipment (
      id TEXT PRIMARY KEY,
      asset_tag TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'camera', -- camera | microphone | tripod | laptop | phone | lighting
      assigned_to TEXT DEFAULT '',
      condition TEXT DEFAULT 'good',
      notes TEXT DEFAULT '',
      updated_at INTEGER NOT NULL
    );

    -- Business CRM & Revenue Ledger (Honest records — never simulates payments)
    CREATE TABLE IF NOT EXISTS crm_clients (
      id TEXT PRIMARY KEY,
      business_name TEXT NOT NULL,
      contact_person TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      category TEXT DEFAULT 'local_business',
      status TEXT DEFAULT 'lead', -- lead | active | inactive
      notes TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crm_invoices (
      id TEXT PRIMARY KEY,
      invoice_no TEXT UNIQUE NOT NULL,
      client_name TEXT NOT NULL,
      client_email TEXT DEFAULT '',
      item_summary TEXT NOT NULL,
      amount_inr REAL DEFAULT 0,
      tax_inr REAL DEFAULT 0,
      total_inr REAL DEFAULT 0,
      due_date TEXT DEFAULT '',
      status TEXT DEFAULT 'draft', -- draft | sent | paid | overdue | cancelled
      payment_ref TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS crm_expenses (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'operations',
      amount_inr REAL DEFAULT 0,
      date TEXT NOT NULL,
      vendor TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    -- Broadcast Teleprompter Scripts
    CREATE TABLE IF NOT EXISTS teleprompter_scripts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      anchor TEXT DEFAULT '',
      body TEXT NOT NULL,
      duration_sec INTEGER DEFAULT 60,
      status TEXT DEFAULT 'ready', -- draft | ready | aired
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    -- Automation Rules & Execution Logs
    CREATE TABLE IF NOT EXISTS automations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      trigger_event TEXT NOT NULL,
      action_type TEXT NOT NULL,
      config_json TEXT DEFAULT '{}',
      enabled INTEGER DEFAULT 1,
      last_run_at INTEGER DEFAULT 0,
      run_count INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS automation_logs (
      id TEXT PRIMARY KEY,
      automation_id TEXT NOT NULL,
      automation_name TEXT DEFAULT '',
      status TEXT DEFAULT 'ok',
      detail TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    -- Optional Reader Preferences (guest-friendly, opaque browser token)
    CREATE TABLE IF NOT EXISTS reader_prefs (
      reader_id TEXT PRIMARY KEY,
      display_name TEXT DEFAULT '',
      lang TEXT DEFAULT 'en',
      followed_districts TEXT DEFAULT '[]',
      followed_categories TEXT DEFAULT '[]',
      followed_locations TEXT DEFAULT '[]',
      audio_bookmarks TEXT DEFAULT '[]',
      quiet_hours TEXT DEFAULT '',
      low_data_audio INTEGER DEFAULT 0,
      updated_at INTEGER NOT NULL
    );
  `)

  // Seed Chief Administrator HR record once if absent (matches TE-ADMIN-0001)
  const hasAdminHr = db.prepare('SELECT id FROM hr_employees WHERE employee_id=?').get('TE-ADMIN-0001')
  if (!hasAdminHr) {
    const now = Date.now()
    db.prepare(`INSERT INTO hr_employees (id, employee_id, full_name, designation, department, district, joining_date, employment_status, notes, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,'active','Chief Administrator profile',?,?)`)
      .run('hr-admin-0001', 'TE-ADMIN-0001', 'SRINATH POTHARAJU', 'Chief Administrator', 'Executive & Newsroom', 'Hyderabad', new Date().toISOString().slice(0, 10), now, now)
  }

  // Seed verified sample Telangana hierarchy (including user example: Sangareddy -> Gummadidala -> Mambapur)
  const locCount = db.prepare('SELECT COUNT(*) as c FROM locations').get().c
  if (locCount === 0) {
    const now = Date.now()
    const ins = db.prepare('INSERT INTO locations (id, parent_id, level, name_en, name_te, name_hi, slug, district_name, mandal_name, verified, created_at) VALUES (?,?,?,?,?,?,?,?,?,1,?)')
    const rows = [
      ['loc-sgr', '', 'district', 'Sangareddy', 'సంగారెడ్డి', 'संगारेड्डी', 'sangareddy', 'Sangareddy', ''],
      ['loc-sgr-gmd', 'loc-sgr', 'mandal', 'Gummadidala', 'గుమ్మడిదల', 'गुम्मडिदला', 'gummadidala', 'Sangareddy', 'Gummadidala'],
      ['loc-sgr-gmd-mbp', 'loc-sgr-gmd', 'village', 'Mambapur', 'మాంబాపూర్', 'मांबापुर', 'mambapur', 'Sangareddy', 'Gummadidala'],
      ['loc-sgr-ptn', 'loc-sgr', 'mandal', 'Patancheru', 'పటాన్‌చెరు', 'पटनचेरू', 'patancheru', 'Sangareddy', 'Patancheru'],
      ['loc-sgr-zhr', 'loc-sgr', 'mandal', 'Zaheerabad', 'జహీరాబాద్', 'ज़हीराबाद', 'zaheerabad', 'Sangareddy', 'Zaheerabad'],
      ['loc-hyd', '', 'district', 'Hyderabad', 'హైదరాబాద్', 'हैदराबाद', 'hyderabad', 'Hyderabad', ''],
      ['loc-hyd-kpt', 'loc-hyd', 'mandal', 'Charminar', 'చార్మినార్', 'चारमीनार', 'charminar', 'Hyderabad', 'Charminar'],
      ['loc-hyd-srl', 'loc-hyd', 'mandal', 'Serilingampally', 'శేరిలింగంపల్లి', 'सेरिलिंगमपल्ली', 'serilingampally', 'Hyderabad', 'Serilingampally'],
      ['loc-wgl', '', 'district', 'Warangal', 'వరంగల్', 'वारंगल', 'warangal', 'Warangal', ''],
      ['loc-wgl-hnk', 'loc-wgl', 'mandal', 'Hanumakonda', 'హనుమకొండ', 'हनुमकोंडा', 'hanumakonda', 'Warangal', 'Hanumakonda'],
      ['loc-kmr', '', 'district', 'Karimnagar', 'కరీంనగర్', 'करीमनगर', 'karimnagar', 'Karimnagar', ''],
      ['loc-kmm', '', 'district', 'Khammam', 'ఖమ్మం', 'खम्मम', 'khammam', 'Khammam', ''],
      ['loc-nzb', '', 'district', 'Nizamabad', 'నిజామాబాద్', 'निज़ामाबाद', 'nizamabad', 'Nizamabad', ''],
      ['loc-sdp', '', 'district', 'Siddipet', 'సిద్దిపేట', 'सिद्दिपेट', 'siddipet', 'Siddipet', '']
    ]
    for (const r of rows) ins.run(...r, now)
  }

  // Seed sensible default automation rules (pause/resume controllable)
  const autoCount = db.prepare('SELECT COUNT(*) as c FROM automations').get().c
  if (autoCount === 0) {
    const now = Date.now()
    const ins = db.prepare('INSERT INTO automations (id, name, trigger_event, action_type, config_json, enabled, created_at) VALUES (?,?,?,?,?,1,?)')
    ins.run('auto-social-draft', 'Approved Article → Prepare Social Poster Draft', 'article.approved', 'prepare_social_draft', '{}', now)
    ins.run('auto-epaper-notify', 'e-Paper Published → Queue Subscriber Briefing', 'epaper.published', 'queue_digest', '{}', now)
    ins.run('auto-urgent-editor', 'Urgent Reporter Story → Alert Chief Editor', 'story.urgent', 'notify_editor', '{}', now)
    ins.run('auto-id-expiry', 'Staff ID Expiring (<30d) → Notify HR', 'idcard.expiring', 'notify_hr', '{}', now)
    ins.run('auto-citizen-ref', 'Citizen Report Submitted → Generate Tracking ID', 'citizen.submitted', 'issue_tracking_id', '{}', now)
  }

  // Seed sample teleprompter script for studio preview (clearly editable)
  const tpCount = db.prepare('SELECT COUNT(*) as c FROM teleprompter_scripts').get().c
  if (tpCount === 0) {
    const now = Date.now()
    db.prepare('INSERT INTO teleprompter_scripts (id, title, anchor, body, duration_sec, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)')
      .run(
        'tp-welcome',
        'Opening News Bulletin Intro',
        'TE LIVE Anchor',
        'Good evening and welcome to TE LIVE from Telangana Echo News.\n\nTonight we bring you verified updates from Hyderabad and all 33 districts of Telangana.\n\n[PAUSE 2s — Cue Breaking Graphic]\n\nLet us begin with our top headline.',
        45, 'ready', now, now
      )
  }
}

export function handleV4Get(ctx) {
  const { req, res, pathname, parsed, db, sendJson, getAuthUser, hasPerm } = ctx

  // Public Hyperlocal Locations Tree / Filter
  if (pathname === '/api/locations' || pathname === '/api/v4/locations') {
    const level = parsed.searchParams.get('level') || ''
    const parentId = parsed.searchParams.get('parent_id') || ''
    const district = parsed.searchParams.get('district') || ''
    let sql = 'SELECT * FROM locations WHERE verified=1'
    const params = []
    if (level) { sql += ' AND level=?'; params.push(level) }
    if (parentId) { sql += ' AND parent_id=?'; params.push(parentId) }
    if (district) { sql += ' AND LOWER(district_name)=LOWER(?)'; params.push(district) }
    sql += ' ORDER BY level, name_en'
    return sendJson(res, { items: db.prepare(sql).all(...params) })
  }

  // Public Approved Citizen Issues + Resolved Success Stories
  if (pathname === '/api/public-issues' || pathname === '/api/v4/public-issues') {
    const district = parsed.searchParams.get('district') || ''
    let sql = "SELECT tracking_id, type, category, district, mandal, title, description, status, note, created_at FROM citizens WHERE status IN ('Published','Resolved','Follow Up','Verification In Progress')"
    const params = []
    if (district && district !== 'All') { sql += ' AND LOWER(district)=LOWER(?)'; params.push(district) }
    sql += ' ORDER BY created_at DESC LIMIT 60'
    const items = db.prepare(sql).all(...params)
    const timelines = {}
    for (const it of items) {
      timelines[it.tracking_id] = db.prepare('SELECT status, note, updated_by, created_at FROM issue_timelines WHERE tracking_id=? ORDER BY created_at ASC').all(it.tracking_id)
    }
    return sendJson(res, { items, timelines })
  }

  // Public Optional Reader Personalisation Prefs
  if (pathname === '/api/reader/prefs') {
    const rid = String(parsed.searchParams.get('rid') || '').trim().slice(0, 64)
    if (!rid) return sendJson(res, { error: 'Reader ID required' }, 400)
    const row = db.prepare('SELECT * FROM reader_prefs WHERE reader_id=?').get(rid)
    if (!row) return sendJson(res, { reader_id: rid, lang: 'en', followed_districts: [], followed_categories: [], followed_locations: [], audio_bookmarks: [], quiet_hours: '', low_data_audio: false })
    return sendJson(res, {
      ...row,
      followed_districts: safeParse(row.followed_districts, []),
      followed_categories: safeParse(row.followed_categories, []),
      followed_locations: safeParse(row.followed_locations, []),
      audio_bookmarks: safeParse(row.audio_bookmarks, []),
      low_data_audio: !!row.low_data_audio
    })
  }

  // Admin: HR Overview (RBAC protected!)
  if (pathname === '/api/admin/hr/state') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    if (!hasPerm(user, '*') && !hasPerm(user, 'users:read')) return sendJson(res, { error: 'Forbidden' }, 403)
    return sendJson(res, {
      employees: db.prepare('SELECT * FROM hr_employees ORDER BY created_at DESC').all(),
      attendance: db.prepare('SELECT * FROM hr_attendance ORDER BY date DESC, created_at DESC LIMIT 100').all(),
      leaves: db.prepare('SELECT * FROM hr_leave_requests ORDER BY created_at DESC LIMIT 100').all(),
      expenses: db.prepare('SELECT * FROM hr_expenses ORDER BY created_at DESC LIMIT 100').all(),
      equipment: db.prepare('SELECT * FROM hr_equipment ORDER BY updated_at DESC').all()
    })
  }

  // Admin: Business CRM & Revenue Ledger (real records only!)
  if (pathname === '/api/admin/crm/state') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    if (!hasPerm(user, '*') && !hasPerm(user, 'ads')) return sendJson(res, { error: 'Forbidden' }, 403)
    const clients = db.prepare('SELECT * FROM crm_clients ORDER BY created_at DESC').all()
    const invoices = db.prepare('SELECT * FROM crm_invoices ORDER BY created_at DESC').all()
    const expenses = db.prepare('SELECT * FROM crm_expenses ORDER BY date DESC, created_at DESC').all()
    const paidTotal = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + Number(i.total_inr || 0), 0)
    const pendingTotal = invoices.filter(i => ['sent', 'overdue'].includes(i.status)).reduce((s, i) => s + Number(i.total_inr || 0), 0)
    const expenseTotal = expenses.reduce((s, e) => s + Number(e.amount_inr || 0), 0)
    return sendJson(res, {
      clients, invoices, expenses,
      summary: { paidTotal, pendingTotal, expenseTotal, netRecorded: paidTotal - expenseTotal }
    })
  }

  // Admin: Broadcast Teleprompter Scripts
  if (pathname === '/api/admin/teleprompter') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    return sendJson(res, { scripts: db.prepare('SELECT * FROM teleprompter_scripts ORDER BY updated_at DESC').all() })
  }

  // Admin: Automations & Execution Logs
  if (pathname === '/api/admin/automations') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    if (!hasPerm(user, '*') && !hasPerm(user, 'settings')) return sendJson(res, { error: 'Forbidden' }, 403)
    return sendJson(res, {
      rules: db.prepare('SELECT * FROM automations ORDER BY created_at ASC').all(),
      logs: db.prepare('SELECT * FROM automation_logs ORDER BY created_at DESC LIMIT 80').all()
    })
  }

  // Admin: Integrations Status Centre (NEVER exposes raw secret values!)
  if (pathname === '/api/admin/integrations' || pathname === '/api/v1/admin/integrations') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    const e = process.env
    const mask = v => v ? `Configured (len ${String(v).length})` : 'Not configured'
    return sendJson(res, {
      integrations: [
        { key: 'mistral', name: 'Mistral AI (Echo AI)', status: e.MISTRAL_API_KEY ? 'connected' : 'not_configured', detail: e.MISTRAL_API_KEY ? `Model: ${e.MISTRAL_MODEL || 'mistral-small-latest'}` : 'Set MISTRAL_API_KEY in .env' },
        { key: 'gemini', name: 'Google Gemini AI (Fallback)', status: e.GEMINI_API_KEY ? 'connected' : 'not_configured', detail: mask(e.GEMINI_API_KEY) },
        { key: 'translate', name: 'Google Cloud Translation', status: e.TRANSLATE_KEY ? 'connected' : 'not_configured', detail: mask(e.TRANSLATE_KEY) },
        { key: 'tts', name: 'Cloud Text-to-Speech (Echo Voice)', status: e.TTS_API_KEY ? 'connected' : 'fallback_active', detail: e.TTS_API_KEY ? `Provider: ${e.TTS_PROVIDER}` : 'Using Browser SpeechSynthesis fallback' },
        { key: 'weather', name: 'Open-Meteo Weather & Air Quality', status: 'connected', detail: 'Live across all 33 Telangana districts (zero key)' },
        { key: 'smtp', name: 'Email / SMTP Notifications', status: e.SMTP_HOST ? 'connected' : 'not_configured', detail: e.SMTP_HOST ? `Host: ${e.SMTP_HOST}` : 'Optional — set SMTP_HOST in .env' },
        { key: 'payments', name: 'Payment Gateway (CRM)', status: e.PAYMENT_KEY ? 'connected' : 'not_configured', detail: 'No simulated payments — record real refs manually or add gateway key' },
        { key: 'push', name: 'Web Push (VAPID)', status: e.VAPID_PUBLIC_KEY ? 'connected' : 'not_configured', detail: 'In-app SSE & Notification Centre active' },
        { key: 'cloudinary', name: 'Cloudinary Media CDN (Images & Videos)', status: (e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET) ? 'connected' : 'fallback_active', detail: (e.CLOUDINARY_CLOUD_NAME && e.CLOUDINARY_API_KEY && e.CLOUDINARY_API_SECRET) ? `Cloud: ${e.CLOUDINARY_CLOUD_NAME} • Folder: ${e.CLOUDINARY_FOLDER || 'telangana-echo'}` : 'Using local uploads/ fallback — add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in .env' },
        { key: 'storage', name: 'Persistent Local Media & SQLite WAL', status: 'connected', detail: 'uploads/ + telangana_echo.db' }
      ]
    })
  }

  // Admin: Real Measured Performance Summary
  if (pathname === '/api/admin/performance') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    const mem = process.memoryUsage()
    const cpu = process.cpuUsage()
    return sendJson(res, {
      nodeVersion: process.version,
      uptimeSec: Math.round(process.uptime()),
      rssMb: +(mem.rss / 1024 / 1024).toFixed(1),
      heapUsedMb: +(mem.heapUsed / 1024 / 1024).toFixed(1),
      heapTotalMb: +(mem.heapTotal / 1024 / 1024).toFixed(1),
      cpuUserMs: Math.round(cpu.user / 1000),
      cpuSysMs: Math.round(cpu.system / 1000),
      tables: {
        articles: db.prepare('SELECT COUNT(*) as c FROM articles').get().c,
        locations: db.prepare('SELECT COUNT(*) as c FROM locations').get().c,
        translationsCache: db.prepare('SELECT COUNT(*) as c FROM translations_cache').get().c,
        hrEmployees: db.prepare('SELECT COUNT(*) as c FROM hr_employees').get().c,
        crmInvoices: db.prepare('SELECT COUNT(*) as c FROM crm_invoices').get().c,
        automations: db.prepare('SELECT COUNT(*) as c FROM automations').get().c
      }
    })
  }

  return false
}

export function handleV4Post(ctx) {
  const { req, res, pathname, body, db, ip, sendJson, getAuthUser, hasPerm } = ctx
  const now = Date.now()

  // Public: Save optional personalised reader preferences
  if (pathname === '/api/reader/prefs') {
    const rid = String(body.reader_id || '').trim().slice(0, 64)
    if (!rid) return sendJson(res, { error: 'reader_id required' }, 400)
    db.prepare(`
      INSERT INTO reader_prefs (reader_id, display_name, lang, followed_districts, followed_categories, followed_locations, audio_bookmarks, quiet_hours, low_data_audio, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?)
      ON CONFLICT(reader_id) DO UPDATE SET
        display_name=excluded.display_name, lang=excluded.lang,
        followed_districts=excluded.followed_districts, followed_categories=excluded.followed_categories,
        followed_locations=excluded.followed_locations, audio_bookmarks=excluded.audio_bookmarks,
        quiet_hours=excluded.quiet_hours, low_data_audio=excluded.low_data_audio, updated_at=excluded.updated_at
    `).run(
      rid,
      String(body.display_name || '').slice(0, 80),
      ['en', 'te', 'hi'].includes(body.lang) ? body.lang : 'en',
      JSON.stringify(Array.isArray(body.followed_districts) ? body.followed_districts.slice(0, 33) : []),
      JSON.stringify(Array.isArray(body.followed_categories) ? body.followed_categories.slice(0, 30) : []),
      JSON.stringify(Array.isArray(body.followed_locations) ? body.followed_locations.slice(0, 40) : []),
      JSON.stringify(Array.isArray(body.audio_bookmarks) ? body.audio_bookmarks.slice(0, 50) : []),
      String(body.quiet_hours || '').slice(0, 40),
      body.low_data_audio ? 1 : 0,
      now
    )
    return sendJson(res, { ok: true })
  }

  // Protected Admin V4 routes
  if (pathname.startsWith('/api/admin/hr/') || pathname.startsWith('/api/admin/crm/') || pathname.startsWith('/api/admin/teleprompter/') || pathname.startsWith('/api/admin/automations/') || pathname === '/api/admin/locations/save') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)

    // Hyperlocal Location Save (Admin)
    if (pathname === '/api/admin/locations/save') {
      if (!hasPerm(user, '*') && !hasPerm(user, 'districts')) return sendJson(res, { error: 'Forbidden' }, 403)
      const nameEn = String(body.name_en || '').trim()
      if (!nameEn) return sendJson(res, { error: 'Location name required' }, 400)
      const id = body.id || `loc-${randomBytes(4).toString('hex')}`
      const slug = nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
      db.prepare('INSERT OR REPLACE INTO locations (id, parent_id, level, name_en, name_te, name_hi, slug, district_name, mandal_name, verified, created_at) VALUES (?,?,?,?,?,?,?,?,?,1,?)')
        .run(id, String(body.parent_id || ''), String(body.level || 'village'), nameEn, String(body.name_te || ''), String(body.name_hi || ''), slug, String(body.district_name || ''), String(body.mandal_name || ''), now)
      logAudit(user, 'location_save', `${nameEn} (${body.level || 'village'})`, ip)
      return sendJson(res, { ok: true, id })
    }

    // HR Employees / Attendance / Leave / Expenses / Equipment
    if (pathname.startsWith('/api/admin/hr/')) {
      if (!hasPerm(user, '*') && !hasPerm(user, 'users:read')) return sendJson(res, { error: 'Forbidden' }, 403)
      if (pathname === '/api/admin/hr/employee/save') {
        const empId = String(body.employee_id || '').trim().toUpperCase()
        const fullName = String(body.full_name || '').trim()
        if (!empId || !fullName) return sendJson(res, { error: 'Employee ID and name required' }, 400)
        const id = body.id || randomUUID()
        const ex = db.prepare('SELECT id FROM hr_employees WHERE id=? OR employee_id=?').get(id, empId)
        if (ex) {
          db.prepare('UPDATE hr_employees SET full_name=?, designation=?, department=?, district=?, joining_date=?, employment_status=?, email=?, emergency_contact=?, notes=?, updated_at=? WHERE id=?')
            .run(fullName, String(body.designation || 'Reporter'), String(body.department || 'Editorial'), String(body.district || 'Hyderabad'), String(body.joining_date || ''), String(body.employment_status || 'active'), String(body.email || ''), String(body.emergency_contact || ''), String(body.notes || ''), now, ex.id)
        } else {
          db.prepare('INSERT INTO hr_employees (id, employee_id, full_name, designation, department, district, joining_date, employment_status, email, emergency_contact, notes, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
            .run(id, empId, fullName, String(body.designation || 'Reporter'), String(body.department || 'Editorial'), String(body.district || 'Hyderabad'), String(body.joining_date || new Date().toISOString().slice(0, 10)), String(body.employment_status || 'active'), String(body.email || ''), String(body.emergency_contact || ''), String(body.notes || ''), now, now)
        }
        logAudit(user, 'hr_employee_save', `${empId} — ${fullName}`, ip)
        return sendJson(res, { ok: true })
      }
      if (pathname === '/api/admin/hr/attendance/save') {
        db.prepare('INSERT INTO hr_attendance (id, employee_id, employee_name, date, status, check_in, check_out, note, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), String(body.employee_id || ''), String(body.employee_name || ''), String(body.date || new Date().toISOString().slice(0, 10)), String(body.status || 'present'), String(body.check_in || ''), String(body.check_out || ''), String(body.note || ''), now)
        return sendJson(res, { ok: true })
      }
      if (pathname === '/api/admin/hr/leave/save') {
        db.prepare('INSERT INTO hr_leave_requests (id, employee_id, employee_name, leave_type, start_date, end_date, reason, status, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), String(body.employee_id || ''), String(body.employee_name || ''), String(body.leave_type || 'casual'), String(body.start_date || ''), String(body.end_date || ''), String(body.reason || ''), String(body.status || 'pending'), now)
        return sendJson(res, { ok: true })
      }
      if (pathname === '/api/admin/hr/leave/status') {
        db.prepare('UPDATE hr_leave_requests SET status=?, reviewer_note=? WHERE id=?').run(String(body.status || 'approved'), String(body.note || ''), String(body.id || ''))
        return sendJson(res, { ok: true })
      }
      if (pathname === '/api/admin/hr/expense/save') {
        db.prepare('INSERT INTO hr_expenses (id, employee_id, employee_name, category, amount_inr, date, description, status, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), String(body.employee_id || ''), String(body.employee_name || ''), String(body.category || 'travel'), Number(body.amount_inr || 0), String(body.date || new Date().toISOString().slice(0, 10)), String(body.description || ''), 'pending', now)
        return sendJson(res, { ok: true })
      }
      if (pathname === '/api/admin/hr/equipment/save') {
        const tag = String(body.asset_tag || '').trim().toUpperCase()
        if (!tag) return sendJson(res, { error: 'Asset tag required' }, 400)
        db.prepare('INSERT OR REPLACE INTO hr_equipment (id, asset_tag, name, category, assigned_to, condition, notes, updated_at) VALUES (?,?,?,?,?,?,?,?)')
          .run(body.id || randomUUID(), tag, String(body.name || ''), String(body.category || 'camera'), String(body.assigned_to || ''), String(body.condition || 'good'), String(body.notes || ''), now)
        return sendJson(res, { ok: true })
      }
    }

    // CRM Clients, Invoices & Expenses (NO fake payment simulation)
    if (pathname.startsWith('/api/admin/crm/')) {
      if (!hasPerm(user, '*') && !hasPerm(user, 'ads')) return sendJson(res, { error: 'Forbidden' }, 403)
      if (pathname === '/api/admin/crm/client/save') {
        const name = String(body.business_name || '').trim()
        if (!name) return sendJson(res, { error: 'Business name required' }, 400)
        db.prepare('INSERT INTO crm_clients (id, business_name, contact_person, email, phone, category, status, notes, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(body.id || randomUUID(), name, String(body.contact_person || ''), String(body.email || ''), String(body.phone || ''), String(body.category || 'local_business'), String(body.status || 'lead'), String(body.notes || ''), now)
        return sendJson(res, { ok: true })
      }
      if (pathname === '/api/admin/crm/invoice/save') {
        const amt = Math.max(0, Number(body.amount_inr || 0))
        const tax = Math.max(0, Number(body.tax_inr || 0))
        const invNo = String(body.invoice_no || `TE-INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000 + 1000))}`).toUpperCase()
        db.prepare('INSERT INTO crm_invoices (id, invoice_no, client_name, client_email, item_summary, amount_inr, tax_inr, total_inr, due_date, status, payment_ref, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), invNo, String(body.client_name || ''), String(body.client_email || ''), String(body.item_summary || 'Advertising Campaign'), amt, tax, amt + tax, String(body.due_date || ''), 'draft', '', now, now)
        logAudit(user, 'crm_invoice_create', `${invNo} (${amt + tax} INR)`, ip)
        return sendJson(res, { ok: true, invoice_no: invNo })
      }
      if (pathname === '/api/admin/crm/invoice/status') {
        const status = ['draft', 'sent', 'paid', 'overdue', 'cancelled'].includes(body.status) ? body.status : 'draft'
        db.prepare('UPDATE crm_invoices SET status=?, payment_ref=?, updated_at=? WHERE id=?').run(status, String(body.payment_ref || ''), now, String(body.id || ''))
        logAudit(user, 'crm_invoice_status', `${body.id} -> ${status}`, ip)
        return sendJson(res, { ok: true })
      }
      if (pathname === '/api/admin/crm/expense/save') {
        db.prepare('INSERT INTO crm_expenses (id, title, category, amount_inr, date, vendor, notes, created_at) VALUES (?,?,?,?,?,?,?,?)')
          .run(randomUUID(), String(body.title || ''), String(body.category || 'operations'), Math.max(0, Number(body.amount_inr || 0)), String(body.date || new Date().toISOString().slice(0, 10)), String(body.vendor || ''), String(body.notes || ''), now)
        return sendJson(res, { ok: true })
      }
    }

    // Teleprompter Script Save / Delete
    if (pathname === '/api/admin/teleprompter/save') {
      const title = String(body.title || '').trim()
      if (!title) return sendJson(res, { error: 'Script title required' }, 400)
      const id = body.id || randomUUID()
      db.prepare('INSERT OR REPLACE INTO teleprompter_scripts (id, title, anchor, body, duration_sec, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?)')
        .run(id, title, String(body.anchor || 'TE LIVE Anchor'), String(body.body || ''), Math.max(10, Number(body.duration_sec || 60)), String(body.status || 'ready'), now, now)
      return sendJson(res, { ok: true, id })
    }
    if (pathname === '/api/admin/teleprompter/delete') {
      db.prepare('DELETE FROM teleprompter_scripts WHERE id=?').run(String(body.id || ''))
      return sendJson(res, { ok: true })
    }

    // Automations Save / Toggle / Test Run
    if (pathname.startsWith('/api/admin/automations/')) {
      if (!hasPerm(user, '*') && !hasPerm(user, 'settings')) return sendJson(res, { error: 'Forbidden' }, 403)
      if (pathname === '/api/admin/automations/toggle') {
        const enabled = body.enabled ? 1 : 0
        db.prepare('UPDATE automations SET enabled=? WHERE id=?').run(enabled, String(body.id || ''))
        return sendJson(res, { ok: true })
      }
      if (pathname === '/api/admin/automations/save') {
        const id = body.id || `auto-${randomBytes(3).toString('hex')}`
        db.prepare('INSERT INTO automations (id, name, trigger_event, action_type, config_json, enabled, created_at) VALUES (?,?,?,?,?,1,?)')
          .run(id, String(body.name || 'Custom Rule'), String(body.trigger_event || 'article.approved'), String(body.action_type || 'log_event'), '{}', now)
        return sendJson(res, { ok: true, id })
      }
      if (pathname === '/api/admin/automations/run') {
        const rule = db.prepare('SELECT * FROM automations WHERE id=?').get(String(body.id || ''))
        if (!rule) return sendJson(res, { error: 'Rule not found' }, 404)
        db.prepare('UPDATE automations SET last_run_at=?, run_count=run_count+1 WHERE id=?').run(now, rule.id)
        db.prepare('INSERT INTO automation_logs (id, automation_id, automation_name, status, detail, created_at) VALUES (?,?,?,?,?,?)')
          .run(randomUUID(), rule.id, rule.name, 'ok', `Manual dry-run by ${user.name} (trigger: ${rule.trigger_event})`, now)
        return sendJson(res, { ok: true })
      }
    }
  }

  return false
}
