import fs from 'node:fs'
import path from 'node:path'
import { randomBytes, randomUUID } from 'node:crypto'
import { safeParse, formatArticleRow, ROLE_LABELS, slugify, getAllSettings, logAudit } from './db.mjs'
import { genRefId, createAdminNotification } from './dynamic.mjs'

function escXml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function buildRssXml(origin, title, desc, lang, articles) {
  const items = articles.map(r => {
    const t = (lang === 'te' ? r.te_title : lang === 'hi' ? r.hi_title : r.en_title) || r.en_title || r.te_title
    const b = ((lang === 'te' ? r.te_body : lang === 'hi' ? r.hi_body : r.en_body) || r.en_body || '').slice(0, 320)
    const link = `${origin}${lang === 'en' ? '' : '/' + lang}/news/${r.slug}`
    return `    <item><title>${escXml(t)}</title><link>${escXml(link)}</link><guid>${escXml(link)}</guid><description>${escXml(b)}</description><pubDate>${new Date(r.created_at).toUTCString()}</pubDate><category>${escXml(r.cat_slug)}</category><author>${escXml(r.author_name || 'Telangana Echo Desk')}</author></item>`
  }).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${escXml(title)}</title><link>${escXml(origin)}</link><description>${escXml(desc)}</description><language>${lang}-in</language>\n${items}\n</channel></rss>`
}

export function handleDynamicGet(ctx) {
  const { req, res, pathname, parsed, db, sendJson, sendXml, getOrigin } = ctx

  // Category RSS feeds: /rss/:cat.xml
  const catRss = pathname.match(/^\/rss\/([a-z0-9-]+)\.xml$/)
  if (catRss) {
    const slug = catRss[1]
    const lang = ['te', 'hi'].includes(parsed.searchParams.get('lang')) ? parsed.searchParams.get('lang') : 'en'
    const rows = db.prepare("SELECT * FROM articles WHERE status='published' AND cat_slug=? ORDER BY created_at DESC LIMIT 40").all(slug)
    return sendXml(res, buildRssXml(getOrigin(req), `Telangana Echo — ${slug} (${lang.toUpperCase()})`, `Latest ${slug} news from Telangana Echo`, lang, rows), 'application/rss+xml; charset=utf-8')
  }

  // District RSS feeds: /rss/district/:slug.xml
  const distRss = pathname.match(/^\/rss\/district\/([a-z0-9-]+)\.xml$/)
  if (distRss) {
    const dSlug = distRss[1]
    const dist = db.prepare('SELECT * FROM districts WHERE slug=?').get(dSlug)
    const lang = ['te', 'hi'].includes(parsed.searchParams.get('lang')) ? parsed.searchParams.get('lang') : 'en'
    const rows = dist
      ? db.prepare("SELECT * FROM articles WHERE status='published' AND LOWER(district)=LOWER(?) ORDER BY created_at DESC LIMIT 40").all(dist.name_en)
      : []
    return sendXml(res, buildRssXml(getOrigin(req), `Telangana Echo — ${dist?.name_en || dSlug}`, `District news from ${dist?.name_en || dSlug}`, lang, rows), 'application/rss+xml; charset=utf-8')
  }

  // Complete Dynamic Org Bootstrap (REAL database stats only!)
  if (pathname === '/api/org/bootstrap') {
    const stats = {
      articles: db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='published'").get().c,
      reporters: db.prepare('SELECT COUNT(*) as c FROM users WHERE active=1').get().c,
      districtsCovered: db.prepare("SELECT COUNT(DISTINCT district) as c FROM articles WHERE status='published'").get().c,
      districtsTotal: db.prepare('SELECT COUNT(*) as c FROM districts WHERE active=1').get().c,
      epapers: db.prepare('SELECT COUNT(*) as c FROM epapers WHERE published=1').get().c,
      videos: db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='published' AND (video_url!='' OR is_video=1)").get().c
    }
    const departments = db.prepare('SELECT * FROM departments WHERE active=1 ORDER BY sort_order').all()
    const team = db.prepare('SELECT id, username, name, role, district, avatar, bio, created_at FROM users WHERE active=1 ORDER BY created_at ASC').all().map(u => ({
      ...u,
      slug: u.username,
      roleLabel: ROLE_LABELS[u.role] || u.role,
      articleCount: db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='published' AND (author_id=? OR author_name=?)").get(u.id, u.name).c
    }))
    const adPackages = db.prepare('SELECT * FROM ad_packages WHERE active=1 ORDER BY sort_order').all()
    const jobs = db.prepare("SELECT * FROM job_vacancies WHERE status='open' ORDER BY created_at DESC").all()
    const policies = db.prepare('SELECT slug, title_en, title_te, title_hi, body_en, body_te, body_hi, version, effective_date, updated_at FROM policies').all()
    const policyVersions = db.prepare('SELECT policy_slug, version, updated_by, created_at FROM policy_versions ORDER BY created_at DESC LIMIT 60').all()
    const corrections = db.prepare('SELECT ref_id, article_url, category, description, resolution_note, updated_at FROM correction_requests WHERE publish_public=1 OR status=? ORDER BY updated_at DESC LIMIT 40').all('Corrected')
    const factChecks = db.prepare('SELECT * FROM fact_checks ORDER BY date DESC LIMIT 40').all()
    const footerSections = db.prepare('SELECT * FROM footer_sections WHERE active=1 ORDER BY sort_order').all().map(s => ({ ...s, links: safeParse(s.links_json, []) }))
    const pages = db.prepare("SELECT * FROM pages WHERE status='published'").all().map(p => ({ ...p, sections: safeParse(p.sections_json, []) }))
    return sendJson(res, { stats, departments, team, adPackages, jobs, policies, policyVersions, corrections, factChecks, footerSections, pages, settings: getAllSettings() })
  }

  // Public Author Profile: /api/author/:slug
  const authorM = pathname.match(/^\/api\/author\/([^/]+)$/)
  if (authorM) {
    const slug = decodeURIComponent(authorM[1]).toLowerCase()
    const u = db.prepare('SELECT id, username, name, role, district, avatar, bio, created_at FROM users WHERE LOWER(username)=? AND active=1').get(slug)
    if (!u) return sendJson(res, { error: 'Author not found' }, 404)
    const articles = db.prepare("SELECT * FROM articles WHERE status='published' AND (author_id=? OR author_name=?) ORDER BY created_at DESC LIMIT 40").all(u.id, u.name).map(formatArticleRow)
    return sendJson(res, { author: { ...u, roleLabel: ROLE_LABELS[u.role] || u.role }, articles })
  }

  // Individual Job Detail: /api/jobs/:slug
  const jobM = pathname.match(/^\/api\/jobs\/([^/]+)$/)
  if (jobM) {
    const j = db.prepare('SELECT * FROM job_vacancies WHERE slug=? OR id=?').get(decodeURIComponent(jobM[1]), decodeURIComponent(jobM[1]))
    if (!j) return sendJson(res, { error: 'Vacancy not found' }, 404)
    return sendJson(res, j)
  }

  // Secure Verified Status Tracker: /api/track?ref=...&verify=...
  if (pathname === '/api/track') {
    const ref = (parsed.searchParams.get('ref') || '').trim().toUpperCase()
    const verify = (parsed.searchParams.get('verify') || '').trim().toLowerCase()
    if (!ref) return sendJson(res, { error: 'Reference ID is required.' }, 400)

    if (ref.startsWith('TE-GRV-')) {
      const r = db.prepare('SELECT ref_id, category, subject, status, priority, updates_json, email, mobile, created_at, updated_at FROM grievances WHERE UPPER(ref_id)=?').get(ref)
      if (!r) return sendJson(res, { error: 'Reference ID not found.' }, 404)
      const vDigits = verify.replace(/\D/g, '')
      const mDigits = (r.mobile || '').replace(/\D/g, '')
      const emailMatch = r.email.toLowerCase() === verify
      const phoneMatch = vDigits.length >= 6 && mDigits.length >= 6 && mDigits === vDigits
      if (!verify || (!emailMatch && !phoneMatch)) {
        return sendJson(res, { error: 'For privacy, enter the matching email or mobile number used when filing this complaint.' }, 403)
      }
      return sendJson(res, { type: 'Grievance', ref_id: r.ref_id, title: r.subject, status: r.status, category: r.category, updates: safeParse(r.updates_json, []), created_at: r.created_at, updated_at: r.updated_at })
    }
    if (ref.startsWith('TE-MSG-')) {
      const r = db.prepare('SELECT ref_id, department, subject, status, admin_note, email, phone, created_at, updated_at FROM contact_messages WHERE UPPER(ref_id)=?').get(ref)
      if (!r) return sendJson(res, { error: 'Reference ID not found.' }, 404)
      if (!verify || r.email.toLowerCase() !== verify) return sendJson(res, { error: 'Enter the matching email address to view this enquiry.' }, 403)
      return sendJson(res, { type: 'Contact Enquiry', ref_id: r.ref_id, title: r.subject, status: r.status, note: r.admin_note, created_at: r.created_at, updated_at: r.updated_at })
    }
    if (ref.startsWith('TE-JOB-')) {
      const r = db.prepare('SELECT ref_id, job_title, status, admin_note, email, created_at, updated_at FROM job_applications WHERE UPPER(ref_id)=?').get(ref)
      if (!r) return sendJson(res, { error: 'Application ID not found.' }, 404)
      if (!verify || r.email.toLowerCase() !== verify) return sendJson(res, { error: 'Enter the matching applicant email address.' }, 403)
      return sendJson(res, { type: 'Job Application', ref_id: r.ref_id, title: r.job_title, status: r.status, note: r.admin_note, created_at: r.created_at, updated_at: r.updated_at })
    }
    if (ref.startsWith('TE-ADV-')) {
      const r = db.prepare('SELECT ref_id, business_name, ad_type, status, admin_note, email, created_at, updated_at FROM ad_enquiries WHERE UPPER(ref_id)=?').get(ref)
      if (!r) return sendJson(res, { error: 'Enquiry ID not found.' }, 404)
      if (!verify || r.email.toLowerCase() !== verify) return sendJson(res, { error: 'Enter the matching business email.' }, 403)
      return sendJson(res, { type: 'Advertising Enquiry', ref_id: r.ref_id, title: `${r.business_name} (${r.ad_type})`, status: r.status, note: r.admin_note, created_at: r.created_at, updated_at: r.updated_at })
    }
    if (ref.startsWith('TE-COR-')) {
      const r = db.prepare('SELECT ref_id, category, status, resolution_note, created_at, updated_at FROM correction_requests WHERE UPPER(ref_id)=?').get(ref)
      if (!r) return sendJson(res, { error: 'Correction ID not found.' }, 404)
      return sendJson(res, { type: 'Correction Request', ref_id: r.ref_id, title: r.category, status: r.status, note: r.resolution_note, created_at: r.created_at, updated_at: r.updated_at })
    }
    if (ref.startsWith('TE-FC-')) {
      const r = db.prepare('SELECT ref_id, claim, status, admin_note, created_at, updated_at FROM fact_check_submissions WHERE UPPER(ref_id)=?').get(ref)
      if (!r) return sendJson(res, { error: 'Claim ID not found.' }, 404)
      return sendJson(res, { type: 'Fact Check Claim', ref_id: r.ref_id, title: r.claim, status: r.status, note: r.admin_note, created_at: r.created_at, updated_at: r.updated_at })
    }
    if (ref.startsWith('TE-PRV-')) {
      const r = db.prepare('SELECT ref_id, type, status, admin_note, email, created_at, updated_at FROM privacy_requests WHERE UPPER(ref_id)=?').get(ref)
      if (!r) return sendJson(res, { error: 'Privacy request ID not found.' }, 404)
      if (!verify || r.email.toLowerCase() !== verify) return sendJson(res, { error: 'Enter the matching email address.' }, 403)
      return sendJson(res, { type: 'Privacy Request', ref_id: r.ref_id, title: r.type, status: r.status, note: r.admin_note, created_at: r.created_at, updated_at: r.updated_at })
    }
    return sendJson(res, { error: 'Unknown reference ID format.' }, 404)
  }

  // Central Admin Inbox GET
  if (pathname === '/api/admin/inbox') {
    const user = ctx.getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    const contact = db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 100').all()
    const ads = db.prepare('SELECT * FROM ad_enquiries ORDER BY created_at DESC LIMIT 100').all()
    const applications = db.prepare('SELECT * FROM job_applications ORDER BY created_at DESC LIMIT 100').all()
    const corrections = db.prepare('SELECT * FROM correction_requests ORDER BY created_at DESC LIMIT 100').all()
    const grievances = db.prepare('SELECT * FROM grievances ORDER BY created_at DESC LIMIT 100').all()
    const factChecks = db.prepare('SELECT * FROM fact_check_submissions ORDER BY created_at DESC LIMIT 100').all()
    const privacy = db.prepare('SELECT * FROM privacy_requests ORDER BY created_at DESC LIMIT 100').all()
    const citizens = db.prepare('SELECT * FROM citizens ORDER BY created_at DESC LIMIT 100').all()
    const departments = db.prepare('SELECT * FROM departments ORDER BY sort_order').all()
    const adPackages = db.prepare('SELECT * FROM ad_packages ORDER BY sort_order').all()
    const jobs = db.prepare('SELECT * FROM job_vacancies ORDER BY created_at DESC').all()
    const policies = db.prepare('SELECT * FROM policies').all()
    const pages = db.prepare('SELECT * FROM pages ORDER BY slug').all().map(p => ({ ...p, sections: safeParse(p.sections_json, []) }))
    const footerSections = db.prepare('SELECT * FROM footer_sections ORDER BY sort_order').all().map(s => ({ ...s, links: safeParse(s.links_json, []) }))
    return sendJson(res, {
      counts: {
        contact: contact.length, ads: ads.length, applications: applications.length,
        corrections: corrections.length, grievances: grievances.length,
        factChecks: factChecks.length, privacy: privacy.length, citizens: citizens.length
      },
      contact, ads, applications, corrections, grievances, factChecks, privacy, citizens,
      departments, adPackages, jobs, policies, pages, footerSections
    })
  }

  return false
}

export function handleDynamicPost(ctx) {
  const { req, res, pathname, body, db, ip, sendJson, checkRate, getAuthUser, hasPerm } = ctx
  const now = Date.now()

  // Safe Document / Attachment Upload (PDF, PNG, JPG, WEBP max 6 MB)
  if (pathname === '/api/upload-doc') {
    if (!checkRate(`doc:${ip}`, 10, 300_000)) return sendJson(res, { error: 'Too many uploads. Please wait.' }, 429)
    const dataUrl = String(body.dataUrl || '')
    const m = dataUrl.match(/^data:(application\/pdf|image\/png|image\/jpeg|image\/jpg|image\/webp);base64,([A-Za-z0-9+/=]+)$/)
    if (!m) return sendJson(res, { error: 'Only PDF, PNG, JPEG, or WEBP files are accepted.' }, 400)
    const buf = Buffer.from(m[2], 'base64')
    if (buf.length > 6_000_000) return sendJson(res, { error: 'File must be 6 MB or smaller.' }, 400)
    const ext = m[1] === 'application/pdf' ? 'pdf' : (m[1].split('/')[1] === 'jpeg' ? 'jpg' : m[1].split('/')[1])
    const fname = `doc-${Date.now()}-${randomBytes(4).toString('hex')}.${ext}`
    fs.writeFileSync(path.join('uploads', fname), buf)
    return sendJson(res, { url: `/uploads/${fname}`, filename: fname })
  }

  // PUBLIC SUBMISSIONS
  if (pathname === '/api/contact/submit') {
    if (!checkRate(`msg:${ip}`, 10, 300_000)) return sendJson(res, { error: 'Please wait before submitting again.' }, 429)
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const subject = String(body.subject || '').trim()
    const message = String(body.message || '').trim()
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !subject || message.length < 5) {
      return sendJson(res, { error: 'Name, valid email, subject, and message are required.' }, 400)
    }
    const ref = genRefId('TE-MSG', db, 'contact_messages')
    db.prepare('INSERT INTO contact_messages (id, ref_id, name, email, phone, department, subject, message, attachment_url, preferred_contact, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), ref, name.slice(0, 100), email, String(body.phone || '').slice(0, 30), String(body.department || 'General Enquiry').slice(0, 80), subject.slice(0, 180), message.slice(0, 4000), String(body.attachment_url || '').slice(0, 200), String(body.preferred_contact || 'email'), 'Received', now, now)
    createAdminNotification(db, `Contact Enquiry: ${subject}`, `${name} (${body.department || 'General'}) — ${ref}`)
    return sendJson(res, { ok: true, ref_id: ref })
  }

  if (pathname === '/api/advertise/enquire') {
    if (!checkRate(`adv:${ip}`, 10, 300_000)) return sendJson(res, { error: 'Rate limit exceeded.' }, 429)
    const biz = String(body.business_name || '').trim()
    const person = String(body.contact_person || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    if (!biz || !person || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, { error: 'Business name, contact person, and valid email are required.' }, 400)
    const ref = genRefId('TE-ADV', db, 'ad_enquiries')
    db.prepare('INSERT INTO ad_enquiries (id, ref_id, business_name, contact_person, phone, email, ad_type, duration, start_date, end_date, budget, locations, notes, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), ref, biz.slice(0, 140), person.slice(0, 100), String(body.phone || '').slice(0, 30), email, String(body.ad_type || 'Homepage Banner'), String(body.duration || ''), String(body.start_date || ''), String(body.end_date || ''), String(body.budget || ''), String(body.locations || 'Hyderabad'), String(body.notes || '').slice(0, 2000), 'Received', now, now)
    createAdminNotification(db, `Ad Enquiry: ${biz}`, `${body.ad_type || 'Campaign'} — ${ref}`)
    return sendJson(res, { ok: true, ref_id: ref })
  }

  if (pathname === '/api/careers/apply') {
    if (!checkRate(`job:${ip}`, 8, 300_000)) return sendJson(res, { error: 'Rate limit exceeded.' }, 429)
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, { error: 'Applicant name and valid email are required.' }, 400)
    const ref = genRefId('TE-JOB', db, 'job_applications')
    db.prepare('INSERT INTO job_applications (id, ref_id, job_id, job_title, name, email, mobile, district, education, experience, languages, resume_url, portfolio_url, cover_letter, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), ref, String(body.job_id || ''), String(body.job_title || 'General Application'), name.slice(0, 100), email, String(body.mobile || '').slice(0, 25), String(body.district || 'Hyderabad'), String(body.education || '').slice(0, 160), String(body.experience || '').slice(0, 160), String(body.languages || 'Telugu, English').slice(0, 120), String(body.resume_url || '').slice(0, 200), String(body.portfolio_url || '').slice(0, 300), String(body.cover_letter || '').slice(0, 3000), 'Received', now, now)
    createAdminNotification(db, `Job Application: ${body.job_title || 'General'}`, `${name} (${body.district || 'Hyderabad'}) — ${ref}`)
    return sendJson(res, { ok: true, ref_id: ref })
  }

  if (pathname === '/api/fact-check/submit') {
    if (!checkRate(`fc:${ip}`, 10, 300_000)) return sendJson(res, { error: 'Rate limit exceeded.' }, 429)
    const claim = String(body.claim || '').trim()
    if (claim.length < 8) return sendJson(res, { error: 'Please describe the claim to verify.' }, 400)
    const ref = genRefId('TE-FC', db, 'fact_check_submissions')
    db.prepare('INSERT INTO fact_check_submissions (id, ref_id, claim, source_url, screenshot_url, details, contact, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), ref, claim.slice(0, 1000), String(body.source_url || '').slice(0, 400), String(body.screenshot_url || '').slice(0, 200), String(body.details || '').slice(0, 2000), String(body.contact || '').slice(0, 120), 'Under Review', now, now)
    createAdminNotification(db, `Fact Check Claim: ${ref}`, claim.slice(0, 100))
    return sendJson(res, { ok: true, ref_id: ref })
  }

  if (pathname === '/api/corrections/submit') {
    if (!checkRate(`cor:${ip}`, 10, 300_000)) return sendJson(res, { error: 'Rate limit exceeded.' }, 429)
    const desc = String(body.description || '').trim()
    if (desc.length < 6) return sendJson(res, { error: 'Please describe the mistake or correction needed.' }, 400)
    const ref = genRefId('TE-COR', db, 'correction_requests')
    db.prepare('INSERT INTO correction_requests (id, ref_id, article_url, category, description, suggested, attachment_url, contact, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), ref, String(body.article_url || '').slice(0, 400), String(body.category || 'Incorrect information').slice(0, 80), desc.slice(0, 2500), String(body.suggested || '').slice(0, 1500), String(body.attachment_url || '').slice(0, 200), String(body.contact || '').slice(0, 120), 'Submitted', now, now)
    createAdminNotification(db, `Correction Request: ${ref}`, `${body.category || 'Error'} — ${desc.slice(0, 80)}`)
    return sendJson(res, { ok: true, ref_id: ref })
  }

  if (pathname === '/api/grievance/submit') {
    if (!checkRate(`grv:${ip}`, 6, 300_000)) return sendJson(res, { error: 'Rate limit exceeded.' }, 429)
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const subject = String(body.subject || '').trim()
    const desc = String(body.description || '').trim()
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !subject || desc.length < 10) {
      return sendJson(res, { error: 'Name, valid email, subject, and detailed description are required.' }, 400)
    }
    const ref = genRefId('TE-GRV', db, 'grievances')
    const initUpdates = JSON.stringify([{ at: now, status: 'Received', note: 'Grievance received by Telangana Echo Media.' }])
    db.prepare('INSERT INTO grievances (id, ref_id, name, email, mobile, category, article_url, subject, description, attachment_url, preferred_comm, priority, status, updates_json, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), ref, name.slice(0, 100), email, String(body.mobile || '').slice(0, 25), String(body.category || 'Published news complaint').slice(0, 100), String(body.article_url || '').slice(0, 400), subject.slice(0, 200), desc.slice(0, 4000), String(body.attachment_url || '').slice(0, 200), String(body.preferred_comm || 'email'), 'normal', 'Received', initUpdates, now, now)
    createAdminNotification(db, `GRIEVANCE FILED: ${ref}`, `${subject} — ${name}`)
    return sendJson(res, { ok: true, ref_id: ref, filed_at: now })
  }

  if (pathname === '/api/privacy/request') {
    if (!checkRate(`prv:${ip}`, 6, 300_000)) return sendJson(res, { error: 'Rate limit exceeded.' }, 429)
    const email = String(body.email || '').trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(res, { error: 'Valid email is required.' }, 400)
    const ref = genRefId('TE-PRV', db, 'privacy_requests')
    db.prepare('INSERT INTO privacy_requests (id, ref_id, type, name, email, details, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(randomUUID(), ref, String(body.type || 'data_access').slice(0, 40), String(body.name || '').slice(0, 100), email, String(body.details || '').slice(0, 1500), 'Received', now, now)
    createAdminNotification(db, `Privacy Request: ${ref}`, `${body.type || 'data_access'} — ${email}`)
    return sendJson(res, { ok: true, ref_id: ref })
  }

  // PROTECTED ADMIN WEBSITE MANAGEMENT APIs
  if (pathname.startsWith('/api/admin/')) {
    const user = getAuthUser(req)
    if (!user) return false // let main server return 401

    if (pathname === '/api/admin/inbox/update') {
      const kind = String(body.kind || '')
      const id = String(body.id || '')
      const status = String(body.status || '')
      const note = String(body.note || '')
      const tableMap = {
        contact: ['contact_messages', 'admin_note'],
        ads: ['ad_enquiries', 'admin_note'],
        applications: ['job_applications', 'admin_note'],
        corrections: ['correction_requests', 'resolution_note'],
        factChecks: ['fact_check_submissions', 'admin_note'],
        privacy: ['privacy_requests', 'admin_note'],
        citizens: ['citizens', 'note']
      }
      if (kind === 'grievances') {
        const g = db.prepare('SELECT updates_json FROM grievances WHERE id=?').get(id)
        if (!g) return sendJson(res, { error: 'Not found' }, 404)
        const updates = [{ at: now, by: user.name, status, note }, ...safeParse(g.updates_json, [])]
        db.prepare('UPDATE grievances SET status=?, updates_json=?, updated_at=? WHERE id=?').run(status, JSON.stringify(updates), now, id)
        logAudit(user, 'grievance_update', `${id} -> ${status}`, ip)
        return sendJson(res, { ok: true })
      }
      const cfg = tableMap[kind]
      if (!cfg) return sendJson(res, { error: 'Unknown ticket type' }, 400)
      if (kind === 'corrections' && status === 'Corrected') {
        db.prepare(`UPDATE correction_requests SET status=?, resolution_note=?, publish_public=1, updated_at=? WHERE id=?`).run(status, note, now, id)
      } else if (kind === 'citizens') {
        db.prepare(`UPDATE citizens SET status=?, note=? WHERE id=?`).run(status, note, id)
      } else {
        db.prepare(`UPDATE ${cfg[0]} SET status=?, ${cfg[1]}=?, updated_at=? WHERE id=?`).run(status, note, now, id)
      }
      logAudit(user, 'inbox_update', `${kind}:${id} -> ${status}`, ip)
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/pages/save') {
      if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      const slug = slugify(body.slug || body.title_en, 'page')
      const existing = db.prepare('SELECT * FROM pages WHERE slug=? OR id=?').get(slug, String(body.id || ''))
      if (existing) {
        const nextVer = (existing.version || 1) + 1
        db.prepare('INSERT INTO page_revisions (id, page_id, version, content_en, saved_by, created_at) VALUES (?,?,?,?,?,?)')
          .run(randomUUID(), existing.id, existing.version || 1, existing.content_en, user.name, now)
        db.prepare('UPDATE pages SET title_en=?, title_te=?, title_hi=?, subtitle_en=?, content_en=?, content_te=?, content_hi=?, sections_json=?, status=?, version=?, updated_by=?, updated_at=? WHERE id=?')
          .run(String(body.title_en || ''), String(body.title_te || ''), String(body.title_hi || ''), String(body.subtitle_en || ''), String(body.content_en || ''), String(body.content_te || ''), String(body.content_hi || ''), JSON.stringify(body.sections || safeParse(existing.sections_json, [])), String(body.status || 'published'), nextVer, user.name, now, existing.id)
      } else {
        db.prepare('INSERT INTO pages (id, slug, title_en, title_te, title_hi, subtitle_en, content_en, content_te, content_hi, sections_json, status, version, updated_by, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?,?,?)')
          .run(randomUUID(), slug, String(body.title_en || ''), String(body.title_te || ''), String(body.title_hi || ''), String(body.subtitle_en || ''), String(body.content_en || ''), String(body.content_te || ''), String(body.content_hi || ''), JSON.stringify(body.sections || []), String(body.status || 'published'), user.name, now, now)
      }
      logAudit(user, 'page_save', slug, ip)
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/policies/save') {
      if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      const slug = String(body.slug || '')
      const ex = db.prepare('SELECT * FROM policies WHERE slug=?').get(slug)
      if (!ex) return sendJson(res, { error: 'Policy not found' }, 404)
      const verParts = String(ex.version || '1.0').split('.')
      const nextVer = `${verParts[0]}.${Number(verParts[1] || 0) + 1}`
      db.prepare('INSERT INTO policy_versions (id, policy_slug, version, body_en, updated_by, created_at) VALUES (?,?,?,?,?,?)')
        .run(randomUUID(), slug, ex.version || '1.0', ex.body_en, user.name, now)
      db.prepare('UPDATE policies SET title_en=?, body_en=?, body_te=?, body_hi=?, version=?, effective_date=?, updated_by=?, updated_at=? WHERE slug=?')
        .run(String(body.title_en || ex.title_en), String(body.body_en || ''), String(body.body_te || ''), String(body.body_hi || ''), nextVer, new Date().toISOString().slice(0, 10), user.name, now, slug)
      logAudit(user, 'policy_update', `${slug} -> v${nextVer}`, ip)
      return sendJson(res, { ok: true, version: nextVer })
    }

    if (pathname === '/api/admin/departments/save') {
      if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || slugify(body.name, 'dept')
      db.prepare('INSERT INTO departments (id, slug, name, email, phone, hours, whatsapp, contact_person, description, active) VALUES (?,?,?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET name=excluded.name, email=excluded.email, phone=excluded.phone, hours=excluded.hours, whatsapp=excluded.whatsapp, contact_person=excluded.contact_person, description=excluded.description')
        .run(id, slugify(body.name, id), String(body.name || ''), String(body.email || ''), String(body.phone || ''), String(body.hours || ''), String(body.whatsapp || ''), String(body.contact_person || ''), String(body.description || ''))
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/ad-packages/save') {
      if (!hasPerm(user, 'ads') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || `pkg-${randomBytes(3).toString('hex')}`
      db.prepare('INSERT INTO ad_packages (id, name, category, placement, duration, price_note, districts, description, active) VALUES (?,?,?,?,?,?,?,?,1) ON CONFLICT(id) DO UPDATE SET name=excluded.name, category=excluded.category, placement=excluded.placement, duration=excluded.duration, price_note=excluded.price_note, districts=excluded.districts, description=excluded.description')
        .run(id, String(body.name || ''), String(body.category || 'Digital'), String(body.placement || ''), String(body.duration || ''), String(body.price_note || 'Request quote'), String(body.districts || 'All Telangana'), String(body.description || ''))
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/jobs/save') {
      if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      const id = body.id || `job-${randomBytes(3).toString('hex')}`
      const slug = slugify(body.slug || body.title, id)
      db.prepare('INSERT INTO job_vacancies (id, slug, title, department, location, employment_type, experience, qualifications, responsibilities, skills, deadline, salary_range, status, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title, department=excluded.department, location=excluded.location, employment_type=excluded.employment_type, experience=excluded.experience, qualifications=excluded.qualifications, responsibilities=excluded.responsibilities, skills=excluded.skills, deadline=excluded.deadline, salary_range=excluded.salary_range, status=excluded.status')
        .run(id, slug, String(body.title || ''), String(body.department || 'Editorial'), String(body.location || 'Hyderabad'), String(body.employment_type || 'Full-time'), String(body.experience || ''), String(body.qualifications || ''), String(body.responsibilities || ''), String(body.skills || ''), String(body.deadline || ''), String(body.salary_range || 'Competitive'), String(body.status || 'open'), now)
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/jobs/delete') {
      if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      db.prepare('DELETE FROM job_vacancies WHERE id=?').run(String(body.id || ''))
      return sendJson(res, { ok: true })
    }

    if (pathname === '/api/admin/footer/save') {
      if (!hasPerm(user, 'settings') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
      const sections = Array.isArray(body.sections) ? body.sections : []
      sections.forEach((sec, idx) => {
        db.prepare('UPDATE footer_sections SET title=?, links_json=?, sort_order=?, active=? WHERE id=?')
          .run(String(sec.title || ''), JSON.stringify(sec.links || []), idx + 1, sec.active === false ? 0 : 1, String(sec.id))
      })
      logAudit(user, 'footer_update', `${sections.length} sections saved`, ip)
      return sendJson(res, { ok: true })
    }
  }

  return false
}
