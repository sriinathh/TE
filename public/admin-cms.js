// =====================================================================
// Telangana Echo — Admin Central Inbox & Website Management Suite
// Handles: /admin/inbox, /admin/pages, /admin/policies, /admin/careers,
// /admin/advertisements, /admin/contact, /admin/footer, etc.
// =====================================================================
(function () {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const ms = n => `<span class="ms" aria-hidden="true">${n}</span>`

  let cache = null
  async function loadInbox(force = false) {
    if (cache && !force) return cache
    const r = await fetch('/api/admin/inbox')
    if (r.ok) cache = await r.json()
    return cache
  }

  function renderInbox(tab = 'all', data) {
    if (!data) return '<div class="panel">Loading Central Inbox…</div>'
    const c = data.counts || {}
    const buckets = [
      ['contact', 'Contact', data.contact || []],
      ['ads', 'Ad Enquiries', data.ads || []],
      ['applications', 'Job Applications', data.applications || []],
      ['corrections', 'Corrections', data.corrections || []],
      ['grievances', 'Grievances', data.grievances || []],
      ['factChecks', 'Fact Check Claims', data.factChecks || []],
      ['privacy', 'Privacy Requests', data.privacy || []],
      ['citizens', 'Citizen Reports', data.citizens || []]
    ]
    const activeRows = tab === 'all'
      ? buckets.flatMap(([k, lbl, arr]) => arr.map(r => ({ ...r, _kind: k, _label: lbl }))).sort((a, b) => (b.created_at || 0) - (a.created_at || 0))
      : (buckets.find(b => b[0] === tab)?.[2] || []).map(r => ({ ...r, _kind: tab, _label: tab }))

    const statuses = ['Received', 'Under Review', 'In Progress', 'Accepted', 'Corrected', 'Shortlisted', 'Resolved', 'Closed', 'Rejected']
    return `
      <div class="panel" style="margin-bottom:14px">
        <div class="row wrap" style="gap:6px">
          <button type="button" class="btn btn-sm ${tab === 'all' ? 'btn-navy' : 'btn-outline'}" data-inb-tab="all">All</button>
          ${buckets.map(([k, lbl, arr]) => `<button type="button" class="btn btn-sm ${tab === k ? 'btn-navy' : 'btn-outline'}" data-inb-tab="${k}">${lbl} (${arr.length})</button>`).join('')}
        </div>
      </div>
      <div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th>Ref / Type</th><th>From / Subject</th><th>Details</th><th>Status &amp; Note</th><th></th></tr></thead>
        <tbody>
          ${activeRows.slice(0, 60).map(r => `
            <tr>
              <td><strong>${esc(r.ref_id || r.tracking_id || r.id)}</strong><div class="kicker">${esc(r._label)}</div></td>
              <td><strong>${esc(r.name || r.business_name || r.contact || 'Visitor')}</strong><div class="muted" style="font-size:12px">${esc(r.email || '')}</div></td>
              <td><strong>${esc(r.subject || r.title || r.job_title || r.claim || r.category || '')}</strong><div class="muted" style="font-size:12px">${esc((r.message || r.description || r.details || r.cover_letter || '').slice(0, 140))}</div></td>
              <td>
                <select id="is-${esc(r._kind)}-${esc(r.id)}" style="margin:0 0 6px;min-height:34px">${statuses.map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
                <input id="in-${esc(r._kind)}-${esc(r.id)}" value="${esc(r.admin_note || r.resolution_note || r.note || '')}" placeholder="Reply / note..." style="margin:0;min-height:34px">
              </td>
              <td><button type="button" class="btn btn-primary btn-sm" data-inb-save="${esc(r.id)}" data-inb-kind="${esc(r._kind)}">Save</button></td>
            </tr>`).join('') || '<tr><td colspan="5" class="muted">No messages in this queue.</td></tr>'}
        </tbody>
      </table></div>`
  }

  function renderPoliciesAdmin(data) {
    if (!data) return '<div class="panel">Loading Policies…</div>'
    return `
      <div style="display:grid;gap:14px">
        ${(data.policies || []).map(p => `
          <form class="panel" data-pol-form="${esc(p.slug)}">
            <div class="row spread wrap" style="margin-bottom:8px">
              <strong>${esc(p.title_en)} <span class="badge badge-navy">v${esc(p.version)}</span></strong>
              <a href="/page/${esc(p.slug)}" target="_blank" class="btn btn-outline btn-sm">Preview ↗</a>
            </div>
            <input name="title_en" value="${esc(p.title_en)}" style="margin-bottom:6px">
            <textarea name="body_en" rows="6">${esc(p.body_en)}</textarea>
            <button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px">${ms('save')} Save &amp; Create New Version</button>
          </form>`).join('')}
      </div>`
  }

  function renderPagesAdmin(data) {
    if (!data) return '<div class="panel">Loading Pages…</div>'
    const about = (data.pages || []).find(p => p.slug === 'about') || { slug: 'about', title_en: 'About Telangana Echo', subtitle_en: '', content_en: '' }
    return `
      <form class="panel" id="cms-about-form" style="margin-bottom:16px">
        <div class="row spread"><h3 style="margin-top:0;font-family:var(--font-serif)">About Us Page (${esc(about.version ? 'v' + about.version : 'v1')})</h3><a href="/page/about" target="_blank" class="btn btn-outline btn-sm">Preview /page/about ↗</a></div>
        <input name="slug" type="hidden" value="about">
        <label class="field-label">Page Title (EN)</label><input name="title_en" value="${esc(about.title_en)}">
        <label class="field-label">Subtitle</label><input name="subtitle_en" value="${esc(about.subtitle_en || '')}">
        <label class="field-label">Brand Story Content</label><textarea name="content_en" rows="5">${esc(about.content_en || '')}</textarea>
        <button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px">Save About Page</button>
      </form>
      <div class="panel">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Contact Departments</h3>
        <form id="cms-dept-form" class="adm-grid-3" style="margin-bottom:12px">
          <input name="name" placeholder="Department Name *" required>
          <input name="email" placeholder="Email">
          <input name="phone" placeholder="Phone (optional)">
          <input name="hours" placeholder="Office Hours">
          <input name="description" placeholder="Short description">
          <button type="submit" class="btn btn-navy btn-sm">+ Add / Update Dept</button>
        </form>
        ${(data.departments || []).map(d => `<div class="row spread" style="padding:7px 0;border-bottom:1px solid var(--border);font-size:13px"><span><strong>${esc(d.name)}</strong> — ${esc(d.email)} ${esc(d.phone)}</span><small class="muted">${esc(d.hours)}</small></div>`).join('')}
      </div>`
  }

  function renderCareersAdmin(data) {
    if (!data) return '<div class="panel">Loading Careers…</div>'
    return `
      <form class="panel" id="cms-job-form" style="margin-bottom:14px">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Post New Job Vacancy</h3>
        <div class="adm-grid-3">
          <input name="title" placeholder="Job Title *" required>
          <input name="department" placeholder="Department" value="Editorial">
          <input name="location" placeholder="Location" value="Hyderabad">
          <input name="employment_type" placeholder="Full-time / Intern" value="Full-time">
          <input name="experience" placeholder="Experience">
          <input name="salary_range" placeholder="Salary note">
        </div>
        <textarea name="responsibilities" rows="2" placeholder="Responsibilities..."></textarea>
        <button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px">+ Publish Vacancy</button>
      </form>
      <div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Title</th><th>Dept</th><th>Location</th><th>Status</th><th></th></tr></thead><tbody>
        ${(data.jobs || []).map(j => `<tr><td><strong>${esc(j.title)}</strong></td><td>${esc(j.department)}</td><td>${esc(j.location)}</td><td><span class="status-pill status-published">${esc(j.status)}</span></td><td><button type="button" class="btn btn-ghost btn-sm" style="color:var(--md-red)" data-job-del="${esc(j.id)}">Delete</button></td></tr>`).join('')}
      </tbody></table></div>`
  }

  function renderFooterAdmin(data) {
    if (!data) return '<div class="panel">Loading Footer &amp; Packages…</div>'
    const sections = data.footerSections || []
    return `
      <div class="panel" style="margin-bottom:16px">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Footer Navigation Builder</h3>
        <p class="muted" style="font-size:12.5px;margin-top:0">Edit footer sections stored in SQLite (changes appear immediately on the public mega footer).</p>
        <form id="cms-footer-form" style="display:grid;gap:10px">
          ${sections.map((s, idx) => `
            <div style="border:1px solid var(--border);border-radius:8px;padding:10px">
              <div class="row spread" style="margin-bottom:6px">
                <strong>Section ${idx + 1}</strong>
                <label class="row" style="font-size:12px"><input type="checkbox" name="sec_vis_${idx}" ${s.active !== 0 && s.visible !== false ? 'checked' : ''} style="width:auto"> Visible</label>
              </div>
              <input type="hidden" name="sec_id_${idx}" value="${esc(s.id || 'sec-' + idx)}">
              <input name="sec_title_${idx}" value="${esc(s.title || s.title_en || '')}" placeholder="Section Heading (EN)" style="margin-bottom:6px">
              <textarea name="sec_links_${idx}" rows="3" placeholder="One link per line: Label | /path">${esc((s.links || []).map(l => `${l.label} | ${l.url}`).join('\n'))}</textarea>
            </div>`).join('') || '<p class="muted">No editable footer sections seeded yet.</p>'}
          <input type="hidden" name="sec_count" value="${sections.length}">
          <button type="submit" class="btn btn-primary btn-sm" style="justify-self:start">${ms('save')} Save Footer Sections</button>
        </form>
      </div>
      <div class="panel">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Ad Packages Manager</h3>
        <form id="cms-pkg-form" class="adm-grid-3" style="margin-bottom:12px">
          <input name="name" placeholder="Package Name *" required>
          <input name="category" placeholder="Category (Digital/Print)" value="Digital">
          <input name="placement" placeholder="Placement">
          <input name="duration" placeholder="Duration" value="30 Days">
          <input name="price_note" placeholder="Price / Quote Note" value="Request quote">
          <button type="submit" class="btn btn-navy btn-sm">+ Add Package</button>
        </form>
        ${(data.adPackages || []).map(p => `<div class="row spread" style="padding:7px 0;border-bottom:1px solid var(--border);font-size:13px"><span><strong>${esc(p.name)}</strong> (${esc(p.category)})</span><span class="muted">${esc(p.price_note)}</span></div>`).join('')}
      </div>`
  }

  function renderAudioStudio(stats) {
    const byLang = stats?.byLang || []
    const total = stats?.total || 0
    const provider = stats?.ttsProvider || 'browser-speech-synthesis'
    const hasCloud = provider !== 'browser-speech-synthesis'
    const voices = (window.speechSynthesis && window.speechSynthesis.getVoices()) || []
    return `
      <div class="kpi-grid">
        <div class="kpi-card"><small>Total Audio Plays</small><strong>${total}</strong><span>Real DB count</span></div>
        <div class="kpi-card"><small>TTS Provider</small><strong style="font-size:17px">${esc(provider)}</strong><span>${hasCloud ? 'Cloud TTS Ready' : 'Browser Fallback'}</span></div>
        <div class="kpi-card"><small>Detected Voices</small><strong>${voices.length}</strong><span>This browser</span></div>
        <div class="kpi-card"><small>Languages</small><strong>TE • EN • HI</strong><span>Multilingual</span></div>
      </div>
      <div class="adm-grid-2">
        <div class="panel">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Plays by Language</h3>
          ${byLang.length ? byLang.map(r => `<div class="row spread" style="padding:8px 0;border-bottom:1px solid var(--border)"><strong>${esc(String(r.lang || '').toUpperCase())}</strong><span>${r.count} plays</span></div>`).join('') : '<p class="muted">No Echo Voice plays recorded yet. Open any article and click Listen to News.</p>'}
        </div>
        <div class="panel">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Cloud TTS Caching Architecture</h3>
          <p class="muted" style="font-size:13px;line-height:1.55">
            Echo Voice currently uses the zero-cost <strong>Browser SpeechSynthesis</strong> fallback so Telugu, English, and Hindi reading works immediately without API keys.
            To enable server-cached MP3 audio across all devices (keyed by <code>articleId + revision + lang + voice</code>), add <code>TTS_PROVIDER</code> and <code>TTS_API_KEY</code> to <code>.env</code>. See <code>AUDIO_SETUP.md</code> for setup details.
          </p>
          <a href="/radio" target="_blank" class="btn btn-navy btn-sm">${ms('headphones')} Open Public TE Radio ↗</a>
        </div>
      </div>
      <div class="panel" style="margin-top:14px">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Available Browser Voices (${voices.length})</h3>
        <div style="max-height:220px;overflow-y:auto;font-size:12.5px">
          ${voices.slice(0, 60).map(v => `<div class="row spread" style="padding:5px 0;border-bottom:1px solid var(--border)"><span>${esc(v.name)}</span><span class="muted">${esc(v.lang)}</span></div>`).join('') || '<p class="muted">Browser has not exposed voices yet — try playing an article once to trigger voice loading.</p>'}
        </div>
      </div>`
  }

  function bindCmsEvents(api, reloadFn, flashFn) {
    document.querySelectorAll('[data-inb-save]').forEach(b => b.onclick = async () => {
      const id = b.dataset.inbSave, kind = b.dataset.inbKind
      const status = document.getElementById(`is-${kind}-${id}`)?.value
      const note = document.getElementById(`in-${kind}-${id}`)?.value
      await api('/api/admin/inbox/update', { id, kind, status, note })
      cache = null; flashFn('Ticket updated.'); reloadFn()
    })
    document.querySelectorAll('[data-pol-form]').forEach(f => f.onsubmit = async e => {
      e.preventDefault()
      const fd = new FormData(f)
      const r = await api('/api/admin/policies/save', { slug: f.dataset.polForm, title_en: fd.get('title_en'), body_en: fd.get('body_en') })
      cache = null; flashFn(`Policy updated to v${r.version}!`); reloadFn()
    })
    document.getElementById('cms-about-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      await api('/api/admin/pages/save', Object.fromEntries(new FormData(e.target).entries()))
      cache = null; flashFn('About Us page saved!'); reloadFn()
    })
    document.getElementById('cms-dept-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      await api('/api/admin/departments/save', Object.fromEntries(new FormData(e.target).entries()))
      cache = null; flashFn('Department saved.'); reloadFn()
    })
    document.getElementById('cms-job-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      await api('/api/admin/jobs/save', Object.fromEntries(new FormData(e.target).entries()))
      cache = null; flashFn('Job vacancy published.'); reloadFn()
    })
    document.querySelectorAll('[data-job-del]').forEach(b => b.onclick = async () => {
      await api('/api/admin/jobs/delete', { id: b.dataset.jobDel })
      cache = null; reloadFn()
    })
    document.getElementById('cms-pkg-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      await api('/api/admin/ad-packages/save', Object.fromEntries(new FormData(e.target).entries()))
      cache = null; flashFn('Ad package saved.'); reloadFn()
    })
    document.getElementById('cms-footer-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const fd = new FormData(e.target)
      const count = Number(fd.get('sec_count') || 0)
      const sections = []
      for (let i = 0; i < count; i++) {
        const links = String(fd.get(`sec_links_${i}`) || '').split('\n').map(line => {
          const [label, url] = line.split('|').map(s => (s || '').trim())
          return label && url ? { label, url } : null
        }).filter(Boolean)
        sections.push({
          id: fd.get(`sec_id_${i}`),
          title: fd.get(`sec_title_${i}`),
          active: fd.get(`sec_vis_${i}`) === 'on',
          links
        })
      }
      await api('/api/admin/footer/save', { sections })
      cache = null; flashFn('Footer sections saved!'); reloadFn()
    })
  }

  function renderIdCardsManager(data) {
    if (!data) return '<div class="panel">Loading Staff ID Registry…</div>'
    const cards = data.cards || []
    const statuses = data.statuses || ['draft', 'issued', 'active', 'expired', 'suspended', 'revoked', 'lost', 'reissued']
    const first = cards[0] || { full_name: 'SRINATH POTHARAJU', employee_id: 'TE-ADMIN-0001', designation: 'Chief Administrator', department: 'Executive & Newsroom', district: 'Hyderabad', issue_date: new Date().toISOString().slice(0, 10), expiry_date: '2028-12-31', status: 'active', verify_token: 'TE-ADMIN-0001' }
    return `
      <div class="adm-grid-2" style="margin-bottom:16px">
        <form id="v3-id-form" class="panel">
          <div class="row spread wrap" style="margin-bottom:8px">
            <h3 style="margin:0;font-family:var(--font-serif)">CR80 ID Card Designer</h3>
            <a href="/verify/${esc(first.verify_token || first.employee_id)}" target="_blank" class="btn btn-outline btn-sm">Verify Live ↗</a>
          </div>
          <div class="adm-grid-2">
            <input name="full_name" id="idc-name" placeholder="Full Name *" value="${esc(first.full_name)}" required>
            <input name="employee_id" id="idc-emp" placeholder="Employee ID *" value="${esc(first.employee_id)}" required>
            <input name="designation" id="idc-desig" placeholder="Designation *" value="${esc(first.designation)}" required>
            <input name="department" id="idc-dept" placeholder="Department" value="${esc(first.department)}">
            <input name="district" id="idc-dist" placeholder="District" value="${esc(first.district)}">
            <select name="card_layout" id="idc-layout">
              <option value="vertical">Vertical CR80 (53.98 × 85.60 mm)</option>
              <option value="horizontal">Horizontal CR80 (85.60 × 53.98 mm)</option>
            </select>
            <input name="issue_date" id="idc-issue" type="date" value="${esc(first.issue_date)}">
            <input name="expiry_date" id="idc-exp" type="date" value="${esc(first.expiry_date)}">
            <input name="blood_group" id="idc-blood" placeholder="Blood Group (optional)" value="${esc(first.blood_group || '')}">
            <select name="status" id="idc-status">${statuses.map(s => `<option ${s === first.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
          </div>
          <input name="photo_url" id="idc-photo" placeholder="Photo URL (or upload below)" value="${esc(first.photo_url || '')}" style="margin-top:8px">
          <div class="row wrap" style="margin-top:8px;gap:8px;font-size:12px">
            <label class="btn btn-outline btn-sm" style="cursor:pointer">${ms('upload')} Photo<input type="file" id="idc-photo-file" accept="image/*" hidden></label>
            <label class="btn btn-outline btn-sm" style="cursor:pointer">${ms('draw')} Signature<input type="file" id="idc-sig-file" accept="image/*" hidden></label>
            <label class="btn btn-outline btn-sm" style="cursor:pointer">${ms('image')} Logo<input type="file" id="idc-logo-file" accept="image/*" hidden></label>
          </div>
          <input type="hidden" id="idc-token" value="${esc(first.verify_token || first.employee_id)}">
          <div class="row wrap" style="margin-top:12px;gap:8px">
            <button type="submit" class="btn btn-primary btn-sm">${ms('badge')} Save / Issue Staff ID</button>
            <button type="button" class="btn btn-navy btn-sm" id="idc-print-pair">${ms('print')} Print CR80 Front+Back</button>
            <button type="button" class="btn btn-outline btn-sm" id="idc-dl-front">Front PNG</button>
            <button type="button" class="btn btn-outline btn-sm" id="idc-dl-back">Back PNG</button>
            <button type="button" class="btn btn-outline btn-sm" id="idc-batch-print">${ms('layers')} Batch Print Active</button>
          </div>
        </form>
        <div class="panel">
          <div class="row spread" style="margin-bottom:8px">
            <strong>Live Preview (ISO Scannable QR)</strong>
            <span class="kicker">85.60 × 53.98 mm CR80</span>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;align-items:start">
            <div><small class="muted">FRONT</small><canvas id="idc-cv-front" style="width:100%;border:1px solid var(--border);border-radius:8px;background:#fff"></canvas></div>
            <div><small class="muted">BACK</small><canvas id="idc-cv-back" style="width:100%;border:1px solid var(--border);border-radius:8px;background:#fff"></canvas></div>
          </div>
        </div>
      </div>
      <div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th>Employee</th><th>Role / District</th><th>Status</th><th>Verification Link</th><th>Actions</th></tr></thead>
        <tbody>
          ${cards.map(c => `<tr>
            <td><strong>${esc(c.full_name)}</strong><div class="muted" style="font-size:11.5px">${esc(c.employee_id)}</div></td>
            <td>${esc(c.designation)}<div class="muted" style="font-size:11.5px">${esc(c.department)} • ${esc(c.district)}</div></td>
            <td><span class="status-pill status-${esc(c.status === 'active' ? 'published' : c.status === 'revoked' ? 'rejected' : 'pending')}">${esc(c.status)}</span></td>
            <td>
              <a href="/verify/${esc(c.verify_token)}" target="_blank" class="kicker">/verify/${esc(c.verify_token.slice(0, 10))}… ↗</a>
              <button type="button" class="btn btn-ghost btn-sm" data-idc-copy="${esc(location.origin + '/verify/' + c.verify_token)}">Copy</button>
            </td>
            <td><div class="row-tight">
              <button type="button" class="btn btn-navy btn-sm" data-idc-load="${esc(c.id)}">Design</button>
              <button type="button" class="btn btn-outline btn-sm" data-idc-st="${esc(c.id)}" data-val="active">Activate</button>
              <button type="button" class="btn btn-outline btn-sm" data-idc-st="${esc(c.id)}" data-val="suspended">Suspend</button>
              <button type="button" class="btn btn-ghost btn-sm" style="color:var(--md-red)" data-idc-st="${esc(c.id)}" data-val="revoked">Revoke</button>
            </div></td>
          </tr>`).join('') || '<tr><td colspan="5" class="muted">No staff IDs issued yet.</td></tr>'}
        </tbody>
      </table></div>`
  }

  function renderSystemHealth(h) {
    if (!h) return '<div class="panel">Checking system health…</div>'
    return `
      <div class="kpi-grid">
        <div class="kpi-card"><small>Node Runtime</small><strong style="font-size:20px">${esc(h.nodeVersion)}</strong><span>${esc(h.platform)}</span></div>
        <div class="kpi-card"><small>Uptime</small><strong>${h.uptimeSec}s</strong><span>Live process</span></div>
        <div class="kpi-card"><small>Memory (RSS)</small><strong>${h.memoryRssMb} MB</strong><span>Heap: ${h.memoryHeapMb} MB</span></div>
        <div class="kpi-card"><small>SQLite Size</small><strong>${h.dbSizeKb} KB</strong><span>WAL persistent</span></div>
        <div class="kpi-card"><small>Active Readers</small><strong>${h.liveReaders}</strong><span>SSE clients: ${h.sseClients}</span></div>
        <div class="kpi-card"><small>Echo Voice Plays</small><strong>${h.counts.audioPlays}</strong><span>Real DB count</span></div>
        <div class="kpi-card"><small>Active Staff IDs</small><strong>${h.counts.activeCards}</strong><span>Total: ${h.counts.idCards}</span></div>
        <div class="kpi-card"><small>Echo AI Calls</small><strong>${h.counts.aiCalls}</strong><span>Logged usage</span></div>
      </div>
      <div class="panel">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Integration Configuration Status</h3>
        <div class="adm-grid-3" style="font-size:13.5px">
          <div>Mistral AI: <strong>${h.integrations.mistralAi ? 'Configured' : 'Needs Key (.env)'}</strong></div>
          <div>Gemini AI: <strong>${h.integrations.geminiAi ? 'Configured' : 'Optional'}</strong></div>
          <div>Google Translate: <strong>${h.integrations.googleTranslate ? 'Configured' : 'Optional'}</strong></div>
          <div>Cloud TTS: <strong>${h.integrations.cloudTts ? 'Configured' : h.integrations.ttsProvider}</strong></div>
        </div>
      </div>`
  }

  function bindV3Events(api, reloadFn, flashFn, cards = []) {
    let sigDataUrl = '', logoDataUrl = ''
    const cf = document.getElementById('idc-cv-front')
    const cb = document.getElementById('idc-cv-back')
    const readOpts = () => ({
      name: document.getElementById('idc-name')?.value || 'Staff Member',
      idNo: document.getElementById('idc-emp')?.value || 'TE-ADMIN-0001',
      role: document.getElementById('idc-desig')?.value || 'Reporter',
      department: document.getElementById('idc-dept')?.value || 'Editorial',
      district: document.getElementById('idc-dist')?.value || 'Hyderabad',
      layout: document.getElementById('idc-layout')?.value || 'vertical',
      issueDate: document.getElementById('idc-issue')?.value || '',
      valid: document.getElementById('idc-exp')?.value || '2028-12-31',
      blood: document.getElementById('idc-blood')?.value || '',
      status: document.getElementById('idc-status')?.value || 'active',
      photoUrl: document.getElementById('idc-photo')?.value || '',
      signatureUrl: sigDataUrl,
      logoUrl: logoDataUrl,
      verifyToken: document.getElementById('idc-token')?.value || document.getElementById('idc-emp')?.value || 'TE-ADMIN-0001'
    })
    const drawCards = async () => {
      if (!cf || !cb || !window.TE_POSTER) return
      const opts = readOpts()
      opts.verifyUrl = `${location.origin}/verify/${encodeURIComponent(opts.verifyToken)}`
      await window.TE_POSTER.renderPressIdCard(cf, opts)
      await window.TE_POSTER.renderPressIdCardBack(cb, opts)
    }
    if (cf && cb) {
      ['idc-name', 'idc-emp', 'idc-desig', 'idc-dept', 'idc-dist', 'idc-layout', 'idc-issue', 'idc-exp', 'idc-blood', 'idc-status', 'idc-photo']
        .forEach(id => document.getElementById(id)?.addEventListener('input', drawCards))
      const bindFile = (id, cbSet) => {
        document.getElementById(id)?.addEventListener('change', e => {
          const f = e.target.files?.[0]; if (!f) return
          const r = new FileReader()
          r.onload = () => { cbSet(r.result); drawCards() }
          r.readAsDataURL(f)
        })
      }
      bindFile('idc-photo-file', url => { document.getElementById('idc-photo').value = url })
      bindFile('idc-sig-file', url => { sigDataUrl = url })
      bindFile('idc-logo-file', url => { logoDataUrl = url })
      document.getElementById('idc-dl-front')?.addEventListener('click', () => window.TE_POSTER.downloadCanvas(cf, `${document.getElementById('idc-emp').value || 'te'}-front.png`))
      document.getElementById('idc-dl-back')?.addEventListener('click', () => window.TE_POSTER.downloadCanvas(cb, `${document.getElementById('idc-emp').value || 'te'}-back.png`))
      document.getElementById('idc-print-pair')?.addEventListener('click', () => window.TE_POSTER.printCr80Cards([{ front: cf.toDataURL('image/png'), back: cb.toDataURL('image/png') }], readOpts().layout))
      document.getElementById('idc-batch-print')?.addEventListener('click', async () => {
        const active = cards.filter(c => c.status === 'active')
        if (!active.length) return flashFn('No active ID cards to print.')
        const layout = readOpts().layout
        const pairs = []
        const tmpF = document.createElement('canvas'), tmpB = document.createElement('canvas')
        for (const c of active) {
          const opts = { name: c.full_name, idNo: c.employee_id, role: c.designation, department: c.department, district: c.district, issueDate: c.issue_date, valid: c.expiry_date, blood: c.blood_group, status: c.status, photoUrl: c.photo_url, signatureUrl: sigDataUrl, logoUrl: logoDataUrl, layout, verifyUrl: `${location.origin}/verify/${encodeURIComponent(c.verify_token)}` }
          await window.TE_POSTER.renderPressIdCard(tmpF, opts)
          await window.TE_POSTER.renderPressIdCardBack(tmpB, opts)
          pairs.push({ front: tmpF.toDataURL('image/png'), back: tmpB.toDataURL('image/png') })
        }
        window.TE_POSTER.printCr80Cards(pairs, layout, 'Telangana Echo Batch CR80 IDs')
      })
      drawCards()
    }
    document.querySelectorAll('[data-idc-copy]').forEach(b => b.onclick = () => { navigator.clipboard?.writeText(b.dataset.idcCopy); flashFn('Verification URL copied.') })
    document.querySelectorAll('[data-idc-load]').forEach(b => b.onclick = () => {
      const c = cards.find(x => x.id === b.dataset.idcLoad)
      if (!c) return
      document.getElementById('idc-name').value = c.full_name || ''
      document.getElementById('idc-emp').value = c.employee_id || ''
      document.getElementById('idc-desig').value = c.designation || ''
      document.getElementById('idc-dept').value = c.department || ''
      document.getElementById('idc-dist').value = c.district || ''
      document.getElementById('idc-issue').value = c.issue_date || ''
      document.getElementById('idc-exp').value = c.expiry_date || ''
      document.getElementById('idc-blood').value = c.blood_group || ''
      document.getElementById('idc-status').value = c.status || 'active'
      document.getElementById('idc-photo').value = c.photo_url || ''
      document.getElementById('idc-token').value = c.verify_token || c.employee_id
      drawCards(); flashFn(`Loaded ${c.employee_id} into CR80 Designer.`)
    })
    document.getElementById('v3-id-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      await api('/api/admin/id-cards/save', Object.fromEntries(new FormData(e.target).entries()))
      flashFn('Staff ID card saved & QR verification link active.'); reloadFn()
    })
    document.querySelectorAll('[data-idc-st]').forEach(b => b.onclick = async () => {
      await api('/api/admin/id-cards/status', { id: b.dataset.idcSt, status: b.dataset.val })
      flashFn(`Card status immediately updated to "${b.dataset.val}".`); reloadFn()
    })
  }

  window.TE_ADMIN_CMS = {
    loadInbox, renderInbox, renderPoliciesAdmin, renderPagesAdmin, renderCareersAdmin, renderFooterAdmin, bindCmsEvents,
    renderIdCardsManager, renderSystemHealth, renderAudioStudio, bindV3Events
  }
})()
