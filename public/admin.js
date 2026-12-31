// =====================================================================
// Telangana Echo — Advanced Newsroom Management System
// Material Design 3 UI + Google Material Symbols Rounded
// Dedicated workspaces: /admin, /editor, /reporter, /admin/ai-studio,
// /admin/epaper-studio, /admin/social-studio, /admin/photo-editor,
// /admin/broadcast
// =====================================================================
(function () {
  const $ = id => document.getElementById(id)
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const ms = name => `<span class="ms" aria-hidden="true">${name}</span>`

  const L = {
    en: {
      overview: 'Dashboard', articles: 'News Management', editor: 'Article Editor', breaking: 'Breaking News',
      assignments: 'Assignments', live: 'Broadcast Control', epaper: 'e-Paper Studio', poster: 'Social Studio',
      photo: 'Photo Editor', brandkit: 'Press ID & Brand Kit', media: 'Media Library', citizens: 'Citizen Desk',
      comments: 'Comments & Errors', polls: 'Polls & Civic', categories: 'Categories', districts: 'Locations',
      users: 'Team & Roles', ads: 'Advertisements', homepage: 'Homepage Layout', settings: 'Settings',
      inbox: 'Central Inbox', pages: 'Pages & Depts', policies: 'Policies & Ethics', careers: 'Careers & Jobs', adpkgs: 'Footer & Ad Packages',
      idcards: 'ID Card Studio', health: 'System Health', audio: 'Audio Studio',
      teleprompter: 'Teleprompter Studio', hr: 'HR & Employees', crm: 'Business & CRM',
      automations: 'Automations', perf: 'Performance Centre', integrations: 'Integrations Centre',
      ai: 'Echo AI Studio', logs: 'Logs & Backups', viewSite: 'View Website', signOut: 'Sign Out'
    },
    te: {
      overview: 'డ్యాష్‌బోర్డ్', articles: 'వార్తల నిర్వహణ', editor: 'వ్యాస ఎడిటర్', breaking: 'బ్రేకింగ్ న్యూస్',
      assignments: 'అసైన్‌మెంట్లు', live: 'ప్రసార నియంత్రణ', epaper: 'ఈ-పేపర్ స్టూడియో', poster: 'సోషల్ స్టూడియో',
      photo: 'ఫోటో ఎడిటర్', brandkit: 'ప్రెస్ ID & బ్రాండ్', media: 'మీడియా లైబ్రరీ', citizens: 'సిటిజన్ డెస్క్',
      comments: 'వ్యాఖ్యలు & తప్పులు', polls: 'పోల్స్ & ఫ్యాక్ట్ చెక్', categories: 'వర్గాలు', districts: 'ప్రాంతాలు',
      users: 'బృందం & పాత్రలు', ads: 'ప్రకటనలు', homepage: 'హోమ్‌పేజీ లేఅవుట్', settings: 'సెట్టింగ్‌లు',
      inbox: 'సెంట్రల్ ఇన్‌బాక్స్', pages: 'పేజీలు & విభాగాలు', policies: 'విధానాలు', careers: 'ఉద్యోగాలు', adpkgs: 'ఫుటర్ & ప్రకటన ప్యాకేజీలు',
      idcards: 'ID కార్డ్ స్టూడియో', health: 'సిస్టమ్ హెల్త్', audio: 'ఆడియో స్టూడియో',
      teleprompter: 'టెలిప్రాంప్టర్ స్టూడియో', hr: 'HR & ఉద్యోగులు', crm: 'వ్యాపారం & CRM',
      automations: 'ఆటోమేషన్లు', perf: 'పనితీరు కేంద్రం',
      ai: 'ఎకో AI స్టూడియో', logs: 'లాగ్స్ & బ్యాకప్', viewSite: 'వెబ్‌సైట్ చూడండి', signOut: 'లాగ్ అవుట్'
    }
  }

  const EP_TEMPLATES = [
    ['classic', 'Classic Daily'], ['modern', 'Modern Daily'], ['district', 'District Edition'],
    ['breaking', 'Breaking Edition'], ['political', 'Political Special'], ['investigation', 'Investigation'],
    ['magazine', 'Sunday Magazine'], ['agriculture', 'Agriculture'], ['education', 'Education'],
    ['clipping', 'Single Clipping']
  ]

  function initialTabFromPath() {
    const p = location.pathname.replace(/\/+$/, '')
    if (p === '/admin/ai-studio' || p === '/admin/translations') return 'ai'
    if (p === '/admin/epaper-studio') return 'epaper'
    if (p === '/admin/social-studio') return 'poster'
    if (p === '/admin/photo-editor') return 'photo'
    if (p === '/admin/broadcast') return 'live'
    if (p === '/admin/audio-studio') return 'audio'
    if (p === '/admin/inbox' || p === '/admin/grievances' || p === '/admin/applications' || p === '/admin/corrections' || p === '/admin/privacy-requests') return 'inbox'
    if (p === '/admin/pages' || p === '/admin/about' || p === '/admin/contact') return 'pages'
    if (p === '/admin/policies' || p === '/admin/terms') return 'policies'
    if (p === '/admin/careers') return 'careers'
    if (p === '/admin/advertisements' || p === '/admin/footer' || p === '/admin/menus') return 'adpkgs'
    if (p === '/admin/revenue') return 'ads'
    if (p === '/admin/id-cards') return 'idcards'
    if (p === '/admin/credentials') return 'credentials'
    if (p === '/admin/performance') return 'perf'
    if (p === '/admin/integrations') return 'integrations'
    if (p === '/admin/system-health' || p === '/admin/analytics') return 'health'
    if (['/admin/studio', '/admin/teleprompter', '/admin/overlays', '/admin/programmes', '/admin/subtitles', '/admin/video-library'].includes(p)) return 'teleprompter'
    if (['/admin/hr', '/admin/employees', '/admin/attendance', '/admin/leave', '/admin/expenses', '/admin/equipment', '/admin/certificates'].includes(p)) return 'hr'
    if (['/admin/crm', '/admin/clients', '/admin/quotations', '/admin/invoices', '/admin/payments', '/admin/subscriptions'].includes(p)) return 'crm'
    if (p === '/admin/automations') return 'automations'
    if (p === '/admin/staff' || p === '/admin/reporters' || p === '/admin/users') return 'users'
    if (p === '/admin/editorial' || p === '/editor') return 'articles'
    if (p === '/admin/media') return 'media'
    if (p === '/admin/categories') return 'categories'
    if (p === '/admin/branding' || p === '/admin/settings') return 'settings'
    if (p === '/admin/backups' || p === '/admin/audit-logs') return 'logs'
    if (p === '/admin/command-centre') return 'overview'
    return 'overview'
  }

  const state = {
    data: null,
    tab: initialTabFromPath(),
    repTab: 'home', // mobile-first reporter bottom nav: home | assign | add | stories | profile
    lang: localStorage.teAdmLang || 'en',
    filter: location.pathname === '/editor' ? 'review' : 'all',
    search: '',
    editingId: null,
    selected: new Set(),
    message: '',
    isError: false,
    epSelectedIds: [],
    epEditingId: '',
    epStyle: { font: 'Georgia', size: 13, cols: 3, lineHeight: 1.5, margin: 22, accent: '#D90016' },
    aiOutput: '',
    aiProvider: '',
    photoEditor: null,
    photoSrc: '/photos.png',
    isReporterMode: location.pathname.startsWith('/reporter'),
    repEditingId: '',
    repVideoUrl: '',
    repVideoPid: '',
    repImgPid: '',
    repAiText: '',
    edAiText: '',
    edAiTarget: 'en',
    liveNotice: '',
    reviewModalId: ''
  }

  let newsroomSyncTimer = null
  let newsroomSyncSeq = -1
  let newsroomSyncBusy = false
  function connectNewsroomSSE() {
    if (newsroomSyncTimer || !state.data) return
    const poll = async () => {
      if (!state.data || document.hidden || newsroomSyncBusy) return
      newsroomSyncBusy = true
      try {
        const url = newsroomSyncSeq < 0 ? '/api/sync' : `/api/sync?since=${newsroomSyncSeq}`
        const r = await fetch(url, { cache: 'no-store' })
        if (!r.ok) return
        const j = await r.json()
        if (newsroomSyncSeq < 0) { newsroomSyncSeq = j.seq || 0; return }
        if (typeof j.seq === 'number') newsroomSyncSeq = j.seq
        const updates = (j.events || []).filter(e => e.event === 'newsroom_update' || e.event === 'breaking')
        if (!updates.length) return
        const info = updates[updates.length - 1].payload || {}
        const isEditing = (state.tab === 'editor' && !state.isReporterMode) || (state.isReporterMode && state.repTab === 'add')
        if (isEditing) {
          state.liveNotice = `Live update: ${info.title || info.type || 'Newsroom updated'}`
          const badge = $('live-sync-pill')
          if (badge) { badge.textContent = state.liveNotice; badge.classList.remove('hidden') }
          return
        }
        const data = await api('/api/admin/state')
        state.data = { ...state.data, ...data, assignments: data.assignments || [], notifications: data.notifications || [], mediaEdits: data.mediaEdits || [], aiUsage: data.aiUsage || [] }
        if (info.action === 'request_changes') {
          state.liveNotice = `Editor requested changes: ${info.note || ''}`
          state.message = state.liveNotice
          state.isError = false
        }
        render()
      } catch {
        // Quiet retry — zero ERR_CONNECTION_RESET spam
      } finally {
        newsroomSyncBusy = false
      }
    }
    poll()
    newsroomSyncTimer = setInterval(poll, 3500)
  }
  function closeNewsroomSSE() {
    if (newsroomSyncTimer) { clearInterval(newsroomSyncTimer); newsroomSyncTimer = null }
    newsroomSyncSeq = -1
  }
  window.addEventListener('pagehide', closeNewsroomSSE)

  function openReviewModal(id) {
    state.reviewModalId = id
    render()
  }

  function renderReviewModal() {
    if (!state.reviewModalId) return ''
    const p = state.data?.posts?.find(x => x.id === state.reviewModalId)
    if (!p) return ''
    return `
      <div id="rev-modal-bg" style="position:fixed;inset:0;background:rgba(15,23,42,.58);z-index:120;display:grid;place-items:center;padding:16px">
        <form id="rev-modal-form" class="panel" style="width:min(460px,100%);background:#fff;box-shadow:0 20px 50px rgba(15,23,42,.28)">
          <div class="row spread" style="margin-bottom:8px">
            <h3 style="margin:0;font-weight:800;color:var(--md-amber)">${ms('edit_note')} Request Changes</h3>
            <button type="button" class="btn btn-ghost btn-sm" id="rev-modal-cancel">×</button>
          </div>
          <p class="muted" style="font-size:13px;margin:0 0 10px">Story: <strong>${esc(p.en[0] || p.te[0] || p.hi[0] || 'Untitled')}</strong></p>
          <label class="field-label">Editor Feedback Note *</label>
          <textarea id="rev-note" rows="4" placeholder="Explain what needs correction, missing photo/source, or headline fix..." required style="width:100%"></textarea>
          <div class="row wrap" style="margin-top:12px;justify-content:flex-end;gap:8px">
            <button type="button" class="btn btn-outline btn-sm" id="rev-modal-close">Cancel</button>
            <button type="submit" class="btn btn-sm" style="background:var(--md-amber);color:#fff">${ms('send')} Send Feedback to Reporter</button>
          </div>
        </form>
      </div>`
  }

  function extractHeadline(aiText) {
    const line = String(aiText || '').split('\n').map(l => l.replace(/^[\d.*\-•#]+\s*/, '').replace(/\*\*/g, '').trim()).find(Boolean)
    return line || String(aiText || '').trim().slice(0, 140)
  }

  const t = k => (L[state.lang] || L.en)[k] || L.en[k] || k
  const can = perm => {
    const p = state.data?.user?.permissions || []
    return p.includes('*') || p.includes(perm)
  }

  function flash(msg, isError = false) {
    state.message = msg
    state.isError = isError
    render()
  }

  async function api(url, body) {
    const opts = body === undefined
      ? { method: 'GET' }
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    const r = await fetch(url, opts)
    const j = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(j.error || `Request failed (${r.status})`)
    return j
  }

  function renderLogin(errMsg = '') {
    const rep = state.isReporterMode
    $('admin-root').innerHTML = `
      <main style="min-height:100vh;display:grid;place-items:center;padding:20px;background:var(--md-navy)">
        <section class="panel" style="width:min(430px,100%);padding:30px">
          <div class="row spread" style="margin-bottom:20px">
            <div class="row">
              <img src="/logo.svg" width="46" height="46" alt="TE">
              <div>
                <strong style="font-family:var(--font-serif);font-size:21px;display:block;color:var(--md-navy)">Telangana Echo</strong>
                <small class="kicker">${rep ? 'REPORTER MOBILE DESK' : 'NEWSROOM MANAGEMENT SYSTEM'}</small>
              </div>
            </div>
            <a href="/" class="btn btn-outline btn-sm">Website</a>
          </div>
          <form id="login-form" style="display:grid;gap:8px">
            <div><label class="field-label">Username</label><input name="username" value="${rep ? 'reporter' : 'admin'}" autocomplete="username" required></div>
            <div><label class="field-label">Password</label><input name="password" type="password" autocomplete="current-password" required autofocus></div>
            <button type="submit" class="btn btn-primary btn-lg" style="margin-top:8px">${ms('login')} Sign In</button>
          </form>
          ${errMsg ? `<div class="banner-msg err" style="margin-top:12px;margin-bottom:0">${esc(errMsg)}</div>` : ''}
          <div class="row wrap" style="margin-top:14px;font-size:12px;color:var(--muted)">
            <a href="/admin" style="color:var(--md-blue);font-weight:700">Admin Console</a> •
            <a href="/editor" style="color:var(--md-blue);font-weight:700">Editor Desk</a> •
            <a href="/reporter" style="color:var(--md-red);font-weight:700">Reporter Desk</a>
          </div>
        </section>
      </main>`
    $('login-form').onsubmit = async e => {
      e.preventDefault()
      const fd = new FormData(e.target)
      try {
        const res = await api('/api/auth/login', { username: fd.get('username'), password: fd.get('password') })
        if (res.user?.role === 'reporter' && !location.pathname.startsWith('/reporter')) {
          state.isReporterMode = true
        }
        await load()
      } catch (err) {
        renderLogin(err.message)
      }
    }
  }

  async function load() {
    let data
    try {
      data = await api('/api/admin/state')
    } catch (err) {
      renderLogin(err?.message && !/unauthorized/i.test(err.message) ? err.message : '')
      return
    }
    data.assignments = Array.isArray(data.assignments) ? data.assignments : []
    data.notifications = Array.isArray(data.notifications) ? data.notifications : []
    data.mediaEdits = Array.isArray(data.mediaEdits) ? data.mediaEdits : []
    data.aiUsage = Array.isArray(data.aiUsage) ? data.aiUsage : []
    data.kpis = data.kpis || {}
    data.kpis.openAssignments = data.kpis.openAssignments ?? 0
    data.kpis.activeAds = data.kpis.activeAds ?? (data.ads || []).filter(a => a.active).length
    data.kpis.aiUsageTotal = data.kpis.aiUsageTotal ?? 0
    state.data = data
    if (state.data.user.role === 'reporter' && location.pathname === '/admin') {
      state.isReporterMode = true
    }
    if (!state.epSelectedIds.length) {
      state.epSelectedIds = state.data.posts.filter(p => p.status === 'published').slice(0, 6).map(p => p.id)
    }
    try {
      render()
      connectNewsroomSSE()
    } catch (err) {
      console.error('Admin render error:', err)
      $('admin-root').innerHTML = `<main style="padding:32px;font-family:Inter,sans-serif"><div class="panel"><h2>Dashboard Error</h2><p>${esc(err.message)}</p><p>Please restart your server (<code>npm start</code>) and hard-refresh (<code>Ctrl+Shift+R</code>).</p><button class="btn btn-primary" onclick="location.reload()">Reload</button></div></main>`
    }
  }

  function mediaThumb(img) {
    const s = String(img ?? '0')
    if (/^\d$/.test(s)) {
      const idx = Number(s)
      return `<span class="photo-sprite" style="width:100%;height:100%;background-position:${(idx % 2) * 100}% ${idx > 1 ? 100 : 0}%"></span>`
    }
    return `<img src="${esc(s)}" alt="" style="width:100%;height:100%;object-fit:cover">`
  }

  // =================================================================
  // MOBILE-FIRST REPORTER WORKSPACE (/reporter)
  // =================================================================
  function renderReporter() {
    const u = state.data.user
    const myPosts = state.data.posts.filter(p => p.authorId === u.id || p.author === u.name)
    const changesNeeded = myPosts.filter(p => p.editorNote)
    const myAssign = state.data.assignments.filter(a => !a.assigned_to || a.assigned_to === u.id || a.assigned_name === u.name)
    const offlineQueue = JSON.parse(localStorage.teOfflineDrafts || '[]')

    let content = ''
    if (state.repTab === 'home') {
      const views = myPosts.reduce((n, p) => n + (p.views || 0), 0)
      content = `
        <div class="kpi-grid" style="grid-template-columns:1fr 1fr">
          <div class="kpi-card"><small>My Stories</small><strong>${myPosts.length}</strong></div>
          <div class="kpi-card"><small>Total Views</small><strong>${views}</strong></div>
          <div class="kpi-card"><small>Assignments</small><strong>${myAssign.length}</strong></div>
          <div class="kpi-card"><small>Offline Queue</small><strong>${offlineQueue.length}</strong></div>
        </div>
        ${changesNeeded.length ? `<div class="panel" style="margin-bottom:14px;border:2px solid var(--md-amber);background:#FFFBEB">
          <strong style="color:var(--md-amber)">${ms('edit_note')} Action Required: ${changesNeeded.length} story need(s) edits</strong>
          ${changesNeeded.slice(0, 3).map(p => `<div style="margin-top:8px;padding-top:8px;border-top:1px solid #FDE68A">
            <strong style="display:block;font-size:14px">${esc(p.en[0] || p.te[0] || p.hi[0])}</strong>
            <div style="font-size:13px;color:#92400E;margin:3px 0 6px">${esc(p.editorNote)}</div>
            <button type="button" class="btn btn-sm" style="background:var(--md-amber);color:#fff" data-rep-edit="${esc(p.id)}">${ms('edit')} Edit & Resubmit</button>
          </div>`).join('')}
        </div>` : ''}
        <button type="button" class="qa-btn qa-red" style="width:100%;justify-content:center;min-height:54px;font-size:16px;margin-bottom:14px" data-reptab="add">${ms('post_add')} Submit News Now</button>
        ${offlineQueue.length ? `<div class="panel" style="margin-bottom:14px;border-color:var(--md-amber)"><strong>${offlineQueue.length} Offline Draft(s) Saved</strong><p class="muted" style="font-size:13px;margin:4px 0 8px">Sync when you have mobile data.</p><button type="button" class="btn btn-navy btn-sm" id="rep-sync">Sync Now</button></div>` : ''}
        <div class="panel">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Active Assignments</h3>
          ${myAssign.slice(0, 3).map(a => `<div style="padding:10px 0;border-bottom:1px solid var(--border)"><strong>${esc(a.title)}</strong><div class="muted" style="font-size:12px">${esc(a.district)} • Due: ${esc(a.deadline || 'Today')}</div></div>`).join('') || '<p class="muted">No active assignments.</p>'}
        </div>`
    } else if (state.repTab === 'assign') {
      content = `<div class="panel"><h3 style="margin-top:0;font-family:var(--font-serif)">My Reporting Tasks</h3>
        ${myAssign.map(a => `
          <div class="panel" style="margin-bottom:10px;background:var(--surface-2)">
            <div class="row spread"><strong>${esc(a.title)}</strong><span class="status-pill status-${esc(a.status)}">${esc(a.status)}</span></div>
            <div class="muted" style="font-size:12.5px;margin:4px 0">${esc(a.district)} ${esc(a.mandal)} • Priority: ${esc(a.priority)} • Due: ${esc(a.deadline || 'ASAP')}</div>
            <p style="font-size:13px;margin:4px 0 8px">${esc(a.instructions || '')}</p>
            <div class="row-tight">
              <button type="button" class="btn btn-navy btn-sm" data-ass-st="${esc(a.id)}" data-val="in_progress">Start</button>
              <button type="button" class="btn btn-primary btn-sm" data-ass-st="${esc(a.id)}" data-val="completed">Mark Done</button>
            </div>
          </div>`).join('') || '<p class="muted">No assignments assigned yet.</p>'}
      </div>`
    } else if (state.repTab === 'add') {
      const editPost = state.repEditingId ? state.data.posts.find(x => x.id === state.repEditingId) : null
      const savedDraft = editPost ? {
        title: editPost.en[0] || editPost.te[0] || editPost.hi[0] || '',
        body: editPost.en[1] || editPost.te[1] || editPost.hi[1] || '',
        img: editPost.img || '0',
        imgPid: editPost.imgPublicId || '',
        videoUrl: editPost.videoUrl || '',
        videoPid: editPost.videoPublicId || '',
        catSlug: editPost.catSlug || 'telangana',
        district: editPost.district || u.district,
        mandal: editPost.mandal || '',
        village: editPost.village || '',
        breaking: !!editPost.breaking
      } : JSON.parse(localStorage.teRepAuto || '{}')
      const curImg = savedDraft.img || '0'
      const curVid = state.repVideoUrl || savedDraft.videoUrl || ''
      content = `
        <form id="rep-form" class="panel" style="display:grid;gap:10px">
          <div class="row spread wrap">
            <h3 style="margin:0;font-family:var(--font-serif)">${editPost ? 'Edit & Resubmit Report' : 'Fast Ground Report Submission'}</h3>
            ${editPost ? `<button type="button" class="btn btn-outline btn-sm" id="rep-cancel-edit">New Story</button>` : ''}
          </div>
          ${editPost?.editorNote ? `<div class="banner-msg" style="background:#FFFBEB;border-color:#FCD34D;color:#92400E;margin:0"><strong>${ms('edit_note')} Editor Feedback:</strong> ${esc(editPost.editorNote)}</div>` : ''}
          <div class="row wrap" style="gap:8px">
            <label class="btn btn-navy btn-sm" style="cursor:pointer;min-height:44px">${ms('photo_camera')} Photo / Camera<input type="file" id="rep-cam" accept="image/*" capture="environment" hidden></label>
            <label class="btn btn-sm" style="cursor:pointer;min-height:44px;background:var(--md-blue);color:#fff">${ms('cloud_upload')} Upload Video<input type="file" id="rep-vid" accept="video/mp4,video/webm,video/quicktime" hidden></label>
            <button type="button" class="btn btn-sm" id="rep-voice-te" style="min-height:44px;background:var(--md-violet);color:#fff">${ms('mic')} Telugu Voice</button>
            <button type="button" class="btn btn-sm" id="rep-voice-en" style="min-height:44px;background:rgba(124,58,237,.12);color:var(--md-violet);border:1px solid var(--md-violet)">${ms('mic')} English Voice</button>
          </div>
          <div id="rep-img-status" class="muted" style="font-size:12px">${curImg && curImg !== '0' ? `Image attached: ${esc(curImg)}` : ''}${curVid ? ` • Video attached` : ''}</div>
          ${curImg && curImg !== '0' ? `<div id="rep-img-prev" class="row" style="gap:8px"><img src="${esc(curImg)}" style="height:64px;width:96px;object-fit:cover;border-radius:8px;border:1px solid #CBD5E1"><button type="button" class="btn btn-ghost btn-sm" id="rep-img-rm" style="color:var(--md-red)">Remove Photo</button></div>` : `<div id="rep-img-prev" class="hidden"></div>`}
          <div id="rep-vid-prev" class="${curVid ? '' : 'hidden'}">${curVid ? `<video src="${esc(curVid)}" controls style="width:100%;max-height:190px;border-radius:8px;background:#0F172A"></video><button type="button" class="btn btn-ghost btn-sm" id="rep-vid-rm" style="color:var(--md-red)">Remove Video</button>` : ''}</div>
          <input id="rep-img" type="hidden" value="${esc(curImg)}">
          <input id="rep-img-pid" type="hidden" value="${esc(state.repImgPid || savedDraft.imgPid || '')}">
          <input id="rep-vid-url" type="hidden" value="${esc(curVid)}">
          <input id="rep-vid-pid" type="hidden" value="${esc(state.repVideoPid || savedDraft.videoPid || '')}">
          <div><label class="field-label">Headline *</label><input id="rep-title" value="${esc(savedDraft.title || '')}" placeholder="Write or dictate headline..." required style="min-height:46px;font-size:16px"></div>
          <div><label class="field-label">News Body *</label><textarea id="rep-body" rows="6" placeholder="Type or tap Voice Typing to dictate what happened..." required style="font-size:16px">${esc(savedDraft.body || '')}</textarea></div>
          <div class="adm-grid-2">
            <div><label class="field-label">Category *</label><select id="rep-cat" style="min-height:44px">${state.data.categories.map(c => `<option value="${esc(c.slug)}" ${savedDraft.catSlug === c.slug ? 'selected' : ''}>${esc(c.name_en)} (${esc(c.name_te)})</option>`).join('')}</select></div>
            <div><label class="field-label">District *</label><select id="rep-dist" style="min-height:44px">${state.data.districts.map(d => `<option value="${esc(d.name_en)}" ${(savedDraft.district || u.district) === d.name_en ? 'selected' : ''}>${esc(d.name_en)}</option>`).join('')}</select></div>
          </div>
          <div class="adm-grid-2">
            <input id="rep-mandal" value="${esc(savedDraft.mandal || '')}" placeholder="Mandal / Area" style="min-height:44px">
            <input id="rep-village" value="${esc(savedDraft.village || '')}" placeholder="Village / Ward" style="min-height:44px">
          </div>
          <label class="row" style="font-size:14px;font-weight:600"><input id="rep-brk" type="checkbox" ${savedDraft.breaking ? 'checked' : ''} style="width:20px;height:20px"> Mark as Urgent / Breaking</label>
          <div class="row wrap" style="gap:8px">
            <button type="button" class="btn btn-outline btn-sm" data-rep-ai="writer" style="min-height:42px;color:var(--md-violet);border-color:var(--md-violet)">${ms('auto_awesome')} AI Write Post</button>
            <button type="button" class="btn btn-outline btn-sm" data-rep-ai="headline" style="min-height:42px;color:var(--md-violet);border-color:var(--md-violet)">AI Headlines</button>
            <button type="button" class="btn btn-outline btn-sm" data-rep-ai="translate" data-target="te" style="min-height:42px;color:var(--md-violet);border-color:var(--md-violet)">→ తెలుగు</button>
          </div>
          <div id="rep-ai-box" class="panel ${state.repAiText ? '' : 'hidden'}" style="background:var(--surface-2);font-size:13px">
            <div id="rep-ai-txt" style="white-space:pre-wrap;margin-bottom:8px">${esc(state.repAiText || '')}</div>
            <div class="row wrap" style="gap:6px">
              <button type="button" class="btn btn-outline btn-sm" id="rep-ai-use-head">Use as Headline</button>
              <button type="button" class="btn btn-navy btn-sm" id="rep-ai-use-body">Insert into Body</button>
            </div>
          </div>
          <div class="row wrap" style="gap:8px">
            <button type="button" class="btn btn-navy" id="rep-save-offline" style="min-height:44px">Save Offline Draft</button>
            <button type="submit" class="btn btn-primary" style="min-height:44px;flex:1">${ms('send')} ${editPost ? 'Resubmit for Review' : 'Send for Review'}</button>
          </div>
        </form>`
    } else if (state.repTab === 'stories') {
      content = `<div class="panel"><h3 style="margin-top:0;font-family:var(--font-serif)">My Submitted Stories (${myPosts.length})</h3>
        ${myPosts.map(p => `<div style="padding:12px 0;border-bottom:1px solid var(--border)">
          <div class="row spread wrap" style="gap:8px"><strong>${esc(p.en[0] || p.te[0] || p.hi[0])}</strong><span class="status-pill status-${esc(p.status)}">${esc(p.status)}</span></div>
          <small class="muted">${esc(p.district)} • ${p.views || 0} views${p.videoUrl ? ' • Video attached' : ''}</small>
          ${p.editorNote ? `<div style="margin-top:6px;padding:8px 10px;border-radius:10px;background:#FFFBEB;border:1px solid #FCD34D;color:#92400E;font-size:12.5px"><strong>Editor Feedback:</strong> ${esc(p.editorNote)}</div>` : ''}
          ${p.status !== 'published' ? `<div style="margin-top:6px"><button type="button" class="btn btn-outline btn-sm" data-rep-edit="${esc(p.id)}">${ms('edit')} Edit & Resubmit</button></div>` : ''}
        </div>`).join('') || '<p class="muted">You have not submitted any stories yet.</p>'}
      </div>`
    } else if (state.repTab === 'profile') {
      content = `<div class="panel" style="text-align:center">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Digital Company Press ID</h3>
        <canvas id="rep-id-canvas" style="max-width:260px;width:100%;height:auto;border-radius:10px;box-shadow:var(--shadow-md);margin:8px auto"></canvas>
        <div class="row wrap" style="justify-content:center;margin-top:12px">
          <button type="button" class="btn btn-primary btn-sm" id="rep-id-dl">${ms('download')} Download ID</button>
          <a href="/" class="btn btn-outline btn-sm">Website</a>
          <button type="button" class="btn btn-navy btn-sm" id="rep-logout">${ms('logout')} Sign Out</button>
        </div>
      </div>`
    }

    $('admin-root').innerHTML = `
      <div class="rep-shell">
        <header class="rep-header">
          <div class="row"><img src="/logo.svg" width="38" height="38" alt="TE"><div><strong style="display:block;font-family:var(--font-serif);font-size:18px">Telangana Echo</strong><small style="color:#94A3B8">${esc(u.name)} • ${esc(u.roleLabel)}</small></div></div>
          <button type="button" class="btn btn-sm" style="background:rgba(255,255,255,.14);color:#fff" id="rep-switch-full">Full Desk</button>
        </header>
        ${state.message ? `<div class="banner-msg ${state.isError ? 'err' : ''}">${esc(state.message)}</div>` : ''}
        ${content}
      </div>
      <nav class="rep-bnav" aria-label="Reporter navigation">
        <button type="button" data-reptab="home" class="${state.repTab === 'home' ? 'active' : ''}">${ms('home')}<span>Home</span></button>
        <button type="button" data-reptab="assign" class="${state.repTab === 'assign' ? 'active' : ''}">${ms('assignment')}<span>Tasks</span></button>
        <button type="button" data-reptab="add" class="rep-add-fab" aria-label="Add News">${ms('add_circle')}</button>
        <button type="button" data-reptab="stories" class="${state.repTab === 'stories' ? 'active' : ''}">${ms('article')}<span>My Stories</span></button>
        <button type="button" data-reptab="profile" class="${state.repTab === 'profile' ? 'active' : ''}">${ms('person')}<span>Profile</span></button>
      </nav>`
    bindReporterEvents()
  }

  function bindReporterEvents() {
    document.querySelectorAll('[data-reptab]').forEach(b => b.onclick = () => { state.repTab = b.dataset.reptab; if (state.repTab !== 'add') state.repEditingId = ''; state.message = ''; render() })
    document.querySelectorAll('[data-rep-edit]').forEach(b => b.onclick = () => {
      state.repEditingId = b.dataset.repEdit
      state.repImgPid = ''
      state.repVideoUrl = ''
      state.repVideoPid = ''
      state.repAiText = ''
      state.repTab = 'add'
      state.message = ''
      render()
    })
    $('rep-cancel-edit')?.addEventListener('click', () => { state.repEditingId = ''; state.repVideoUrl = ''; state.repVideoPid = ''; state.repImgPid = ''; render() })
    $('rep-switch-full')?.addEventListener('click', () => { state.isReporterMode = false; render() })
    $('rep-logout')?.addEventListener('click', async () => { closeNewsroomSSE(); await api('/api/auth/logout', {}); state.data = null; renderLogin('Signed out.') })
    document.querySelectorAll('[data-ass-st]').forEach(b => b.onclick = async () => {
      await api('/api/admin/assignments/save', { id: b.dataset.assSt, status: b.dataset.val })
      await load(); flash('Assignment status updated.')
    })

    // Camera / photo upload (Cloudinary or local uploads/)
    $('rep-cam')?.addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return
      $('rep-img-status').textContent = 'Uploading photo…'
      const r = new FileReader()
      r.onload = async () => {
        try {
          const x = await api('/api/admin/upload', { filename: f.name, dataUrl: r.result })
          $('rep-img').value = x.url
          $('rep-img-pid').value = x.publicId || ''
          state.repImgPid = x.publicId || ''
          $('rep-img-status').textContent = `Photo uploaded (${x.provider === 'cloudinary' ? 'Cloudinary CDN' : 'Local'}): ${x.filename}`
          const prev = $('rep-img-prev')
          if (prev) { prev.classList.remove('hidden'); prev.innerHTML = `<img src="${esc(x.url)}" style="height:64px;width:96px;object-fit:cover;border-radius:8px;border:1px solid #CBD5E1"><button type="button" class="btn btn-ghost btn-sm" id="rep-img-rm" style="color:var(--md-red)">Remove Photo</button>`; $('rep-img-rm').onclick = () => { $('rep-img').value = '0'; $('rep-img-pid').value = ''; state.repImgPid = ''; prev.classList.add('hidden') } }
          saveAuto()
        } catch (err) { $('rep-img-status').textContent = err.message }
      }
      r.readAsDataURL(f)
    })
    $('rep-img-rm')?.addEventListener('click', () => { $('rep-img').value = '0'; $('rep-img-pid').value = ''; state.repImgPid = ''; $('rep-img-prev')?.classList.add('hidden') })

    // Video upload (Cloudinary or local uploads/)
    $('rep-vid')?.addEventListener('change', e => {
      const f = e.target.files[0]; if (!f) return
      $('rep-img-status').textContent = 'Uploading video… please wait'
      const r = new FileReader()
      r.onload = async () => {
        try {
          const x = await api('/api/admin/upload', { filename: f.name, dataUrl: r.result })
          $('rep-vid-url').value = x.url
          $('rep-vid-pid').value = x.publicId || ''
          state.repVideoUrl = x.url
          state.repVideoPid = x.publicId || ''
          $('rep-img-status').textContent = `Video uploaded (${x.provider === 'cloudinary' ? 'Cloudinary CDN' : 'Local'}): ${x.filename}`
          const vp = $('rep-vid-prev')
          if (vp) { vp.classList.remove('hidden'); vp.innerHTML = `<video src="${esc(x.url)}" controls style="width:100%;max-height:190px;border-radius:8px;background:#0F172A"></video><button type="button" class="btn btn-ghost btn-sm" id="rep-vid-rm" style="color:var(--md-red)">Remove Video</button>`; $('rep-vid-rm').onclick = () => { $('rep-vid-url').value = ''; $('rep-vid-pid').value = ''; state.repVideoUrl = ''; state.repVideoPid = ''; vp.classList.add('hidden') } }
        } catch (err) { $('rep-img-status').textContent = err.message }
      }
      r.readAsDataURL(f)
    })
    $('rep-vid-rm')?.addEventListener('click', () => { $('rep-vid-url').value = ''; $('rep-vid-pid').value = ''; state.repVideoUrl = ''; state.repVideoPid = ''; $('rep-vid-prev')?.classList.add('hidden') })

    // Voice typing (Telugu / English Web SpeechRecognition)
    const startVoice = langCode => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition
      if (!SR) return flash('Voice typing requires Chrome / Edge / Android browser.', true)
      const rec = new SR()
      rec.lang = langCode
      rec.interimResults = false
      rec.onresult = ev => {
        const txt = ev.results[0][0].transcript
        if (!$('rep-title').value.trim()) $('rep-title').value = txt
        else $('rep-body').value += ($('rep-body').value ? ' ' : '') + txt
        saveAuto()
      }
      rec.start()
      flash(`Listening (${langCode})… speak now.`)
    }
    $('rep-voice-te')?.addEventListener('click', () => startVoice('te-IN'))
    $('rep-voice-en')?.addEventListener('click', () => startVoice('en-IN'))

    const saveAuto = () => {
      if (!$('rep-title')) return
      localStorage.teRepAuto = JSON.stringify({ title: $('rep-title').value, body: $('rep-body').value, img: $('rep-img').value })
    }
    $('rep-title')?.addEventListener('input', saveAuto)
    $('rep-body')?.addEventListener('input', saveAuto)

    $('rep-save-offline')?.addEventListener('click', () => {
      const q = JSON.parse(localStorage.teOfflineDrafts || '[]')
      q.push({ title: $('rep-title').value, body: $('rep-body').value, catSlug: $('rep-cat').value, district: $('rep-dist').value, img: $('rep-img').value, at: Date.now() })
      localStorage.teOfflineDrafts = JSON.stringify(q)
      localStorage.removeItem('teRepAuto')
      flash('Saved to offline draft queue!')
    })
    $('rep-sync')?.addEventListener('click', async () => {
      const q = JSON.parse(localStorage.teOfflineDrafts || '[]')
      for (const d of q) {
        const isTe = /[\u0C00-\u0C7F]/.test(d.title + d.body)
        await api('/api/admin/post/save', { catSlug: d.catSlug, district: d.district, img: d.img || '0', en: isTe ? ['', ''] : [d.title, d.body], te: isTe ? [d.title, d.body] : ['', ''], status: 'review' })
      }
      localStorage.removeItem('teOfflineDrafts')
      await load(); flash('Offline drafts synced to editorial desk!')
    })

    document.querySelectorAll('[data-rep-ai]').forEach(btn => btn.onclick = async () => {
      const box = $('rep-ai-box'), txt = $('rep-ai-txt')
      box.classList.remove('hidden'); txt.textContent = 'Asking Echo AI…'
      try {
        const src = `${$('rep-title').value}\n${$('rep-body').value}`.trim()
        const r = await api('/api/admin/ai', {
          task: btn.dataset.repAi,
          target: btn.dataset.target,
          text: src,
          lang: /[\u0C00-\u0C7F]/.test(src) ? 'te' : 'en'
        })
        state.repAiText = r.result
        txt.textContent = r.result
      } catch (err) { txt.textContent = err.message }
    })
    $('rep-ai-use-head')?.addEventListener('click', () => {
      const h = extractHeadline($('rep-ai-txt')?.textContent || state.repAiText)
      if (h && $('rep-title')) { $('rep-title').value = h; saveAuto(); flash('Headline inserted!') }
    })
    $('rep-ai-use-body')?.addEventListener('click', () => {
      const bodyTxt = ($('rep-ai-txt')?.textContent || state.repAiText || '').trim()
      if (bodyTxt && $('rep-body')) { $('rep-body').value = bodyTxt; saveAuto(); flash('Draft inserted into news body!') }
    })

    $('rep-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const title = $('rep-title').value.trim(), body = $('rep-body').value.trim()
      const isTe = /[\u0C00-\u0C7F]/.test(title + body)
      const isHi = !isTe && /[\u0900-\u097F]/.test(title + body)
      await api('/api/admin/post/save', {
        id: state.repEditingId || undefined,
        catSlug: $('rep-cat').value, district: $('rep-dist').value,
        mandal: $('rep-mandal').value, village: $('rep-village').value,
        img: $('rep-img').value || '0',
        imgPublicId: $('rep-img-pid')?.value || '',
        videoUrl: $('rep-vid-url')?.value || '',
        videoPublicId: $('rep-vid-pid')?.value || '',
        en: (!isTe && !isHi) ? [title, body] : ['', ''],
        te: isTe ? [title, body] : ['', ''],
        hi: isHi ? [title, body] : ['', ''],
        breaking: $('rep-brk').checked,
        status: 'review'
      })
      localStorage.removeItem('teRepAuto')
      state.repEditingId = ''
      state.repImgPid = ''
      state.repVideoUrl = ''
      state.repVideoPid = ''
      state.repAiText = ''
      state.repTab = 'stories'
      await load(); flash('Story submitted to Editorial Desk for review!')
    })

    if ($('rep-id-canvas') && window.TE_POSTER) {
      const u = state.data.user
      window.TE_POSTER.renderPressIdCard($('rep-id-canvas'), {
        name: u.name, role: u.roleLabel, district: u.district || 'Hyderabad',
        idNo: `TE-${u.id.slice(-5).toUpperCase()}`, blood: 'O+', valid: 'Dec 2027'
      })
      $('rep-id-dl').onclick = () => window.TE_POSTER.downloadCanvas($('rep-id-canvas'), `te-id-${u.username}.png`)
    }
  }

  // =================================================================
  // MAIN ADMIN / EDITOR / STUDIO VIEWS
  // =================================================================
  function viewOverview() {
    const k = state.data.kpis
    const u = state.data.user
    const hr = Number(new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }))
    const greet = hr < 12 ? 'Good Morning' : hr < 17 ? 'Good Afternoon' : 'Good Evening'
    const istNow = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) + ' IST'
    const pendingList = state.data.posts.filter(p => p.status === 'review')
    const latestEp = state.data.epapers?.[0]
    const hist = state.data.statsHistory || []
    const maxV = Math.max(10, ...hist.map(h => h.views || 0))
    return `
      <div class="adm-hero-greet">
        <div>
          <h2>${greet}, ${esc(u.name.split(' ')[0])}</h2>
          <p>${esc(istNow)} • Live newsroom connected to SQLite</p>
        </div>
        <div class="row wrap" style="gap:8px">
          <button type="button" class="qa-btn qa-red" data-tab="editor">${ms('post_add')} Create New Story</button>
          <button type="button" class="qa-btn qa-violet" data-tab="ai">${ms('auto_awesome')} Echo AI</button>
        </div>
      </div>
      <div class="kpi-grid">
        <button type="button" class="kpi-card" data-tab="articles"><small>${ms('article')} Total Published</small><strong>${k.totalArticles}</strong><span>Live on website</span></button>
        <button type="button" class="kpi-card" data-tab="articles"><small>${ms('pending_actions')} Pending Reviews</small><strong style="color:var(--md-amber)">${k.reviewArticles}</strong><span>Click to review</span></button>
        <button type="button" class="kpi-card" data-tab="health"><small>${ms('monitoring')} Today's Views</small><strong>${k.todayViews}</strong><span>Total: ${k.totalViewsAllTime}</span></button>
        <button type="button" class="kpi-card" data-tab="hr"><small>${ms('groups')} Active Team</small><strong>${k.totalUsers}</strong><span>Newsroom accounts</span></button>
        <button type="button" class="kpi-card" data-tab="assignments"><small>${ms('assignment')} Open Assignments</small><strong>${k.openAssignments}</strong><span>Field tasks</span></button>
        <button type="button" class="kpi-card" data-tab="health"><small>${ms('visibility')} Active Readers</small><strong style="color:var(--md-green)">${k.liveReaders}</strong><span>Live presence</span></button>
      </div>
      <div class="adm-split">
        <div class="panel">
          <div class="row spread" style="margin-bottom:12px">
            <h3 style="margin:0;font-weight:800;color:var(--md-navy)">Editorial Review Queue (${pendingList.length})</h3>
            <button type="button" class="btn btn-outline btn-sm" data-tab="articles">View All News</button>
          </div>
          ${pendingList.slice(0, 6).map(p => `
            <div class="row spread wrap" style="padding:12px 0;border-bottom:1px solid #E2E8F0;gap:10px">
              <div style="flex:1;min-width:200px">
                <span class="status-pill status-review">${esc(p.district)} • ${esc(p.catSlug)}</span>
                <strong style="display:block;font-size:15px;margin-top:4px">${esc(p.en[0] || p.te[0])}</strong>
                <small class="muted">By ${esc(p.author || 'Reporter')}</small>
              </div>
          <div class="row-tight">
            <button type="button" class="btn btn-sm" style="background:var(--md-blue);color:#fff" data-edit="${esc(p.id)}">${ms('edit')} Edit</button>
            ${can('articles:publish') ? `<button type="button" class="btn btn-sm" style="background:var(--md-amber);color:#fff" data-req-changes="${esc(p.id)}">${ms('edit_note')} Request Changes</button><button type="button" class="btn btn-sm" style="background:var(--md-green);color:#fff" data-quick-pub="${esc(p.id)}">${ms('publish')} Publish</button>` : ''}
          </div>
            </div>`).join('') || '<div class="muted" style="padding:20px 0;text-align:center">Review queue is all caught up — zero pending stories!</div>'}
        </div>
        <div style="display:grid;gap:14px">
          <div class="panel">
            <h3 style="margin:0 0 10px;font-weight:800;color:var(--md-navy)">Today's e-Paper</h3>
            <div style="background:#FCFAF5;border:1px solid #CFC8B8;border-radius:10px;padding:12px;text-align:center;margin-bottom:10px">
              <strong style="font-family:'Noto Sans Telugu',serif;color:var(--md-red);font-size:20px;display:block">తెలంగాణ ఎకో</strong>
              <small class="muted">${esc(latestEp?.date || new Date().toISOString().slice(0, 10))} • ${esc(latestEp?.district || 'All Telangana')}</small>
            </div>
            <button type="button" class="qa-btn qa-blue" style="width:100%;justify-content:center" data-tab="epaper">${ms('newspaper')} Open e-Paper Studio</button>
          </div>
          <div class="panel">
            <h3 style="margin:0 0 10px;font-weight:800;color:var(--md-navy)">Quick Actions</h3>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
              <button type="button" class="qa-btn qa-amber" data-tab="breaking">${ms('campaign')} Breaking</button>
              <button type="button" class="qa-btn qa-navy" data-tab="photo">${ms('tune')} Photo Edit</button>
              <button type="button" class="qa-btn qa-red" data-tab="live">${ms('live_tv')} Go Live</button>
              <button type="button" class="qa-btn qa-blue" data-tab="poster">${ms('share')} Poster</button>
            </div>
          </div>
        </div>
      </div>
      <div class="panel">
        <h3 style="margin:0 0 12px;font-weight:800;color:var(--md-navy)">Daily Views (Real SQLite Analytics)</h3>
        ${hist.length ? `<svg viewBox="0 0 420 140" style="width:100%;height:150px">${hist.map((h, i) => {
          const bw = Math.max(12, Math.floor(380 / hist.length) - 8)
          const bh = Math.max(4, Math.round(((h.views || 0) / maxV) * 100))
          const x = 20 + i * (380 / hist.length)
          return `<rect x="${x}" y="${115 - bh}" width="${bw}" height="${bh}" rx="4" fill="#0F172A"/><text x="${x + bw / 2}" y="132" text-anchor="middle" font-size="9" fill="#64748B">${esc(h.date.slice(5))}</text><text x="${x + bw / 2}" y="${110 - bh}" text-anchor="middle" font-size="9" fill="#DC2626" font-weight="700">${h.views}</text>`
        }).join('')}</svg>` : '<p class="muted">Views appear once readers visit articles.</p>'}
      </div>`
  }

  function viewArticles() {
    const q = state.search.toLowerCase().trim()
    const items = state.data.posts.filter(p => {
      if (state.filter !== 'all' && p.status !== state.filter) return false
      if (q && !`${p.en[0]} ${p.te[0]} ${p.district} ${p.catSlug}`.toLowerCase().includes(q)) return false
      return true
    })
    return `
      <div class="panel" style="margin-bottom:14px">
        <div class="row wrap spread">
          <div class="row wrap">
            ${['all', 'published', 'review', 'draft', 'scheduled', 'trashed'].map(f => `<button type="button" class="btn btn-sm ${state.filter === f ? 'btn-navy' : 'btn-outline'}" data-filter="${f}">${f.toUpperCase()}</button>`).join('')}
          </div>
          <div class="row wrap">
            <input id="art-search" placeholder="Search headlines..." value="${esc(state.search)}" style="width:200px;min-height:36px;margin:0">
            <button type="button" class="btn btn-primary btn-sm" data-tab="editor">${ms('post_add')} New Story</button>
          </div>
        </div>
        <div class="row wrap" style="margin-top:10px">
          ${can('articles:publish') ? `<button type="button" class="btn btn-outline btn-sm" data-bulk="publish">Publish</button><button type="button" class="btn btn-outline btn-sm" data-bulk="unpublish">Draft</button><button type="button" class="btn btn-outline btn-sm" data-bulk="breaking_on">Breaking On</button>` : ''}
          <button type="button" class="btn btn-outline btn-sm" data-bulk="trash">Trash</button>
          <button type="button" class="btn btn-outline btn-sm" data-bulk="restore">Restore</button>
          ${can('articles:delete') ? `<button type="button" class="btn btn-outline btn-sm" style="color:var(--md-red)" data-bulk="purge">Delete Forever</button>` : ''}
        </div>
      </div>
      <div class="adm-table-wrap"><table class="adm-table"><thead><tr><th></th><th>Headline</th><th>Category</th><th>District</th><th>Status</th><th>Views</th><th>Actions</th></tr></thead><tbody>
        ${items.map(p => `<tr>
          <td><input type="checkbox" data-sel="${esc(p.id)}" ${state.selected.has(p.id) ? 'checked' : ''} style="width:auto"></td>
          <td><strong>${esc(p.en[0] || p.te[0] || p.hi[0] || 'Untitled')}</strong><div class="muted" style="font-size:11.5px">${esc(p.te[0] || '')}</div></td>
          <td>${esc(p.catSlug)}</td><td>${esc(p.district)}</td>
          <td><span class="status-pill status-${esc(p.status)}">${esc(p.status)}</span></td>
          <td>${p.views || 0}</td>
          <td><div class="row-tight"><button type="button" class="btn btn-sm" style="background:var(--md-blue);color:#fff" data-edit="${esc(p.id)}">${ms('edit')} Edit</button><button type="button" class="btn btn-sm" style="background:#059669;color:#fff" data-oneclick="${esc(p.id)}">${ms('bolt')} OneClick</button><button type="button" class="btn btn-sm" style="background:#071B38;color:#fff" data-newspaper="${esc(p.id)}">${ms('newspaper')} Newspaper</button><button type="button" class="btn btn-outline btn-sm" data-poster="${esc(p.id)}">Poster</button></div></td>
        </tr>`).join('') || '<tr><td colspan="7" class="muted">No articles match this filter.</td></tr>'}
      </tbody></table></div>`
  }

  function viewEditor() {
    const p = state.data.posts.find(x => x.id === state.editingId) || {
      catSlug: 'telangana', district: 'Hyderabad', location: 'Hyderabad', img: '0', author: state.data.user.name,
      en: ['', ''], te: ['', ''], hi: ['', ''], enSub: '', teSub: '', hiSub: '', allowComments: true, sources: []
    }
    return `
      <form id="editor-form" class="panel">
        <div class="row spread wrap" style="margin-bottom:12px">
          <h3 style="margin:0;font-family:var(--font-serif)">${p.id ? 'Edit Article' : 'New Article'}</h3>
          <div class="row wrap" style="gap:6px">
            <span id="ed-stats-pill" class="status-pill status-draft">0 words • 1 min read</span>
            <span id="live-sync-pill" class="status-pill status-review ${state.liveNotice ? '' : 'hidden'}">${esc(state.liveNotice)}</span>
            <button type="button" class="btn btn-outline btn-sm" data-tab="articles">Back to Articles</button>
          </div>
        </div>
        ${p.editorNote ? `<div class="banner-msg" style="background:#FFFBEB;border-color:#FCD34D;color:#92400E"><strong>${ms('edit_note')} Editor Note:</strong> ${esc(p.editorNote)}</div>` : ''}
        <div class="adm-grid-3">
          <div><label class="field-label">Category</label><select id="ed-cat">${state.data.categories.map(c => `<option value="${esc(c.slug)}" ${p.catSlug === c.slug ? 'selected' : ''}>${esc(c.name_en)} (${esc(c.name_te)})</option>`).join('')}</select></div>
          <div><label class="field-label">District</label><select id="ed-dist">${state.data.districts.map(d => `<option value="${esc(d.name_en)}" ${p.district === d.name_en ? 'selected' : ''}>${esc(d.name_en)}</option>`).join('')}</select></div>
          <div><label class="field-label">Reporter</label><input id="ed-author" value="${esc(p.author || '')}"></div>
        </div>
        <div class="adm-grid-2">
          <div><label class="field-label">Cover Image URL / Upload / 0-3</label><input id="ed-img" value="${esc(p.img || '0')}"><input id="ed-img-pid" type="hidden" value="${esc(p.imgPublicId || '')}"></div>
          <div><label class="field-label">Image Credit</label><input id="ed-credit" value="${esc(p.imgCredit || '')}"></div>
        </div>
        <div class="adm-grid-2" style="margin-bottom:10px">
          <div>
            <div class="dropzone" id="ed-drop">${ms('add_photo_alternate')} Upload Cover Image (Cloudinary / Local)<input id="ed-file" type="file" accept="image/*" hidden></div>
            <div id="ed-img-prev" style="margin-top:6px">${p.img && !/^[0-3]$/.test(String(p.img)) ? `<div class="row" style="gap:8px"><img src="${esc(p.img)}" style="height:56px;width:88px;object-fit:cover;border-radius:8px;border:1px solid #CBD5E1"><button type="button" class="btn btn-ghost btn-sm" id="ed-img-rm" style="color:var(--md-red)">Remove Image</button></div>` : ''}</div>
          </div>
          <div>
            <div class="dropzone" id="ed-vid-drop">${ms('videocam')} Upload Video (MP4 / WEBM — Cloudinary / Local)<input id="ed-vid-file" type="file" accept="video/mp4,video/webm,video/quicktime" hidden></div>
            <input id="ed-vid-url" placeholder="Or paste video URL (Cloudinary / YouTube / MP4)" value="${esc(p.videoUrl || '')}" style="margin-top:6px">
            <input id="ed-vid-pid" type="hidden" value="${esc(p.videoPublicId || '')}">
            <div id="ed-vid-prev" style="margin-top:6px">${p.videoUrl ? `<video src="${esc(p.videoUrl)}" controls style="width:100%;max-height:130px;border-radius:8px;background:#0F172A"></video><button type="button" class="btn btn-ghost btn-sm" id="ed-vid-rm" style="color:var(--md-red)">Remove Video</button>` : ''}</div>
          </div>
        </div>
        <div class="adm-grid-3" style="margin-top:12px">
          <div class="panel" style="padding:12px;background:var(--surface-2)"><strong>English</strong><input id="ed-en0" placeholder="Headline" value="${esc(p.en[0] || '')}"><input id="ed-en-sub" placeholder="Subheadline" value="${esc(p.enSub || '')}"><textarea id="ed-en1" rows="8" placeholder="Body...">${esc(p.en[1] || '')}</textarea></div>
          <div class="panel" style="padding:12px;background:var(--surface-2)"><strong>తెలుగు</strong><input id="ed-te0" placeholder="శీర్షిక" value="${esc(p.te[0] || '')}"><input id="ed-te-sub" placeholder="ఉప శీర్షిక" value="${esc(p.teSub || '')}"><textarea id="ed-te1" rows="8" placeholder="వార్తా పాఠ్యం...">${esc(p.te[1] || '')}</textarea></div>
          <div class="panel" style="padding:12px;background:var(--surface-2)"><strong>हिन्दी</strong><input id="ed-hi0" placeholder="शीर्षक" value="${esc(p.hi[0] || '')}"><input id="ed-hi-sub" placeholder="उपशीर्षक" value="${esc(p.hiSub || '')}"><textarea id="ed-hi1" rows="8" placeholder="समाचार...">${esc(p.hi[1] || '')}</textarea></div>
        </div>
        <div class="row wrap" style="margin:12px 0;gap:14px;font-size:13px;font-weight:600">
          <label class="row-tight"><input id="ed-feat" type="checkbox" ${p.featured ? 'checked' : ''} style="width:auto"> Featured</label>
          <label class="row-tight"><input id="ed-brk" type="checkbox" ${p.breaking ? 'checked' : ''} style="width:auto"> Breaking</label>
          <label class="row-tight"><input id="ed-gnd" type="checkbox" ${p.isGroundReport ? 'checked' : ''} style="width:auto"> Ground Report</label>
          <label class="row-tight"><input id="ed-inv" type="checkbox" ${p.isInvestigation ? 'checked' : ''} style="width:auto"> Investigation</label>
          <label class="row-tight"><input id="ed-comm" type="checkbox" ${p.allowComments !== false ? 'checked' : ''} style="width:auto"> Comments</label>
        </div>
        <div id="ed-ai-out" class="panel ${state.edAiText ? '' : 'hidden'}" style="margin-bottom:12px;background:var(--surface-2)">
          <div id="ed-ai-txt" style="white-space:pre-wrap;font-size:13.5px;margin-bottom:8px">${esc(state.edAiText || '')}</div>
          <div class="row wrap" style="gap:6px">
            <button type="button" class="btn btn-outline btn-sm" id="ed-ai-use-head">Insert Headline</button>
            <button type="button" class="btn btn-navy btn-sm" id="ed-ai-use-body">Insert Body</button>
            <button type="button" class="btn btn-ghost btn-sm" id="ed-ai-clear">Dismiss</button>
          </div>
        </div>
        <div class="row wrap" style="gap:8px">
          ${can('articles:publish') ? `<button type="button" class="btn" style="background:var(--md-green);color:#fff" data-save-status="published">${ms('publish')} Publish</button>` : ''}
          ${(p.id && can('articles:publish')) ? `<button type="button" class="btn" style="background:var(--md-amber);color:#fff" data-req-changes="${esc(p.id)}">${ms('edit_note')} Request Changes</button>` : ''}
          <button type="button" class="btn btn-navy" data-save-status="draft">${ms('save')} Save Draft</button>
          <button type="button" class="btn btn-outline" data-save-status="review">${ms('send')} Send to Review</button>
          <button type="button" class="btn btn-outline" style="color:var(--md-violet);border-color:var(--md-violet)" data-ai="headline" data-target="en">${ms('auto_awesome')} 5 Headlines</button>
          <button type="button" class="btn btn-outline" style="color:var(--md-violet);border-color:var(--md-violet)" data-ai="writer" data-target="en">Write Draft</button>
          <button type="button" class="btn btn-outline" style="color:var(--md-violet);border-color:var(--md-violet)" data-ai="summary" data-target="en">Summary</button>
          <button type="button" class="btn btn-outline" style="color:var(--md-violet);border-color:var(--md-violet)" data-ai="translate" data-target="te">→ తెలుగు</button>
          <button type="button" class="btn btn-outline" style="color:var(--md-violet);border-color:var(--md-violet)" data-ai="translate" data-target="hi">→ हिन्दी</button>
        </div>
      </form>`
  }

  function viewAssignments() {
    return `
      <form id="ass-form" class="panel" style="margin-bottom:14px">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Assign Reporting Task</h3>
        <div class="adm-grid-3">
          <input name="title" placeholder="Headline / Topic *" required>
          <select name="district">${state.data.districts.map(d => `<option>${esc(d.name_en)}</option>`).join('')}</select>
          <input name="mandal" placeholder="Mandal / Village">
          <select name="assigned_to">${state.data.users.map(u => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(u.roleLabel)})</option>`).join('')}</select>
          <select name="priority"><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select>
          <input name="deadline" type="date">
        </div>
        <textarea name="instructions" rows="2" placeholder="Instructions & expected photos/video..."></textarea>
        <button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px">${ms('assignment_add')} Assign Task</button>
      </form>
      <div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Topic</th><th>Location</th><th>Assigned To</th><th>Priority</th><th>Status</th><th></th></tr></thead><tbody>
        ${state.data.assignments.map(a => `<tr><td><strong>${esc(a.title)}</strong><div class="muted" style="font-size:11.5px">${esc(a.instructions)}</div></td><td>${esc(a.district)} ${esc(a.mandal)}</td><td>${esc(a.assigned_name || a.assigned_to)}</td><td>${esc(a.priority)}</td><td><span class="status-pill status-${esc(a.status)}">${esc(a.status)}</span></td><td><button type="button" class="btn btn-ghost btn-sm" style="color:var(--md-red)" data-ass-del="${esc(a.id)}">Delete</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">No assignments yet.</td></tr>'}
      </tbody></table></div>`
  }

  function viewPhotoEditor() {
    return `
      <div class="photo-studio-grid">
        <div class="panel" style="display:grid;gap:8px">
          <h3 style="margin:0;font-family:var(--font-serif)">Photo Editing Studio</h3>
          <p class="muted" style="font-size:12px;margin:0">Originals are preserved. Saves edited copy to Media Library with edit history.</p>
          <label class="btn btn-navy btn-sm" style="cursor:pointer">${ms('upload')} Open Image<input type="file" id="pe-file" accept="image/*" hidden></label>
          <select id="pe-media-pick">${state.data.media.map(m => `<option value="${esc(m.url)}">${esc(m.filename)}</option>`).join('')}<option value="/photos.png">Sample Sprite Sheet</option></select>
          <label class="field-label">Crop Preset</label>
          <select id="pe-crop"><option value="free">Free / Original</option><option value="16:9">16:9 Featured / YouTube</option><option value="4:3">4:3 Newspaper</option><option value="1:1">1:1 Instagram / WhatsApp</option><option value="4:5">4:5 Portrait</option><option value="9:16">9:16 Story / Reel</option></select>
          <div class="row wrap">
            <button type="button" class="btn btn-outline btn-sm" id="pe-rot">Rotate 90°</button>
            <button type="button" class="btn btn-outline btn-sm" id="pe-fx">Flip H</button>
            <button type="button" class="btn btn-outline btn-sm" id="pe-undo">Undo</button>
            <button type="button" class="btn btn-outline btn-sm" id="pe-redo">Redo</button>
          </div>
          <label class="field-label">Brightness</label><input id="pe-br" type="range" min="50" max="150" value="100">
          <label class="field-label">Contrast</label><input id="pe-co" type="range" min="50" max="150" value="100">
          <label class="field-label">Saturation</label><input id="pe-sa" type="range" min="0" max="200" value="100">
          <label class="field-label">Full Blur</label><input id="pe-bl" type="range" min="0" max="12" value="0">
          <label class="row"><input id="pe-mask" type="checkbox" style="width:auto"><strong>Face / Number Plate Blur Brush</strong></label>
          <label class="row"><input id="pe-wm" type="checkbox" checked style="width:auto">TE NEWS Watermark</label>
          <input id="pe-txt" placeholder="Headline / caption overlay...">
          <label class="row"><input id="pe-cmp" type="checkbox" style="width:auto">Compare Original</label>
          <div class="row wrap" style="margin-top:6px">
            <button type="button" class="btn btn-primary btn-sm" id="pe-save">Save Derivative</button>
            <button type="button" class="btn btn-outline btn-sm" id="pe-dl">Download JPEG</button>
          </div>
        </div>
        <div class="photo-canvas-wrap"><canvas id="pe-canvas"></canvas></div>
      </div>`
  }

  function viewEpaper() {
    const selectedPosts = state.epSelectedIds.map(id => state.data.posts.find(p => p.id === id)).filter(Boolean)
    const lead = selectedPosts[0]
    const rest = selectedPosts.slice(1)
    const st = state.epStyle
    const ep = state.data.epapers.find(e => e.id === state.epEditingId) || {
      title: 'Telangana Echo Daily', titleTe: 'తెలంగాణ ఎకో', date: new Date().toISOString().slice(0, 10),
      district: 'Hyderabad', language: 'en', template: 'classic', volNo: 'Vol. 1',
      editionNo: String((state.data.epapers.length || 0) + 1), editor: 'Chief Editor', publisher: 'Telangana Echo Media'
    }
    return `
      <div class="ep-builder-3">
        <div class="panel no-print">
          <h4 style="margin-top:0">1. Articles &amp; Templates</h4>
          <select id="ep-tpl" style="margin-bottom:8px">${EP_TEMPLATES.map(([k, lbl]) => `<option value="${k}" ${ep.template === k ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}</select>
          <div class="ep-drag-list" id="ep-drag-list">
            ${selectedPosts.map((p, i) => `<div class="ep-drag-item" draggable="true" data-drag-idx="${i}"><span>⋮⋮</span><span style="flex:1">${i === 0 ? '<strong>[LEAD]</strong> ' : ''}${esc((p[ep.language]?.[0] || p.en[0] || p.te[0]).slice(0, 38))}</span><button type="button" data-ep-rem="${esc(p.id)}" style="color:var(--md-red);font-weight:800">×</button></div>`).join('')}
          </div>
          <label class="field-label">Add Approved Articles</label>
          <div class="ep-drag-list" style="max-height:160px">
            ${state.data.posts.filter(p => p.status === 'published' && !state.epSelectedIds.includes(p.id)).map(p => `<div class="ep-drag-item"><span style="flex:1">${esc((p.en[0] || p.te[0]).slice(0, 40))}</span><button type="button" class="btn btn-outline btn-sm" data-ep-add="${esc(p.id)}">+</button></div>`).join('') || '<div class="muted" style="padding:8px">All added.</div>'}
          </div>
          <div class="row wrap" style="margin-top:10px">
            <button type="button" class="btn btn-navy btn-sm" id="ep-auto">Auto Layout</button>
            <button type="button" class="btn btn-primary btn-sm" id="ep-publish">Publish</button>
            <button type="button" class="btn btn-outline btn-sm" id="ep-print">Print / PDF</button>
          </div>
        </div>

        <div class="newspaper-sheet" id="ep-sheet" style="--paper-accent:${esc(st.accent)};--np-cols:${st.cols};padding:${st.margin}px;font-family:${st.font}, 'Noto Sans Telugu', serif;font-size:${st.size}px;line-height:${st.lineHeight}">
          <header class="np-masthead">
            <img src="/logo.svg" width="52" height="52" alt="TE">
            <div class="np-mast-title"><h1>${esc(ep.titleTe)}</h1><div class="np-en">TELANGANA ECHO</div></div>
            <div class="np-mast-side">${esc(ep.district)} Edition</div>
          </header>
          <div class="np-dateline"><span>${esc(ep.volNo)}, No. ${esc(ep.editionNo)} | ${esc(ep.district)}</span><span>${esc(ep.date)}</span><span>${esc(ep.editor)}</span></div>
          ${lead ? `<section class="np-lead"><div><h2>${esc(lead[ep.language]?.[0] || lead.en[0] || lead.te[0])}</h2><p>${esc((lead[ep.language]?.[1] || lead.en[1] || lead.te[1]).slice(0, 460))}</p></div><div class="np-lead-img" style="aspect-ratio:4/3;overflow:hidden">${mediaThumb(lead.img)}</div></section>` : ''}
          <div class="np-columns">${rest.map(p => `<section class="np-col-story"><h3>${esc(p[ep.language]?.[0] || p.en[0] || p.te[0])}</h3><div style="aspect-ratio:16/10;overflow:hidden;margin:4px 0">${mediaThumb(p.img)}</div><p>${esc((p[ep.language]?.[1] || p.en[1] || p.te[1]).slice(0, 210))}…</p></section>`).join('')}</div>
          <footer class="np-footer">
            <span><strong>${esc(ep.publisher)}</strong> • Editor: ${esc(ep.editor)} • ${esc(ep.district)} Edition</span>
            <div class="row-tight">
              <canvas id="adm-ep-qr" width="48" height="48" style="width:42px;height:42px;border:1px solid #071B38;background:#fff"></canvas>
              <span>${esc(ep.date)}<br><small>IST Edition</small></span>
            </div>
          </footer>
        </div>

        <div class="panel no-print" style="display:grid;gap:7px">
          <h4 style="margin:0">3. Typography &amp; Page</h4>
          <label class="field-label">Masthead (TE)</label><input id="ep-title-te" value="${esc(ep.titleTe)}">
          <label class="field-label">Date</label><input id="ep-date" type="date" value="${esc(ep.date)}">
          <label class="field-label">District</label><select id="ep-dist"><option>All Telangana</option>${state.data.districts.map(d => `<option ${ep.district === d.name_en ? 'selected' : ''}>${esc(d.name_en)}</option>`).join('')}</select>
          <label class="field-label">Language</label><select id="ep-lang"><option value="te" ${ep.language === 'te' ? 'selected' : ''}>Telugu</option><option value="en" ${ep.language === 'en' ? 'selected' : ''}>English</option><option value="hi" ${ep.language === 'hi' ? 'selected' : ''}>Hindi</option></select>
          <label class="field-label">Columns</label><select id="ep-cols">${[2, 3, 4].map(n => `<option ${st.cols === n ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <label class="field-label">Font Size (px)</label><input id="ep-fsize" type="number" min="10" max="20" value="${st.size}">
          <label class="field-label">Margins (px)</label><input id="ep-marg" type="number" min="8" max="48" value="${st.margin}">
          <label class="field-label">Accent Color</label><input id="ep-accent" type="color" value="${esc(st.accent)}" style="height:36px;width:100%">
          <div style="font-size:11.5px;color:var(--md-green);font-weight:700;margin-top:4px">${selectedPosts.length ? 'Print Check: Ready (' + selectedPosts.length + ' articles)' : 'Warning: Select articles'}</div>
          <hr style="border:0;border-top:1px solid var(--border);margin:6px 0">
          <strong style="font-size:12px">Archives (${state.data.epapers.length})</strong>
          ${state.data.epapers.map(e => `<div class="row spread" style="font-size:11.5px"><span>${esc(e.date)} • ${esc(e.district)}</span><button type="button" class="btn btn-ghost btn-sm" data-ep-load="${esc(e.id)}">Open</button></div>`).join('')}
        </div>
      </div>`
  }

  function viewAi() {
    const st = state.data.aiStatus
    const tasks = [
      ['writer', 'AI News Writer'], ['headline', '5 Headlines'], ['subheadline', 'Subheadlines'],
      ['grammar', 'Grammar Fix'], ['summary', 'Summary'], ['breaking', 'Breaking Flash'],
      ['categories', 'Categories & Tags'], ['seo', 'SEO Meta'], ['social', 'Social Captions'],
      ['script', 'TV Anchor Script'], ['interview', 'Interview Qs'], ['layout', 'Newspaper Layout'],
      ['push', 'Push Alerts'], ['digest', 'Daily Digest'], ['factcheck', 'Verify Claims']
    ]
    return `
      <div class="panel" style="margin-bottom:14px">
        <div class="row spread wrap">
          <div><h3 style="margin:0;font-family:var(--font-serif)">Echo AI Studio — Powered by Mistral AI</h3><small class="muted">Mistral: ${st.mistralConfigured ? 'Ready (' + st.mistralModel + ')' : 'Add MISTRAL_API_KEY in .env'} • Gemini: ${st.geminiConfigured ? 'Ready' : 'Optional'} • Total calls: ${state.data.kpis.aiUsageTotal}</small></div>
          <button type="button" class="btn btn-outline btn-sm" id="ai-dup-check">Local Duplicate Check</button>
        </div>
        <div class="adm-grid-2" style="margin-top:14px">
          <div>
            <label class="field-label">Original Reporter Notes / Article</label>
            <textarea id="ai-in" rows="9" placeholder="Paste reporter notes or article text here..."></textarea>
            <div class="row wrap" style="margin-top:8px;gap:6px">
              ${tasks.map(([k, lbl]) => `<button type="button" class="btn btn-outline btn-sm" style="color:var(--md-violet);border-color:rgba(113,56,200,.35)" data-aitask="${k}">${lbl}</button>`).join('')}
              <button type="button" class="btn btn-navy btn-sm" data-aitask="translate" data-target="te">Translate → Telugu</button>
              <button type="button" class="btn btn-navy btn-sm" data-aitask="translate" data-target="hi">Translate → Hindi</button>
            </div>
          </div>
          <div>
            <label class="field-label">Echo AI Output ${state.aiProvider ? '(' + esc(state.aiProvider) + ')' : ''}</label>
            <textarea id="ai-out" rows="9" readonly placeholder="AI draft appears side-by-side here for editorial review...">${esc(state.aiOutput)}</textarea>
            <div class="row wrap" style="margin-top:8px">
              <button type="button" class="btn btn-primary btn-sm" id="ai-copy">Copy Output</button>
              <button type="button" class="btn btn-outline btn-sm" id="ai-clear">Clear</button>
            </div>
            <div id="ai-dup-out" style="margin-top:10px;font-size:12.5px"></div>
          </div>
        </div>
      </div>`
  }

  function viewLive() {
    const s = state.data.settings
    return `
      <div class="adm-grid-2">
        <form id="live-settings-form" class="panel">
          <div class="row spread"><h3 style="margin:0;font-family:var(--font-serif)">Broadcast Control Room</h3><a href="/overlay" target="_blank" class="btn btn-outline btn-sm">${ms('layers')} OBS Overlay ↗</a></div>
          <label class="field-label">Broadcast Status</label>
          <select name="liveStatus"><option value="offline" ${s.liveStatus === 'offline' ? 'selected' : ''}>Offline</option><option value="scheduled" ${s.liveStatus === 'scheduled' ? 'selected' : ''}>Scheduled</option><option value="live" ${s.liveStatus === 'live' ? 'selected' : ''}>LIVE NOW</option></select>
          <label class="field-label">Stream Type</label>
          <select name="liveStreamType"><option value="youtube" ${s.liveStreamType === 'youtube' ? 'selected' : ''}>YouTube Live Embed</option><option value="hls" ${s.liveStreamType === 'hls' ? 'selected' : ''}>HLS (.m3u8)</option></select>
          <label class="field-label">YouTube Live URL</label><input name="liveYoutubeEmbed" value="${esc(s.liveYoutubeEmbed || '')}">
          <label class="field-label">HLS Stream URL</label><input name="liveHlsUrl" value="${esc(s.liveHlsUrl || '')}">
          <label class="field-label">Broadcast Title</label><input name="liveTitle" value="${esc(s.liveTitle || '')}">
          <div class="adm-grid-2"><div><label class="field-label">Reporter</label><input name="liveReporter" value="${esc(s.liveReporter || '')}"></div><div><label class="field-label">Location</label><input name="liveLocation" value="${esc(s.liveLocation || '')}"></div></div>
          <label class="field-label">Lower-Third Banner</label><input name="liveLowerThird" value="${esc(s.liveLowerThird || '')}">
          <button type="submit" class="btn btn-primary" style="margin-top:8px">Update Live &amp; OBS Overlay</button>
        </form>
        <div class="panel">
          <h4 style="margin-top:0">Programme Schedule</h4>
          <form id="prog-form" style="display:grid;gap:6px;margin-bottom:12px">
            <input name="title" placeholder="Show Title" required><input name="title_te" placeholder="Telugu Title">
            <div class="adm-grid-2"><input name="start_time" value="09:00"><input name="end_time" value="10:00"></div>
            <button type="submit" class="btn btn-navy btn-sm">+ Add Show</button>
          </form>
          ${state.data.programs.map(pr => `<div class="row spread" style="padding:6px 0;border-bottom:1px solid var(--border);font-size:12.5px"><span>${esc(pr.start_time)}–${esc(pr.end_time)} <strong>${esc(pr.title)}</strong></span><button type="button" class="btn btn-ghost btn-sm" style="color:var(--md-red)" data-prog-del="${esc(pr.id)}">Delete</button></div>`).join('')}
        </div>
      </div>`
  }

  function viewPoster() {
    const p = state.data.posts.find(x => x.id === state.editingId) || state.data.posts[0]
    return `<div class="panel"><div class="row spread wrap" style="margin-bottom:12px"><h3 style="margin:0;font-family:var(--font-serif)">Social Media Design Studio</h3><select id="ap-article" style="width:auto;margin:0">${state.data.posts.slice(0, 40).map(a => `<option value="${esc(a.id)}" ${p && a.id === p.id ? 'selected' : ''}>${esc((a.en[0] || a.te[0]).slice(0, 56))}</option>`).join('')}</select></div>
      <div class="poster-studio"><div style="display:grid;gap:6px">
        <select id="ap-format">${Object.entries(window.TE_POSTER.FORMATS).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('')}</select>
        <textarea id="ap-head" rows="2">${esc(p?.en?.[0] || '')}</textarea>
        <input id="ap-sec-head" value="${esc(p?.te?.[0] || '')}" placeholder="Second headline (bilingual clipping)">
        <textarea id="ap-body" rows="3">${esc((p?.en?.[1] || '').slice(0, 220))}</textarea>
        <input id="ap-cat" value="${esc(p?.catSlug || 'TELANGANA')}">
        <input id="ap-rep" value="${esc(p?.author || 'TE NEWS')}">
        <input id="ap-bg" type="color" value="#081B38" style="height:36px;width:100%">
        <div class="row wrap" style="margin-top:6px"><button type="button" class="btn btn-primary btn-sm" id="ap-png">PNG</button><button type="button" class="btn btn-outline btn-sm" id="ap-jpg">JPEG</button><button type="button" class="btn btn-navy btn-sm" id="ap-pdf">PDF</button></div>
      </div><div class="poster-canvas-wrap"><canvas id="ap-canvas"></canvas></div></div></div>`
  }

  function viewBrandKit() {
    return `<div class="adm-grid-2"><div class="panel"><h3 style="margin-top:0;font-family:var(--font-serif)">Company Press ID Card</h3>
      <input id="id-name" value="${esc(state.data.user.name)}"><input id="id-role" value="District Reporter">
      <div class="adm-grid-2"><select id="id-dist">${state.data.districts.map(d => `<option>${esc(d.name_en)}</option>`).join('')}</select><input id="id-no" value="TE-PRESS-2026-01"><input id="id-blood" value="O+"><input id="id-valid" value="Dec 2027"></div>
      <div class="row wrap" style="margin:8px 0"><button type="button" class="btn btn-primary btn-sm" id="id-dl-png">Download PNG</button><button type="button" class="btn btn-navy btn-sm" id="id-print">Print</button></div>
      <div style="display:flex;justify-content:center;background:var(--surface-2);padding:12px;border-radius:8px"><canvas id="id-canvas" style="max-width:240px;height:auto;border-radius:8px"></canvas></div></div>
      <div class="panel"><h3 style="margin-top:0;font-family:var(--font-serif)">YouTube Banner (2560×1440)</h3>
      <input id="yt-title" value="Telangana Echo News"><input id="yt-sub" value="ప్రజల గొంతుక — తెలంగాణ ప్రతిధ్వని">
      <button type="button" class="btn btn-primary btn-sm" style="margin:8px 0" id="yt-dl-png">Download 2560×1440 PNG</button>
      <canvas id="yt-canvas" style="width:100%;height:auto;border-radius:6px"></canvas></div></div>`
  }

  function viewSimpleTables() {
    const tab = state.tab
    if (tab === 'breaking') {
      const brk = state.data.posts.filter(p => p.status === 'published' && p.breaking)
      return `<div class="panel"><h3 style="margin-top:0">Breaking News (${brk.length})</h3>${brk.map(p => `<div class="row spread" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${esc(p.en[0] || p.te[0])}</strong><button type="button" class="btn btn-outline btn-sm" data-brk-off="${esc(p.id)}">Remove</button></div>`).join('') || '<p class="muted">No active breaking items.</p>'}</div>`
    }
    if (tab === 'media') {
      return `<div class="panel" style="margin-bottom:14px"><div class="row spread wrap" style="gap:8px"><h3 style="margin:0">Media Library (${state.data.media.length})</h3><div class="row wrap" style="gap:8px"><label class="btn btn-primary btn-sm" style="cursor:pointer">${ms('add_photo_alternate')} Upload Image<input type="file" id="ml-file" accept="image/*" hidden></label><label class="btn btn-navy btn-sm" style="cursor:pointer">${ms('videocam')} Upload Video<input type="file" id="ml-vid-file" accept="video/mp4,video/webm,video/quicktime" hidden></label></div></div></div><div class="media-grid">${state.data.media.map(m => `<div class="media-tile">${(m.resource_type === 'video' || String(m.mime || '').startsWith('video/')) ? `<video src="${esc(m.url)}" controls style="width:100%;height:112px;object-fit:cover;background:#0F172A"></video>` : `<img src="${esc(m.url)}" alt="${esc(m.alt_text || '')}">`}<div class="media-tile-body"><div class="row spread" style="gap:4px"><strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(m.filename)}</strong><span class="status-pill ${m.provider === 'cloudinary' ? 'status-published' : 'status-draft'}" style="font-size:9px;padding:1px 6px">${m.provider === 'cloudinary' ? 'CDN' : 'LOCAL'}</span></div><div class="row-tight" style="margin-top:4px"><button type="button" class="btn btn-outline btn-sm" data-copy="${esc(m.url)}">Copy</button><button type="button" class="btn btn-ghost btn-sm" style="color:var(--md-red)" data-ml-del="${esc(m.id)}" title="Delete from DB & ${m.provider === 'cloudinary' ? 'Cloudinary' : 'uploads/'}">×</button></div></div></div>`).join('')}</div>`
    }
    if (tab === 'citizens') {
      return `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>ID</th><th>Submission</th><th>Status</th><th></th></tr></thead><tbody>${state.data.citizens.map(c => `<tr><td><strong>${esc(c.tracking_id)}</strong></td><td><strong>${esc(c.title)}</strong><div class="muted" style="font-size:12px">${esc(c.district)} — ${esc(c.description)}</div></td><td><select id="cs-${esc(c.id)}" style="margin:0">${['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Rejected'].map(s => `<option ${c.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></td><td><button type="button" class="btn btn-primary btn-sm" data-cit-save="${esc(c.id)}">Save</button></td></tr>`).join('') || '<tr><td colspan="4" class="muted">No submissions.</td></tr>'}</tbody></table></div>`
    }
    if (tab === 'comments') {
      return `<div class="panel"><h3 style="margin-top:0">Comments Moderation</h3>${state.data.comments.map(c => `<div class="row spread" style="padding:8px 0;border-bottom:1px solid var(--border)"><div><strong>${esc(c.name)}</strong>: ${esc(c.body)} <span class="status-pill status-${esc(c.status)}">${esc(c.status)}</span></div><div class="row-tight"><button type="button" class="btn btn-outline btn-sm" data-cm="${esc(c.id)}" data-st="approved">Approve</button><button type="button" class="btn btn-ghost btn-sm" data-cm="${esc(c.id)}" data-op="delete">Delete</button></div></div>`).join('') || '<p class="muted">No comments.</p>'}</div>`
    }
    if (tab === 'categories') {
      return `<form id="cat-form" class="panel" style="margin-bottom:14px"><div class="adm-grid-3"><input name="name_en" placeholder="English" required><input name="name_te" placeholder="Telugu" required><input name="name_hi" placeholder="Hindi" required></div><button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px">+ Add Category</button></form><div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>EN</th><th>TE</th><th>HI</th><th>Nav</th></tr></thead><tbody>${state.data.categories.map(c => `<tr><td>${esc(c.name_en)}</td><td>${esc(c.name_te)}</td><td>${esc(c.name_hi)}</td><td><button type="button" class="btn btn-outline btn-sm" data-cat-nav="${esc(c.id)}">${c.show_in_nav ? 'Shown' : 'Hidden'}</button></td></tr>`).join('')}</tbody></table></div>`
    }
    if (tab === 'districts') {
      return `<div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>English</th><th>Telugu</th><th>Hindi</th></tr></thead><tbody>${state.data.districts.map(d => `<tr><td>${esc(d.name_en)}</td><td>${esc(d.name_te)}</td><td>${esc(d.name_hi)}</td></tr>`).join('')}</tbody></table></div>`
    }
    if (tab === 'users') {
      return `<form id="user-form" class="panel" style="margin-bottom:14px"><div class="adm-grid-3"><input name="name" placeholder="Name" required><input name="username" placeholder="Username" required><input name="password" type="password" placeholder="Password (8+)" required><select name="role">${state.data.roles.map(r => `<option value="${esc(r.id)}">${esc(r.label)}</option>`).join('')}</select><select name="district">${state.data.districts.map(d => `<option>${esc(d.name_en)}</option>`).join('')}</select><input name="email" placeholder="Email"></div><button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px">+ Add Staff</button></form><div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Name</th><th>Role</th><th>District</th><th></th></tr></thead><tbody>${state.data.users.map(u => `<tr><td><strong>${esc(u.name)}</strong> (${esc(u.username)})</td><td><span class="badge badge-navy">${esc(u.roleLabel)}</span></td><td>${esc(u.district)}</td><td>${u.id !== state.data.user.id ? `<button type="button" class="btn btn-ghost btn-sm" style="color:var(--md-red)" data-user-del="${esc(u.id)}">Delete</button>` : 'You'}</td></tr>`).join('')}</tbody></table></div>`
    }
    if (tab === 'ads') {
      return `<form id="ad-form" class="panel" style="margin-bottom:14px"><div class="adm-grid-3"><input name="sponsor" placeholder="Sponsor" required><input name="title" placeholder="Headline" required><input name="targetUrl" placeholder="URL"></div><button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px">+ Add Banner</button></form><div class="panel">${state.data.ads.map(a => `<div class="row spread" style="padding:8px 0;border-bottom:1px solid var(--border)"><span><strong>${esc(a.sponsor)}</strong>: ${esc(a.title)} (${a.impressions} views / ${a.clicks} clicks)</span><button type="button" class="btn btn-ghost btn-sm" data-ad-del="${esc(a.id)}">Delete</button></div>`).join('')}</div>`
    }
    if (tab === 'polls') {
      return `<form id="poll-form" class="panel" style="margin-bottom:14px"><input name="questionEn" placeholder="Poll question" required><textarea name="options" rows="3" placeholder="One option per line" required></textarea><button type="submit" class="btn btn-primary btn-sm">Create Poll</button></form><div class="panel">${state.data.polls.map(p => `<div class="row spread" style="padding:8px 0;border-bottom:1px solid var(--border)"><span>${esc(p.questionEn)}</span><button type="button" class="btn btn-ghost btn-sm" data-poll-del="${esc(p.id)}">Delete</button></div>`).join('')}</div>`
    }
    if (tab === 'homepage') {
      const secs = state.data.settings.homepageSections || []
      return `<div class="panel">${secs.map((s, i) => `<div class="row spread" style="padding:8px 0;border-bottom:1px solid var(--border)"><label class="row"><input type="checkbox" data-hp-tog="${i}" ${s.enabled !== false ? 'checked' : ''} style="width:auto"><strong>${esc(s.label)}</strong></label><div><button type="button" class="btn btn-outline btn-sm" data-hp-move="${i}" data-dir="-1">↑</button><button type="button" class="btn btn-outline btn-sm" data-hp-move="${i}" data-dir="1">↓</button></div></div>`).join('')}<button type="button" class="btn btn-primary" id="hp-save" style="margin-top:10px">Save Layout</button></div>`
    }
    if (tab === 'settings') {
      const s = state.data.settings
      return `<form id="settings-form" class="panel"><div class="adm-grid-2"><div><label class="field-label">Site Name</label><input name="siteName" value="${esc(s.siteName)}"></div><div><label class="field-label">Newspaper (TE)</label><input name="newspaperName" value="${esc(s.newspaperName)}"></div><div><label class="field-label">YouTube URL</label><input name="youtubeUrl" value="${esc(s.youtubeUrl || '')}"></div><div><label class="field-label">WhatsApp Channel</label><input name="whatsappChannelUrl" value="${esc(s.whatsappChannelUrl || '')}"></div><div><label class="field-label">Telegram URL</label><input name="telegramUrl" value="${esc(s.telegramUrl || '')}"></div><div><label class="field-label">Instagram URL</label><input name="instagramUrl" value="${esc(s.instagramUrl || '')}"></div></div><button type="submit" class="btn btn-primary" style="margin-top:10px">Save Settings</button></form>`
    }
    return `<div class="adm-grid-2"><div class="panel"><h3 style="margin-top:0">Backups</h3><div class="row wrap"><a href="/api/admin/backup?format=json" class="btn btn-primary">Download JSON</a><a href="/api/admin/backup?format=sqlite" class="btn btn-navy">Download SQLite (.db)</a></div></div><div class="panel"><h3 style="margin-top:0">Audit Logs (${state.data.logs.length})</h3><div style="max-height:380px;overflow-y:auto">${state.data.logs.slice(0, 40).map(l => `<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:12px"><strong>${esc(l.action)}</strong> — ${esc(l.detail)}</div>`).join('')}</div></div></div>`
  }

  function render() {
    if (!state.data) return
    if (state.isReporterMode) return renderReporter()

    const k = state.data.kpis
    const nav = [
      ['group', 'Overview'],
      ['overview', 'space_dashboard', t('overview'), ''],
      ['group', 'Newsroom'],
      ['articles', 'article', t('articles'), k.reviewArticles || ''],
      ['editor', 'post_add', t('editor'), ''],
      ['breaking', 'campaign', t('breaking'), k.breakingCount || ''],
      ['categories', 'category', t('categories'), ''],
      ['assignments', 'assignment', t('assignments'), k.openAssignments || ''],
      ['group', 'Echo AI & Voice'],
      ['ai', 'auto_awesome', t('ai'), ''],
      ['audio', 'podcasts', t('audio'), ''],
      ['group', 'Newspaper'],
      ['newsstudio', 'auto_awesome_mosaic', 'News Design Studio', ''],
      ['epaper', 'newspaper', t('epaper'), ''],
      ['group', 'Broadcasting'],
      ['live', 'live_tv', t('live'), ''],
      ['teleprompter', 'subtitles', t('teleprompter'), ''],
      ['group', 'Media & Social'],
      ['media', 'perm_media', t('media'), ''],
      ['photo', 'tune', t('photo'), ''],
      ['poster', 'share', t('poster'), ''],
      ['group', 'Public Services'],
      ['citizens', 'record_voice_over', t('citizens'), k.pendingCitizens || ''],
      ['inbox', 'inbox', t('inbox'), ''],
      ['comments', 'comment', t('comments'), k.pendingComments || ''],
      ['polls', 'poll', t('polls'), ''],
      ['group', 'Employees'],
      ['hr', 'how_to_reg', t('hr'), ''],
      ['credentials', 'badge', 'My Credentials', ''],
      ['idcards', 'badge', t('idcards'), ''],
      ['brandkit', 'qr_code_scanner', t('brandkit'), ''],
      can('*') ? ['users', 'groups', t('users'), ''] : null,
      ['group', 'Business'],
      ['crm', 'payments', t('crm'), ''],
      ['ads', 'ads_click', t('ads'), ''],
      ['adpkgs', 'receipt_long', t('adpkgs'), ''],
      ['group', 'Website'],
      ['pages', 'business', t('pages'), ''],
      ['policies', 'policy', t('policies'), ''],
      ['careers', 'work', t('careers'), ''],
      ['districts', 'map', t('districts'), ''],
      ['homepage', 'view_quilt', t('homepage'), ''],
      ['group', 'Automation & System'],
      ['automations', 'automation', t('automations'), ''],
      ['integrations', 'hub', t('integrations'), ''],
      ['perf', 'speed', t('perf'), ''],
      ['health', 'monitor_heart', t('health'), ''],
      ['logs', 'cloud_sync', t('logs'), ''],
      ['settings', 'settings', t('settings'), '']
    ].filter(Boolean)

    const viewMap = {
      overview: viewOverview, articles: viewArticles, editor: viewEditor,
      newsstudio: () => `<div id="ns-root"></div>`,
      assignments: viewAssignments, live: viewLive, epaper: viewEpaper,
      poster: viewPoster, photo: viewPhotoEditor, brandkit: viewBrandKit, ai: viewAi,
      inbox: () => window.TE_ADMIN_CMS.renderInbox(state.inboxTab || 'all', state.inboxData),
      pages: () => window.TE_ADMIN_CMS.renderPagesAdmin(state.inboxData),
      policies: () => window.TE_ADMIN_CMS.renderPoliciesAdmin(state.inboxData),
      careers: () => window.TE_ADMIN_CMS.renderCareersAdmin(state.inboxData),
      adpkgs: () => window.TE_ADMIN_CMS.renderFooterAdmin(state.inboxData),
      credentials: () => `<div id="cred-root"></div>`,
      idcards: () => window.TE_ADMIN_CMS.renderIdCardsManager(state.idCardsData),
      audio: () => window.TE_ADMIN_CMS.renderAudioStudio(state.audioStats),
      health: () => window.TE_ADMIN_CMS.renderSystemHealth(state.healthData),
      teleprompter: () => window.TE_ADMIN_V4.renderTeleprompter(state.tpData),
      hr: () => window.TE_ADMIN_V4.renderHr(state.hrData),
      crm: () => window.TE_ADMIN_V4.renderCrm(state.crmData),
      automations: () => window.TE_ADMIN_V4.renderAutomations(state.autoData),
      integrations: () => window.TE_ADMIN_V4.renderIntegrations(state.intData),
      perf: () => window.TE_ADMIN_V4.renderPerformance(state.perfData)
    }
    if (state.tab === 'integrations' && !state.intData) {
      api('/api/admin/integrations/summary').then(d => { state.intData = d; render() }).catch(() => {})
    }
    if (state.tab === 'idcards' && !state.idCardsData) {
      api('/api/admin/id-cards').then(d => { state.idCardsData = d; render() }).catch(() => {})
    }
    if (state.tab === 'audio' && !state.audioStats) {
      api('/api/v1/audio/stats').then(d => { state.audioStats = d; render() }).catch(() => {})
    }
    if (state.tab === 'health' && !state.healthData) {
      api('/api/admin/system-health').then(d => { state.healthData = d; render() }).catch(() => {})
    }
    if (state.tab === 'teleprompter' && !state.tpData) {
      api('/api/admin/teleprompter').then(d => { state.tpData = d; render() }).catch(() => {})
    }
    if (state.tab === 'hr' && !state.hrData) {
      api('/api/admin/hr/state').then(d => { state.hrData = d; render() }).catch(() => {})
    }
    if (state.tab === 'crm' && !state.crmData) {
      api('/api/admin/crm/state').then(d => { state.crmData = d; render() }).catch(() => {})
    }
    if (state.tab === 'automations' && !state.autoData) {
      api('/api/admin/automations').then(d => { state.autoData = d; render() }).catch(() => {})
    }
    if (state.tab === 'perf' && !state.perfData) {
      api('/api/admin/performance').then(d => { state.perfData = d; render() }).catch(() => {})
    }
    if (['inbox', 'pages', 'policies', 'careers', 'adpkgs'].includes(state.tab) && !state.inboxData && window.TE_ADMIN_CMS) {
      window.TE_ADMIN_CMS.loadInbox().then(d => { state.inboxData = d; render() }).catch(() => {})
    }
    const bodyHtml = (viewMap[state.tab] || viewSimpleTables)()

    $('admin-root').innerHTML = `
      <div class="adm-shell ${state.sidebarCollapsed ? 'is-collapsed' : ''}" id="adm-shell">
        <aside class="adm-side">
          <div class="adm-brand"><img src="/logo.svg" width="38" height="38" alt="TE"><div><strong>Telangana Echo</strong><small>${esc(state.data.user.roleLabel)}</small></div></div>
          ${nav.map(it => it[0] === 'group'
            ? `<div class="adm-nav-group">${esc(it[1])}</div>`
            : `<button type="button" class="adm-nav-btn ${state.tab === it[0] ? 'active' : ''}" data-tab="${it[0]}" title="${esc(it[2])}"><span class="adm-nav-l">${ms(it[1])}<span class="lbl">${esc(it[2])}</span></span>${it[3] ? `<span class="adm-badge">${it[3]}</span>` : ''}</button>`
          ).join('')}
          <div style="margin-top:auto;padding-top:12px;border-top:1px solid rgba(255,255,255,.12);display:grid;gap:6px">
            <a href="/reporter" class="btn btn-outline btn-sm" style="background:rgba(255,255,255,.1);color:#fff;border-color:transparent">${ms('smartphone')} <span class="lbl">Reporter View</span></a>
            <a href="/" class="btn btn-outline btn-sm" style="background:rgba(255,255,255,.1);color:#fff;border-color:transparent"><span class="lbl">${t('viewSite')}</span></a>
            <button type="button" id="adm-logout" class="btn btn-primary btn-sm"><span class="lbl">${t('signOut')}</span></button>
          </div>
        </aside>
        <main class="adm-main">
          <header class="adm-topbar">
            <div class="row">
              <button type="button" class="btn btn-outline btn-sm adm-mobile-btn" id="adm-menu-tog">${ms('menu')}</button>
              <button type="button" class="btn btn-outline btn-sm" id="adm-collapse-btn" title="Collapse sidebar">${ms('side_navigation')}</button>
              <div><div class="adm-breadcrumb">Telangana Echo / ${esc(t(state.tab))}</div><h1>${esc(t(state.tab))}</h1></div>
            </div>
            <div class="row wrap" style="gap:8px">
              <button type="button" class="btn btn-primary btn-sm" data-tab="editor">${ms('post_add')} Add News</button>
              <button type="button" class="btn btn-outline btn-sm" id="adm-lang-tog">${state.lang === 'en' ? 'తెలుగు' : 'English'}</button>
              <span class="muted" style="font-size:13px;font-weight:600">${esc(state.data.user.name)}</span>
            </div>
          </header>
          ${state.message ? `<div class="banner-msg ${state.isError ? 'err' : ''}">${esc(state.message)}</div>` : ''}
          ${bodyHtml}
        </main>
        <nav class="adm-bnav" aria-label="Mobile Admin Navigation">
          <button type="button" data-tab="overview" class="${state.tab === 'overview' ? 'active' : ''}">${ms('space_dashboard')}<span>Home</span></button>
          <button type="button" data-tab="articles" class="${state.tab === 'articles' ? 'active' : ''}">${ms('article')}<span>News</span></button>
          <button type="button" data-tab="editor" class="adm-add-fab" aria-label="Create News">${ms('add')}</button>
          <button type="button" data-tab="articles" class="${state.filter === 'review' ? 'active' : ''}">${ms('pending_actions')}<span>Review</span></button>
          <button type="button" id="adm-bnav-more">${ms('menu')}<span>More</span></button>
        </nav>
      </div>
      ${renderReviewModal()}`
    bindEvents()
    if (window.TE_ADMIN_CMS && ['inbox', 'pages', 'policies', 'careers', 'adpkgs'].includes(state.tab)) {
      document.querySelectorAll('[data-inb-tab]').forEach(b => b.onclick = () => { state.inboxTab = b.dataset.inbTab; render() })
      window.TE_ADMIN_CMS.bindCmsEvents(api, async () => { state.inboxData = await window.TE_ADMIN_CMS.loadInbox(true); render() }, flash)
    }
    if (window.TE_ADMIN_CMS && state.tab === 'idcards') {
      window.TE_ADMIN_CMS.bindV3Events(api, async () => { state.idCardsData = await api('/api/admin/id-cards'); render() }, flash, state.idCardsData?.cards || [])
    }
    if (window.TE_ADMIN_V4 && ['teleprompter', 'hr', 'crm', 'automations', 'integrations'].includes(state.tab)) {
      const refMap = {
        teleprompter: ['/api/admin/teleprompter', 'tpData'],
        hr: ['/api/admin/hr/state', 'hrData'],
        crm: ['/api/admin/crm/state', 'crmData'],
        automations: ['/api/admin/automations', 'autoData'],
        integrations: ['/api/admin/integrations/summary', 'intData']
      }
      const [epUrl, key] = refMap[state.tab]
      window.TE_ADMIN_V4.bindV4Admin(state.tab, api, state[key], async () => { state[key] = await api(epUrl); render() }, flash)
    }
  }

  function bindEvents() {
    document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { state.tab = b.dataset.tab; state.message = ''; render() })
    $('adm-menu-tog')?.addEventListener('click', () => $('adm-shell')?.classList.toggle('open'))
    $('adm-bnav-more')?.addEventListener('click', () => $('adm-shell')?.classList.toggle('open'))
    $('adm-collapse-btn')?.addEventListener('click', () => { state.sidebarCollapsed = !state.sidebarCollapsed; $('adm-shell')?.classList.toggle('is-collapsed', state.sidebarCollapsed) })
    $('adm-lang-tog')?.addEventListener('click', () => { state.lang = state.lang === 'en' ? 'te' : 'en'; localStorage.teAdmLang = state.lang; render() })
    $('adm-logout')?.addEventListener('click', async () => { closeNewsroomSSE(); await api('/api/auth/logout', {}); state.data = null; renderLogin('Signed out.') })

    // Review / Request Changes Modal
    document.querySelectorAll('[data-req-changes]').forEach(b => b.onclick = () => openReviewModal(b.dataset.reqChanges))
    $('rev-modal-cancel')?.addEventListener('click', () => { state.reviewModalId = ''; render() })
    $('rev-modal-close')?.addEventListener('click', () => { state.reviewModalId = ''; render() })
    $('rev-modal-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const note = $('rev-note').value.trim()
      if (!note) return
      try {
        await api('/api/admin/post/review', { id: state.reviewModalId, action: 'request_changes', note })
        state.reviewModalId = ''
        if (state.tab === 'editor') { state.tab = 'articles'; state.editingId = null }
        await load(); flash('Changes requested — reporter notified in real time!')
      } catch (err) { flash(err.message, true) }
    })

    // Articles & Bulk
    document.querySelectorAll('[data-filter]').forEach(b => b.onclick = () => { state.filter = b.dataset.filter; render() })
    $('art-search')?.addEventListener('input', e => { state.search = e.target.value; render() })
    document.querySelectorAll('[data-sel]').forEach(cb => cb.onchange = () => cb.checked ? state.selected.add(cb.dataset.sel) : state.selected.delete(cb.dataset.sel))
    document.querySelectorAll('[data-bulk]').forEach(b => b.onclick = async () => {
      if (!state.selected.size) return flash('Select articles first.', true)
      if (b.dataset.bulk === 'purge' && !confirm(`Permanently delete ${state.selected.size} article(s) AND their linked image/video from SQLite & Cloudinary/uploads?`)) return
      const res = await api('/api/admin/post/bulk', { ids: [...state.selected], op: b.dataset.bulk })
      state.selected.clear(); await load()
      flash(b.dataset.bulk === 'purge' ? `Deleted permanently (media cleaned: ${res.mediaDeleted || 0}).` : 'Bulk action done.')
    })
    document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => { state.editingId = b.dataset.edit; state.edAiText = ''; state.tab = 'editor'; render() })
    document.querySelectorAll('[data-quick-pub]').forEach(b => b.onclick = async () => {
      await api('/api/admin/post/review', { id: b.dataset.quickPub, action: 'publish' })
      await load(); flash('News approved & published to live website!')
    })
    document.querySelectorAll('[data-poster]').forEach(b => b.onclick = () => { state.editingId = b.dataset.poster; state.tab = 'poster'; render() })
    document.querySelectorAll('[data-newspaper]').forEach(b => b.onclick = () => { state.editingId = b.dataset.newspaper; state.tab = 'newsstudio'; render() })
    document.querySelectorAll('[data-oneclick]').forEach(b => b.onclick = async () => {
      b.disabled = true; b.textContent = 'Generating…'
      try {
        const r = await api('/api/echo/oneclick', { articleId: b.dataset.oneclick, useAi: true })
        const p = r.pack || {}
        const w = document.createElement('div')
        w.style.cssText = 'position:fixed;inset:0;z-index:999;background:rgba(15,23,42,.65);display:flex;align-items:center;justify-content:center;padding:16px'
        w.innerHTML = `<div style="background:#fff;border-radius:16px;max-width:860px;width:100%;max-height:88vh;overflow:auto;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,.35)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
            <div><h3 style="margin:0;color:#071B38">Echo OneClick — Multi-Format Pack</h3><small style="color:#64748B">Source: ${esc(p.provider || 'template')} • Ready for human approval</small></div>
            <button type="button" class="btn btn-outline btn-sm" id="oc-close">Close</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;font-size:12.5px">
            <div class="panel"><strong>Website URL</strong><div style="word-break:break-all;margin:6px 0"><a href="${esc(p.websiteUrl)}" target="_blank">${esc(p.websiteUrl)}</a></div><a class="btn btn-navy btn-sm" href="${esc(p.clippingUrl)}" target="_blank">Open Newspaper Clipping</a></div>
            <div class="panel"><strong>Breaking Ticker</strong><textarea rows="3" style="width:100%;margin-top:6px">${esc(p.tickerLine)}</textarea></div>
            <div class="panel"><strong>WhatsApp Message</strong><textarea rows="4" style="width:100%;margin-top:6px">${esc(p.whatsappText)}</textarea></div>
            <div class="panel"><strong>Instagram Caption</strong><textarea rows="4" style="width:100%;margin-top:6px">${esc(p.instagramCaption)}</textarea></div>
            <div class="panel"><strong>YouTube Description</strong><textarea rows="4" style="width:100%;margin-top:6px">${esc(p.youtubeDescription)}</textarea></div>
            <div class="panel"><strong>60-Sec Broadcast Script</strong><textarea rows="4" style="width:100%;margin-top:6px">${esc(p.script60s)}</textarea></div>
            <div class="panel"><strong>Telugu / Hindi Headlines</strong><textarea rows="3" style="width:100%;margin-top:6px">${esc((p.teluguHeadline || '') + '\n' + (p.hindiHeadline || ''))}</textarea></div>
            <div class="panel"><strong>Audio News Stream</strong><audio controls src="${esc(p.audioUrl)}" style="width:100%;margin-top:8px"></audio></div>
          </div>
        </div>`
        document.body.appendChild(w)
        w.querySelector('#oc-close').onclick = () => w.remove()
        w.onclick = e => { if (e.target === w) w.remove() }
        flash('Echo OneClick pack generated!')
      } catch (err) { flash(err.message, true) }
      finally { b.disabled = false; b.innerHTML = `${ms('bolt')} OneClick` }
    })
    document.querySelectorAll('[data-brk-off]').forEach(b => b.onclick = async () => { await api('/api/admin/post/bulk', { ids: [b.dataset.brkOff], op: 'breaking_off' }); await load() })

    // Editor (Image & Video upload + Cloudinary + Echo AI)
    const dz = $('ed-drop'), fi = $('ed-file')
    if (dz && fi) {
      dz.onclick = () => fi.click()
      fi.onchange = () => {
        const f = fi.files[0]; if (!f) return
        dz.textContent = 'Uploading image…'
        const r = new FileReader()
        r.onload = async () => {
          try {
            const x = await api('/api/admin/upload', { filename: f.name, dataUrl: r.result })
            $('ed-img').value = x.url
            if ($('ed-img-pid')) $('ed-img-pid').value = x.publicId || ''
            if ($('ed-img-prev')) $('ed-img-prev').innerHTML = `<div class="row" style="gap:8px"><img src="${esc(x.url)}" style="height:56px;width:88px;object-fit:cover;border-radius:8px;border:1px solid #CBD5E1"><button type="button" class="btn btn-ghost btn-sm" id="ed-img-rm" style="color:var(--md-red)">Remove Image</button></div>`
            $('ed-img-rm')?.addEventListener('click', () => { $('ed-img').value = '0'; if ($('ed-img-pid')) $('ed-img-pid').value = ''; $('ed-img-prev').innerHTML = '' })
            dz.textContent = `Uploaded (${x.provider === 'cloudinary' ? 'Cloudinary CDN' : 'Local'}): ${x.filename}`
          } catch (err) { dz.textContent = err.message; flash(err.message, true) }
        }
        r.readAsDataURL(f)
      }
    }
    $('ed-img-rm')?.addEventListener('click', () => { $('ed-img').value = '0'; if ($('ed-img-pid')) $('ed-img-pid').value = ''; $('ed-img-prev').innerHTML = '' })

    const vdz = $('ed-vid-drop'), vfi = $('ed-vid-file')
    if (vdz && vfi) {
      vdz.onclick = () => vfi.click()
      vfi.onchange = () => {
        const f = vfi.files[0]; if (!f) return
        vdz.textContent = 'Uploading video… please wait'
        const r = new FileReader()
        r.onload = async () => {
          try {
            const x = await api('/api/admin/upload', { filename: f.name, dataUrl: r.result })
            $('ed-vid-url').value = x.url
            if ($('ed-vid-pid')) $('ed-vid-pid').value = x.publicId || ''
            if ($('ed-vid-prev')) $('ed-vid-prev').innerHTML = `<video src="${esc(x.url)}" controls style="width:100%;max-height:130px;border-radius:8px;background:#0F172A"></video><button type="button" class="btn btn-ghost btn-sm" id="ed-vid-rm" style="color:var(--md-red)">Remove Video</button>`
            $('ed-vid-rm')?.addEventListener('click', () => { $('ed-vid-url').value = ''; if ($('ed-vid-pid')) $('ed-vid-pid').value = ''; $('ed-vid-prev').innerHTML = '' })
            vdz.textContent = `Video uploaded (${x.provider === 'cloudinary' ? 'Cloudinary CDN' : 'Local'}): ${x.filename}`
          } catch (err) { vdz.textContent = err.message; flash(err.message, true) }
        }
        r.readAsDataURL(f)
      }
    }
    $('ed-vid-rm')?.addEventListener('click', () => { $('ed-vid-url').value = ''; if ($('ed-vid-pid')) $('ed-vid-pid').value = ''; $('ed-vid-prev').innerHTML = '' })

    document.querySelectorAll('[data-save-status]').forEach(b => b.onclick = async () => {
      state.edDirty = false
      await api('/api/admin/post/save', {
        id: state.editingId, catSlug: $('ed-cat').value, district: $('ed-dist').value,
        author: $('ed-author').value, img: $('ed-img').value.trim() || '0',
        imgPublicId: $('ed-img-pid')?.value || '',
        imgCredit: $('ed-credit').value.trim(),
        videoUrl: $('ed-vid-url')?.value.trim() || '',
        videoPublicId: $('ed-vid-pid')?.value || '',
        en: [$('ed-en0').value.trim(), $('ed-en1').value.trim()], te: [$('ed-te0').value.trim(), $('ed-te1').value.trim()], hi: [$('ed-hi0').value.trim(), $('ed-hi1').value.trim()],
        enSub: $('ed-en-sub').value.trim(), teSub: $('ed-te-sub').value.trim(), hiSub: $('ed-hi-sub').value.trim(),
        featured: $('ed-feat').checked, breaking: $('ed-brk').checked, isGroundReport: $('ed-gnd').checked,
        isInvestigation: $('ed-inv').checked, allowComments: $('ed-comm').checked, status: b.dataset.saveStatus
      })
      state.tab = 'articles'; state.editingId = null; state.edAiText = ''; await load(); flash('Article saved.')
    })
    document.querySelectorAll('[data-ai]').forEach(b => b.onclick = async () => {
      const box = $('ed-ai-out'), txt = $('ed-ai-txt')
      box.classList.remove('hidden'); txt.textContent = 'Running Echo AI…'
      try {
        const src = `${$('ed-en0').value}\n${$('ed-en1').value}`.trim() || `${$('ed-te0').value}\n${$('ed-te1').value}`.trim()
        const target = b.dataset.target || 'en'
        state.edAiTarget = target
        const r = await api('/api/admin/ai', { task: b.dataset.ai, target, text: src, lang: /[\u0C00-\u0C7F]/.test(src) ? 'te' : 'en' })
        state.edAiText = r.result
        txt.textContent = r.result
      } catch (err) { txt.textContent = err.message }
    })
    $('ed-ai-use-head')?.addEventListener('click', () => {
      const h = extractHeadline($('ed-ai-txt')?.textContent || state.edAiText)
      const fld = state.edAiTarget === 'te' ? $('ed-te0') : (state.edAiTarget === 'hi' ? $('ed-hi0') : $('ed-en0'))
      if (h && fld) { fld.value = h; flash('Inserted into headline!') }
    })
    $('ed-ai-use-body')?.addEventListener('click', () => {
      const bodyTxt = ($('ed-ai-txt')?.textContent || state.edAiText || '').trim()
      const fld = state.edAiTarget === 'te' ? $('ed-te1') : (state.edAiTarget === 'hi' ? $('ed-hi1') : $('ed-en1'))
      if (bodyTxt && fld) { fld.value = bodyTxt; flash('Inserted into article body!') }
    })
    $('ed-ai-clear')?.addEventListener('click', () => { state.edAiText = ''; $('ed-ai-out')?.classList.add('hidden') })
    const updEdStats = () => {
      const words = `${$('ed-en0')?.value || ''} ${$('ed-en1')?.value || ''} ${$('ed-te0')?.value || ''} ${$('ed-te1')?.value || ''} ${$('ed-hi0')?.value || ''} ${$('ed-hi1')?.value || ''}`.trim().split(/\s+/).filter(Boolean).length
      const pill = $('ed-stats-pill')
      if (pill) pill.textContent = `${words} words • ${Math.max(1, Math.ceil(words / 180))} min read`
    }
    if ($('ed-stats-pill')) {
      updEdStats()
      ;['ed-en0', 'ed-en1', 'ed-te0', 'ed-te1', 'ed-hi0', 'ed-hi1'].forEach(id => {
        $(id)?.addEventListener('input', () => { state.edDirty = true; updEdStats() })
      })
    }

    // Assignments
    $('ass-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const fd = new FormData(e.target), p = Object.fromEntries(fd.entries())
      const u = state.data.users.find(x => x.id === p.assigned_to)
      p.assigned_name = u?.name || ''
      await api('/api/admin/assignments/save', p); await load(); flash('Assignment created.')
    })
    document.querySelectorAll('[data-ass-del]').forEach(b => b.onclick = async () => { await api('/api/admin/assignments/delete', { id: b.dataset.assDel }); await load() })

    // Photo Editor Studio
    if ($('pe-canvas') && window.TEPhotoEditor) {
      const pe = new window.TEPhotoEditor($('pe-canvas'))
      pe.load(state.photoSrc).catch(() => {})
      $('pe-media-pick').onchange = e => { state.photoSrc = e.target.value; pe.load(e.target.value) }
      $('pe-file').onchange = e => {
        const f = e.target.files[0]; if (!f) return
        const r = new FileReader()
        r.onload = () => { state.photoSrc = r.result; pe.load(r.result) }
        r.readAsDataURL(f)
      }
      $('pe-crop').onchange = e => { pe.pushHistory('crop'); pe.cropRatio = e.target.value; pe.render() }
      $('pe-rot').onclick = () => { pe.pushHistory('rotate'); pe.rotation += 90; pe.render() }
      $('pe-fx').onclick = () => { pe.pushHistory('flip'); pe.flipX = !pe.flipX; pe.render() }
      $('pe-undo').onclick = () => pe.undo()
      $('pe-redo').onclick = () => pe.redo()
      $('pe-br').oninput = e => { pe.brightness = Number(e.target.value); pe.render() }
      $('pe-co').oninput = e => { pe.contrast = Number(e.target.value); pe.render() }
      $('pe-sa').oninput = e => { pe.saturation = Number(e.target.value); pe.render() }
      $('pe-bl').oninput = e => { pe.blur = Number(e.target.value); pe.render() }
      $('pe-mask').onchange = e => { pe.maskMode = e.target.checked }
      $('pe-wm').onchange = e => { pe.watermark = e.target.checked; pe.render() }
      $('pe-txt').oninput = e => { pe.overlayText = e.target.value; pe.render() }
      $('pe-cmp').onchange = e => { pe.compareOriginal = e.target.checked; pe.render() }
      $('pe-dl').onclick = () => { const a = document.createElement('a'); a.download = 'te-edited.jpg'; a.href = pe.exportDataUrl('image/jpeg', 0.88); a.click() }
      $('pe-save').onclick = async () => {
        const res = await api('/api/admin/media/save-edited', { dataUrl: pe.exportDataUrl('image/jpeg', 0.88), originalUrl: state.photoSrc.slice(0, 200), opsSummary: pe.ops.join(',') || 'adjust' })
        await load(); flash('Saved edited copy to Media Library: ' + res.url)
      }
    }

    // Echo AI Studio
    document.querySelectorAll('[data-aitask]').forEach(b => b.onclick = async () => {
      $('ai-out').value = 'Running Echo AI…'
      try {
        const r = await api('/api/admin/ai', { task: b.dataset.aitask, target: b.dataset.target, text: $('ai-in').value, lang: /[\u0C00-\u0C7F]/.test($('ai-in').value) ? 'te' : 'en' })
        state.aiOutput = r.result; state.aiProvider = r.provider
        $('ai-out').value = r.result
      } catch (err) { $('ai-out').value = err.message }
    })
    $('ai-copy')?.addEventListener('click', () => { navigator.clipboard?.writeText($('ai-out').value); flash('Copied AI output.') })
    $('ai-clear')?.addEventListener('click', () => { state.aiOutput = ''; $('ai-out').value = '' })
    $('ai-dup-check')?.addEventListener('click', async () => {
      const r = await api('/api/admin/ai/duplicates', { text: $('ai-in').value })
      $('ai-dup-out').innerHTML = r.matches.length
        ? r.matches.map(m => `<div><strong>${m.score}% match:</strong> ${esc(m.title)} (${esc(m.district)})</div>`).join('')
        : '<span style="color:var(--md-green)">No similar existing articles found.</span>'
    })

    // 3-Panel e-Paper Studio
    let dragFrom = null
    document.querySelectorAll('[data-drag-idx]').forEach(el => {
      el.ondragstart = () => { dragFrom = Number(el.dataset.dragIdx) }
      el.ondragover = e => e.preventDefault()
      el.ondrop = () => {
        const to = Number(el.dataset.dragIdx); if (dragFrom === null || dragFrom === to) return
        state.epSelectedIds.splice(to, 0, state.epSelectedIds.splice(dragFrom, 1)[0]); dragFrom = null; render()
      }
    })
    document.querySelectorAll('[data-ep-add]').forEach(b => b.onclick = () => { state.epSelectedIds.push(b.dataset.epAdd); render() })
    document.querySelectorAll('[data-ep-rem]').forEach(b => b.onclick = () => { state.epSelectedIds = state.epSelectedIds.filter(x => x !== b.dataset.epRem); render() })
    $('ep-auto')?.addEventListener('click', () => { state.epSelectedIds = state.data.posts.filter(p => p.status === 'published').slice(0, 7).map(p => p.id); render(); flash('Auto-layout applied from top approved stories.') })
    $('ep-cols')?.addEventListener('change', e => { state.epStyle.cols = Number(e.target.value); render() })
    $('ep-fsize')?.addEventListener('input', e => { state.epStyle.size = Number(e.target.value); if ($('ep-sheet')) $('ep-sheet').style.fontSize = e.target.value + 'px' })
    $('ep-marg')?.addEventListener('input', e => { state.epStyle.margin = Number(e.target.value); if ($('ep-sheet')) $('ep-sheet').style.padding = e.target.value + 'px' })
    $('ep-accent')?.addEventListener('input', e => { state.epStyle.accent = e.target.value; if ($('ep-sheet')) $('ep-sheet').style.setProperty('--paper-accent', e.target.value) })
    $('ep-publish')?.addEventListener('click', async () => {
      await api('/api/admin/epaper/save', { id: state.epEditingId || undefined, title: 'Telangana Echo Daily', titleTe: $('ep-title-te').value, date: $('ep-date').value, district: $('ep-dist').value, language: $('ep-lang').value, template: $('ep-tpl').value, columns: state.epStyle.cols, accent: state.epStyle.accent, articleIds: state.epSelectedIds, published: true })
      await load(); flash('e-Paper edition published!')
    })
    $('ep-print')?.addEventListener('click', () => setTimeout(() => window.print(), 20))
    const admEpQr = $('adm-ep-qr')
    if (admEpQr && window.TE_POSTER?.drawQrMatrix) {
      requestAnimationFrame(() => window.TE_POSTER.drawQrMatrix(admEpQr.getContext('2d'), `${location.origin}/epaper`, 3, 3, 42))
    }
    document.querySelectorAll('[data-ep-load]').forEach(b => b.onclick = () => { const e = state.data.epapers.find(x => x.id === b.dataset.epLoad); if (e) { state.epEditingId = e.id; state.epSelectedIds = [...e.articleIds]; render() } })

    // Live TV
    $('live-settings-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/settings', Object.fromEntries(new FormData(e.target).entries())); await load(); flash('Live broadcast & OBS overlay updated.') })
    $('prog-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/live/program/save', Object.fromEntries(new FormData(e.target).entries())); await load() })
    document.querySelectorAll('[data-prog-del]').forEach(b => b.onclick = async () => { await api('/api/admin/live/program/delete', { id: b.dataset.progDel }); await load() })

    if (state.tab === 'credentials' && $('cred-root') && window.TE_CREDENTIALS) {
      window.TE_CREDENTIALS.mountCredentials($('cred-root'), { api, flash })
    }
    if (state.tab === 'newsstudio' && $('ns-root') && window.TE_NEWS_STUDIO) {
      window.TE_NEWS_STUDIO.mountStudio($('ns-root'), { articles: state.data.posts || [], api, flash, initialArticleId: state.editingId || '' })
    }
    // Poster & Brand Kit
    if ($('ap-canvas') && window.TE_POSTER) {
      const drawAp = () => {
        const a = state.data.posts.find(x => x.id === $('ap-article').value) || state.data.posts[0]
        window.TE_POSTER.renderPoster($('ap-canvas'), { format: $('ap-format').value, headline: $('ap-head').value, secondaryHeadline: $('ap-sec-head').value, body: $('ap-body').value, category: $('ap-cat').value, reporter: $('ap-rep').value, bgColor: $('ap-bg').value, img: a?.img || '0', url: `${location.origin}/news/${a?.slug || ''}` })
      }
      ;['ap-article', 'ap-format', 'ap-head', 'ap-sec-head', 'ap-body', 'ap-cat', 'ap-rep', 'ap-bg'].forEach(id => $(id).addEventListener('input', drawAp))
      $('ap-png').onclick = () => window.TE_POSTER.downloadCanvas($('ap-canvas'), 'te-social.png', 'image/png')
      $('ap-jpg').onclick = () => window.TE_POSTER.downloadCanvas($('ap-canvas'), 'te-social.jpg', 'image/jpeg')
      $('ap-pdf').onclick = () => window.TE_POSTER.printClippingCanvas($('ap-canvas'), 'Telangana Echo')
      drawAp()
    }
    if ($('id-canvas') && window.TE_POSTER) {
      const drawId = () => window.TE_POSTER.renderPressIdCard($('id-canvas'), { name: $('id-name').value, role: $('id-role').value, district: $('id-dist').value, idNo: $('id-no').value, blood: $('id-blood').value, valid: $('id-valid').value })
      ;['id-name', 'id-role', 'id-dist', 'id-no', 'id-blood', 'id-valid'].forEach(id => $(id).addEventListener('input', drawId))
      $('id-dl-png').onclick = () => window.TE_POSTER.downloadCanvas($('id-canvas'), 'te-press-id.png')
      $('id-print').onclick = () => window.TE_POSTER.printClippingCanvas($('id-canvas'), 'TE Press ID')
      drawId()
    }
    if ($('yt-canvas') && window.TE_POSTER) {
      const drawYt = () => window.TE_POSTER.renderYoutubeBanner($('yt-canvas'), { title: $('yt-title').value, subtitle: $('yt-sub').value })
      ;['yt-title', 'yt-sub'].forEach(id => $(id).addEventListener('input', drawYt))
      $('yt-dl-png').onclick = () => window.TE_POSTER.downloadCanvas($('yt-canvas'), 'te-youtube-banner-2560x1440.png')
      drawYt()
    }

    // Simple tables
    $('ml-file')?.addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = async () => { try { const x = await api('/api/admin/upload', { filename: f.name, dataUrl: r.result }); await load(); flash(`Uploaded image (${x.provider}): ${x.filename}`) } catch (err) { flash(err.message, true) } }; r.readAsDataURL(f) })
    $('ml-vid-file')?.addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = async () => { try { const x = await api('/api/admin/upload', { filename: f.name, dataUrl: r.result }); await load(); flash(`Uploaded video (${x.provider}): ${x.filename}`) } catch (err) { flash(err.message, true) } }; r.readAsDataURL(f) })
    document.querySelectorAll('[data-copy]').forEach(b => b.onclick = () => { navigator.clipboard?.writeText(b.dataset.copy); flash('URL copied.') })
    document.querySelectorAll('[data-ml-del]').forEach(b => b.onclick = async () => {
      if (!confirm('Delete this media asset from SQLite AND Cloudinary/local uploads?')) return
      await api('/api/admin/media/delete', { id: b.dataset.mlDel }); await load(); flash('Media asset deleted.')
    })
    document.querySelectorAll('[data-cit-save]').forEach(b => b.onclick = async () => { await api('/api/admin/citizen/update', { id: b.dataset.citSave, status: $('cs-' + b.dataset.citSave).value }); await load() })
    document.querySelectorAll('[data-cm]').forEach(b => b.onclick = async () => { await api('/api/admin/comments/moderate', { id: b.dataset.cm, status: b.dataset.st, op: b.dataset.op }); await load() })
    $('cat-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/categories/save', Object.fromEntries(new FormData(e.target).entries())); await load() })
    document.querySelectorAll('[data-cat-nav]').forEach(b => b.onclick = async () => { const c = state.data.categories.find(x => x.id === b.dataset.catNav); if (c) { await api('/api/admin/categories/save', { ...c, show_in_nav: !c.show_in_nav, active: !!c.active }); await load() } })
    $('user-form')?.addEventListener('submit', async e => { e.preventDefault(); try { await api('/api/admin/users/save', Object.fromEntries(new FormData(e.target).entries())); await load() } catch (err) { flash(err.message, true) } })
    document.querySelectorAll('[data-user-del]').forEach(b => b.onclick = async () => { await api('/api/admin/users/delete', { id: b.dataset.userDel }); await load() })
    $('ad-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/ad/save', Object.fromEntries(new FormData(e.target).entries())); await load() })
    document.querySelectorAll('[data-ad-del]').forEach(b => b.onclick = async () => { await api('/api/admin/ad/delete', { id: b.dataset.adDel }); await load() })
    $('poll-form')?.addEventListener('submit', async e => { e.preventDefault(); const fd = new FormData(e.target); await api('/api/admin/poll/save', { questionEn: fd.get('questionEn'), options: fd.get('options').split('\n').map((s, i) => ({ id: 'o' + (i + 1), en: s.trim(), te: s.trim(), votes: 0 })).filter(o => o.en), active: true }); await load() })
    document.querySelectorAll('[data-poll-del]').forEach(b => b.onclick = async () => { await api('/api/admin/poll/delete', { id: b.dataset.pollDel }); await load() })
    document.querySelectorAll('[data-hp-tog]').forEach(cb => cb.onchange = () => { state.data.settings.homepageSections[Number(cb.dataset.hpTog)].enabled = cb.checked })
    document.querySelectorAll('[data-hp-move]').forEach(b => b.onclick = () => { const a = state.data.settings.homepageSections, i = Number(b.dataset.hpMove), j = i + Number(b.dataset.dir); if (j >= 0 && j < a.length) { [a[i], a[j]] = [a[j], a[i]]; render() } })
    $('hp-save')?.addEventListener('click', async () => { await api('/api/admin/settings', { homepageSections: state.data.settings.homepageSections }); flash('Layout saved.') })
    $('settings-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/settings', Object.fromEntries(new FormData(e.target).entries())); await load(); flash('Settings saved.') })
  }

  // Keyboard Ctrl+K quick jump to Echo AI or New Story
  window.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault()
      if (state.data && !state.isReporterMode) {
        const dest = prompt('Quick jump (overview, articles, editor, ai, epaper, photo, poster, live, assignments, users, settings):')
        if (dest && L.en[dest.trim()]) { state.tab = dest.trim(); render() }
      }
    }
  })

  load()
})()
