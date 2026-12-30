// =====================================================================
// Telangana Echo 4.0 — Public Flagship Ecosystem Pages
// - Hyperlocal Telangana News Network (/hyperlocal, /location/:slug)
// - Citizen Journalism — ప్రజల గొంతుక (/citizen, /public-issues)
// - Echo Voice Pro (/listen, /listen/* — car mode, low-data, bulletins)
// - Personal Reader Account (/account, /my-feed)
// =====================================================================
(function () {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const ms = n => `<span class="ms" aria-hidden="true">${n}</span>`
  const readerId = () => localStorage.teReaderId || (localStorage.teReaderId = 'rd-' + Math.random().toString(36).slice(2, 12))

  let locCache = null
  let issueCache = null
  let prefCache = null

  async function loadLocations() {
    if (locCache) return locCache
    try { const r = await fetch('/api/locations'); locCache = (await r.json()).items || [] } catch { locCache = [] }
    return locCache
  }
  async function loadPublicIssues(district = '') {
    try {
      const r = await fetch('/api/public-issues' + (district ? `?district=${encodeURIComponent(district)}` : ''))
      issueCache = await r.json()
    } catch { issueCache = { items: [], timelines: {} } }
    return issueCache
  }
  async function loadPrefs() {
    if (prefCache) return prefCache
    try { prefCache = await (await fetch(`/api/reader/prefs?rid=${encodeURIComponent(readerId())}`)).json() } catch { prefCache = { followed_districts: [], followed_categories: [], followed_locations: [], audio_bookmarks: [] } }
    return prefCache
  }
  async function savePrefs(patch) {
    const cur = await loadPrefs()
    const next = { ...cur, ...patch, reader_id: readerId() }
    prefCache = next
    await fetch('/api/reader/prefs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(next) }).catch(() => {})
    return next
  }

  function renderHyperlocal(posts = [], slugParam = '', lang = 'en') {
    const locs = locCache || []
    const districts = locs.filter(l => l.level === 'district')
    const activeLoc = slugParam ? locs.find(l => l.slug === slugParam.toLowerCase()) : null
    const filterName = activeLoc ? (activeLoc.district_name || activeLoc.name_en) : ''
    const mandals = activeLoc?.level === 'district' ? locs.filter(l => l.parent_id === activeLoc.id) : (activeLoc?.district_name ? locs.filter(l => l.level === 'mandal' && l.district_name === activeLoc.district_name) : locs.filter(l => l.level === 'mandal'))
    const villages = activeLoc?.level === 'mandal' ? locs.filter(l => l.parent_id === activeLoc.id) : locs.filter(l => l.level === 'village')
    const locPosts = filterName ? posts.filter(p => (p.district || '').toLowerCase() === filterName.toLowerCase()) : posts.slice(0, 12)
    const locName = l => lang === 'te' ? (l.name_te || l.name_en) : lang === 'hi' ? (l.name_hi || l.name_en) : l.name_en

    return `
      <main id="main-content" class="container main-content" style="padding-top:20px">
        <div class="dyn-crumb"><a href="/" data-nav="/">Home</a> › <span>Hyperlocal Telangana Network</span>${activeLoc ? ` › <strong>${esc(locName(activeLoc))}</strong>` : ''}</div>
        <div class="dyn-hero">
          <span class="badge">HYPERLOCAL NETWORK</span>
          <h1>${ms('map')} ${activeLoc ? esc(locName(activeLoc)) : 'Telangana → District → Mandal → Village'}</h1>
          <p>Select your District, Mandal, or Village for verified local news, citizen problems, weather, e-Paper editions, and reporting updates.</p>
        </div>

        <div class="panel" style="margin-bottom:16px">
          <div style="font-size:11.5px;font-weight:800;text-transform:uppercase;color:var(--muted);margin-bottom:8px">Districts</div>
          <div class="row wrap" style="gap:6px;margin-bottom:12px">
            <a href="/hyperlocal" data-nav="/hyperlocal" class="district-chip ${!activeLoc ? 'active' : ''}">All Telangana</a>
            ${districts.map(d => `<a href="/location/${esc(d.slug)}" data-nav="/location/${esc(d.slug)}" class="district-chip ${activeLoc?.id === d.id ? 'active' : ''}">${esc(locName(d))}</a>`).join('')}
          </div>
          ${mandals.length ? `
            <div style="font-size:11.5px;font-weight:800;text-transform:uppercase;color:var(--muted);margin-bottom:8px">Mandals</div>
            <div class="row wrap" style="gap:6px;margin-bottom:12px">
              ${mandals.map(m => `<a href="/location/${esc(m.slug)}" data-nav="/location/${esc(m.slug)}" class="district-chip ${activeLoc?.id === m.id ? 'active' : ''}">${esc(locName(m))} (${esc(m.district_name)})</a>`).join('')}
            </div>` : ''}
          ${villages.length ? `
            <div style="font-size:11.5px;font-weight:800;text-transform:uppercase;color:var(--muted);margin-bottom:8px">Villages / Wards</div>
            <div class="row wrap" style="gap:6px">
              ${villages.map(v => `<a href="/location/${esc(v.slug)}" data-nav="/location/${esc(v.slug)}" class="district-chip ${activeLoc?.id === v.id ? 'active' : ''}">${esc(locName(v))} → ${esc(v.mandal_name)}</a>`).join('')}
            </div>` : ''}
          ${activeLoc ? `<div style="margin-top:12px"><button type="button" class="btn btn-primary btn-sm" id="v4-follow-loc" data-loc="${esc(activeLoc.name_en)}">${ms('notifications_active')} Follow ${esc(locName(activeLoc))}</button></div>` : ''}
        </div>

        <div class="ed-section-head">
          <h2 class="ed-section-title">Local Reports ${filterName ? `— ${esc(filterName)}` : ''}</h2>
          <span class="ed-section-rule"></span>
          <a href="/citizen" data-nav="/citizen" class="ed-section-link">Report Local Problem →</a>
        </div>
        <div class="news-grid-3">
          ${locPosts.map(p => `
            <a href="/news/${esc(p.slug)}" data-nav="/news/${esc(p.slug)}" class="panel" style="display:block">
              <span class="kicker">${esc(p.district)} • ${esc(p.catSlug)}</span>
              <h3 style="margin:6px 0;font-family:var(--font-serif);font-size:17px">${esc((p[lang]?.[0] || p.en?.[0] || p.te?.[0]))}</h3>
              <p class="muted" style="font-size:13px;margin:0">${esc(((p[lang]?.[1] || p.en?.[1] || '').slice(0, 120)))}…</p>
            </a>`).join('') || '<div class="empty-state">No published articles for this location yet. Be the first citizen reporter to submit an update!</div>'}
        </div>
      </main>`
  }

  function renderCitizenHub(districts = []) {
    const items = issueCache?.items || []
    const timelines = issueCache?.timelines || {}
    return `
      <main id="main-content" class="container main-content" style="padding-top:20px">
        <div class="dyn-crumb"><a href="/" data-nav="/">Home</a> › <strong>Citizen Journalism — ప్రజల గొంతుక</strong></div>
        <div class="dyn-hero">
          <span class="badge">ప్రజల గొంతుక • CITIZEN DESK</span>
          <h1>${ms('record_voice_over')} Report Local Problems &amp; Community Voice</h1>
          <p>Newsroom civic journalism platform (distinct from official government portals). All public submissions undergo editorial verification before publication.</p>
          <div class="row wrap" style="margin-top:14px;gap:8px">
            <a href="/submit" data-nav="/submit" class="btn btn-primary">${ms('report_problem')} Report My Problem</a>
            <a href="/track-complaint" data-nav="/track-complaint" class="btn btn-on-dark">${ms('track_changes')} Track Issue ID</a>
          </div>
        </div>

        <div class="adm-grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-bottom:20px">
          ${[
            ['report_problem', 'Road & Water Problems', 'Highlight potholes, drainage, power & drinking water issues.', '/submit'],
            ['photo_camera', 'Citizen Reporter', 'Upload field photos, videos & local developments.', '/submit'],
            ['live_help', 'Ask a Reporter', 'Send public questions for our newsroom desks to verify.', '/page/contact'],
            ['event', 'Request Coverage', 'Invite Telangana Echo reporters to cover community events.', '/page/contact'],
            ['security', 'Anonymous Tip', 'Private tip submission without exposing your identity.', '/submit'],
            ['verified', 'Success Stories', 'Track resolved public issues & before/after impact.', '/public-issues']
          ].map(([ico, t, d, href]) => `
            <a href="${href}" data-nav="${href}" class="panel" style="display:block">
              <div style="color:var(--red);margin-bottom:6px">${ms(ico)}</div>
              <strong style="display:block;font-size:15px">${esc(t)}</strong>
              <p class="muted" style="font-size:12.5px;margin:4px 0 0">${esc(d)}</p>
            </a>`).join('')}
        </div>

        <div class="ed-section-head">
          <h2 class="ed-section-title">Approved Public Issues &amp; Impact Tracker</h2>
          <span class="ed-section-rule"></span>
        </div>
        <div style="display:grid;gap:12px">
          ${items.map(it => `
            <div class="panel">
              <div class="row spread wrap">
                <div><span class="badge ${it.status === 'Resolved' ? 'badge-green' : 'badge-navy'}">${esc(it.status)}</span> <span class="kicker">${esc(it.tracking_id)} • ${esc(it.district)} ${esc(it.mandal || '')}</span></div>
                <small class="muted">${new Date(it.created_at).toLocaleDateString('en-IN')}</small>
              </div>
              <h3 style="margin:6px 0 4px;font-family:var(--font-serif)">${esc(it.title)}</h3>
              <p style="font-size:13.5px;margin:0 0 8px">${esc(it.description || '')}</p>
              ${(timelines[it.tracking_id] || []).length ? `<div style="border-top:1px dashed var(--border);padding-top:8px;font-size:12px;color:var(--muted)">Timeline: ${(timelines[it.tracking_id]).map(t => `${esc(t.status)}`).join(' → ')}</div>` : ''}
            </div>`).join('') || `<div class="panel muted">No public issues published yet — reviewed citizen reports will appear here with full verification timelines.</div>`}
        </div>
      </main>`
  }

  function renderListenPro(posts = [], sub = '', lang = 'en') {
    const tab = sub || 'latest'
    const bm = (prefCache?.audio_bookmarks || JSON.parse(localStorage.teAudioPlaylist || '[]'))
    const lowData = !!prefCache?.low_data_audio
    const list = tab === 'playlist'
      ? posts.filter(p => bm.includes(p.id))
      : tab === 'podcasts'
        ? posts.slice(0, 6)
        : posts.slice(0, 12)
    return `
      <main id="main-content" class="container main-content" style="padding-top:20px">
        <div class="te-radio-hero" style="margin-bottom:18px">
          <span class="badge">ECHO VOICE PRO • MULTILINGUAL AUDIO</span>
          <h1 style="font-family:var(--font-serif);margin:8px 0 4px;color:#fff;font-size:clamp(24px,3.2vw,36px)">${ms('spatial_audio_off')} Listen to Telangana Echo</h1>
          <p style="color:#CBD5E1;margin:0 0 14px">Telugu, English &amp; Hindi audio newsroom — Morning/Evening bulletins, 5-minute roundup, car-friendly hands-free player &amp; low-data mode.</p>
          <div class="row wrap" style="gap:10px">
            <button type="button" class="btn btn-primary btn-lg" id="lv4-play-all" style="min-height:52px;font-size:15px">${ms('play_arrow')} Play Top Bulletin (Car Mode)</button>
            <button type="button" class="btn btn-on-dark btn-lg" id="lv4-stop" style="min-height:52px">${ms('stop')} Stop</button>
            <select id="lv4-lang" style="width:auto;min-height:48px;background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.3);margin:0">
              <option value="en-IN" ${lang === 'en' ? 'selected' : ''} style="color:#111">English (en-IN)</option>
              <option value="te-IN" ${lang === 'te' ? 'selected' : ''} style="color:#111">తెలుగు (te-IN)</option>
              <option value="hi-IN" ${lang === 'hi' ? 'selected' : ''} style="color:#111">हिन्दी (hi-IN)</option>
            </select>
            <label class="row" style="color:#E2E8F0;font-size:13px"><input type="checkbox" id="lv4-lowdata" ${lowData ? 'checked' : ''} style="width:auto"> Low-data mode</label>
          </div>
        </div>

        <div class="subtabs" style="margin-bottom:14px">
          ${[['latest', 'Latest'], ['districts', 'Districts'], ['categories', 'Channels'], ['podcasts', 'Bulletins'], ['playlist', `Playlist (${bm.length})`], ['history', 'History']].map(([k, lbl]) =>
            `<a href="/listen/${k}" data-nav="/listen/${k}" class="${tab === k ? 'active' : ''}" style="padding:8px 14px;border-radius:999px;font-weight:700;font-size:13px;background:${tab === k ? 'var(--navy)' : 'var(--surface)'};color:${tab === k ? '#fff' : 'var(--text)'};border:1px solid var(--border)">${esc(lbl)}</a>`
          ).join('')}
        </div>

        <div style="display:grid;gap:10px">
          ${list.map((p, i) => `
            <div class="panel row spread wrap" style="gap:12px">
              <div style="flex:1;min-width:220px">
                <span class="kicker">${i + 1}. ${esc(p.district)} • ${esc(p.catSlug)}</span>
                <strong style="display:block;font-size:15.5px;margin-top:2px">${esc(p[lang]?.[0] || p.en?.[0] || p.te?.[0])}</strong>
              </div>
              <div class="row-tight">
                <button type="button" class="btn btn-primary btn-sm" data-lv4-play="${esc(p.id)}" style="min-height:42px">${ms('volume_up')} Listen</button>
                <button type="button" class="btn btn-outline btn-sm" data-lv4-bm="${esc(p.id)}" style="min-height:42px">${bm.includes(p.id) ? '★ Saved' : '☆ Queue'}</button>
              </div>
            </div>`).join('') || '<div class="panel muted">No audio items queued here yet. Tap ☆ Queue on any story!</div>'}
        </div>
      </main>`
  }

  function renderReaderAccount(districts = [], categories = [], posts = []) {
    const p = prefCache || {}
    const hist = JSON.parse(localStorage.teReadHistory || '[]')
    const saved = JSON.parse(localStorage.teBookmarks || '[]')
    const followD = p.followed_districts?.length ? p.followed_districts : JSON.parse(localStorage.teFollowDist || '[]')
    const followC = p.followed_categories || []
    return `
      <main id="main-content" class="container main-content" style="padding-top:20px">
        <div class="dyn-hero">
          <span class="badge">PERSONAL READER HUB</span>
          <h1>${ms('person')} My Telangana Echo</h1>
          <p>Guest-friendly personalisation synced to your profile ID — no mandatory login required.</p>
        </div>
        <div class="adm-grid-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px">
          <form id="v4-prefs-form" class="panel" style="display:grid;gap:10px">
            <h3 style="margin:0;font-family:var(--font-serif)">Preferences &amp; Notifications</h3>
            <label class="field-label">Display Name (optional)</label><input name="display_name" value="${esc(p.display_name || '')}" placeholder="Reader name">
            <label class="field-label">Preferred Language</label>
            <select name="lang"><option value="en" ${p.lang === 'en' ? 'selected' : ''}>English</option><option value="te" ${p.lang === 'te' ? 'selected' : ''}>తెలుగు</option><option value="hi" ${p.lang === 'hi' ? 'selected' : ''}>हिन्दी</option></select>
            <label class="field-label">Quiet Hours (e.g. 22:00-07:00)</label><input name="quiet_hours" value="${esc(p.quiet_hours || '')}" placeholder="Optional">
            <label class="row"><input type="checkbox" name="low_data_audio" ${p.low_data_audio ? 'checked' : ''} style="width:auto"> Low-data audio mode</label>
            <button type="submit" class="btn btn-primary btn-sm">Save Preferences</button>
            <div id="v4-prefs-msg" class="muted" style="font-size:12px"></div>
          </form>
          <div class="panel">
            <h3 style="margin:0 0 8px;font-family:var(--font-serif)">Your Activity</h3>
            <div style="font-size:13.5px;display:grid;gap:6px">
              <div>Saved Articles: <strong>${saved.length}</strong></div>
              <div>Reading History: <strong>${hist.length}</strong></div>
              <div>Followed Districts: <strong>${followD.join(', ') || 'None yet'}</strong></div>
              <div>Followed Categories: <strong>${followC.join(', ') || 'None yet'}</strong></div>
            </div>
            <div class="row wrap" style="margin-top:14px;gap:8px">
              <a href="/archive" data-nav="/archive" class="btn btn-outline btn-sm">View Archive &amp; History</a>
              <a href="/page/privacy" data-nav="/page/privacy" class="btn btn-outline btn-sm">Privacy &amp; Data Request</a>
            </div>
          </div>
        </div>
      </main>`
  }

  function bindV4Events(posts = []) {
    document.getElementById('v4-follow-loc')?.addEventListener('click', async e => {
      const loc = e.currentTarget.dataset.loc
      const cur = await loadPrefs()
      const list = cur.followed_locations || []
      const next = list.includes(loc) ? list.filter(x => x !== loc) : [...list, loc]
      await savePrefs({ followed_locations: next })
      e.currentTarget.textContent = next.includes(loc) ? `✓ Following ${loc}` : `Follow ${loc}`
    })
    document.getElementById('lv4-play-all')?.addEventListener('click', () => {
      const code = document.getElementById('lv4-lang')?.value || 'en-IN'
      if (posts[0] && window.ECHO_VOICE) window.ECHO_VOICE.playArticle(posts[0], code, posts.slice(1, 8))
    })
    document.getElementById('lv4-stop')?.addEventListener('click', () => window.ECHO_VOICE?.stop())
    document.getElementById('lv4-lowdata')?.addEventListener('change', e => savePrefs({ low_data_audio: e.target.checked }))
    document.querySelectorAll('[data-lv4-play]').forEach(b => b.onclick = () => {
      const art = posts.find(p => p.id === b.dataset.lv4Play)
      const code = document.getElementById('lv4-lang')?.value || 'en-IN'
      if (art && window.ECHO_VOICE) window.ECHO_VOICE.playArticle(art, code, posts.filter(x => x.id !== art.id).slice(0, 6))
    })
    document.querySelectorAll('[data-lv4-bm]').forEach(b => b.onclick = async () => {
      const id = b.dataset.lv4Bm
      const pl = JSON.parse(localStorage.teAudioPlaylist || '[]')
      const next = pl.includes(id) ? pl.filter(x => x !== id) : [...pl, id]
      localStorage.teAudioPlaylist = JSON.stringify(next)
      await savePrefs({ audio_bookmarks: next })
      b.textContent = next.includes(id) ? '★ Saved' : '☆ Queue'
    })
    document.getElementById('v4-prefs-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const fd = new FormData(e.target)
      await savePrefs({ display_name: fd.get('display_name'), lang: fd.get('lang'), quiet_hours: fd.get('quiet_hours'), low_data_audio: !!fd.get('low_data_audio') })
      document.getElementById('v4-prefs-msg').textContent = 'Preferences saved to Telangana Echo!'
    })
  }

  window.TE_V4_PAGES = { loadLocations, loadPublicIssues, loadPrefs, renderHyperlocal, renderCitizenHub, renderListenPro, renderReaderAccount, bindV4Events }
})()
