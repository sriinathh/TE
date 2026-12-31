// =====================================================================
// Telangana Echo 4.0 — Admin Enterprise Modules
// - Broadcast Teleprompter & Studio (/admin/studio, /admin/teleprompter)
// - Reporter HR Management (/admin/hr, /admin/employees, /admin/attendance,
//   /admin/leave, /admin/expenses, /admin/equipment, /admin/certificates)
// - Business CRM & Revenue Ledger (/admin/crm, /admin/clients, /admin/invoices)
// - Automation & Scheduling Centre (/admin/automations)
// - Performance Centre (/admin/performance)
// =====================================================================
(function () {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const ms = n => `<span class="ms" aria-hidden="true">${n}</span>`
  let tpTimer = null

  function renderTeleprompter(data) {
    const scripts = data?.scripts || []
    const first = scripts[0] || { title: 'Opening Intro', body: 'Good evening, welcome to TE LIVE...', anchor: 'Anchor', duration_sec: 45 }
    return `
      <div class="adm-grid-2">
        <div class="panel">
          <div class="row spread" style="margin-bottom:8px">
            <h3 style="margin:0;font-family:var(--font-serif)">Broadcast Teleprompter</h3>
            <span class="badge badge-navy" id="tp-clock">--:--:-- IST</span>
          </div>
          <div class="row wrap" style="gap:8px;margin-bottom:10px">
            <button type="button" class="btn btn-primary btn-sm" id="tp-start">${ms('play_arrow')} Scroll</button>
            <button type="button" class="btn btn-outline btn-sm" id="tp-pause">${ms('pause')} Pause</button>
            <button type="button" class="btn btn-outline btn-sm" id="tp-reset">Reset</button>
            <label class="row" style="font-size:12px">Speed <input id="tp-speed" type="range" min="1" max="8" value="2" style="width:80px"></label>
            <label class="row" style="font-size:12px">Size <input id="tp-size" type="range" min="20" max="54" value="32" style="width:80px"></label>
            <label class="row" style="font-size:12px"><input id="tp-mirror" type="checkbox" style="width:auto"> Mirror</label>
          </div>
          <div id="tp-screen" style="background:#050B16;color:#FFFFFF;height:360px;overflow-y:auto;padding:28px;border-radius:12px;font-size:32px;line-height:1.5;font-weight:700;text-align:center;border:3px solid #D90016">
            <div id="tp-text">${esc(first.body).replace(/\n/g, '<br>')}</div>
          </div>
        </div>
        <div class="panel">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Script Queue</h3>
          <form id="tp-form" style="display:grid;gap:8px;margin-bottom:12px">
            <input name="title" placeholder="Script Title *" required value="${esc(first.title)}">
            <div class="adm-grid-2">
              <input name="anchor" placeholder="Anchor" value="${esc(first.anchor)}">
              <input name="duration_sec" type="number" min="10" value="${esc(first.duration_sec || 60)}" placeholder="Sec">
            </div>
            <textarea name="body" rows="5" placeholder="Teleprompter script text..." required>${esc(first.body)}</textarea>
            <button type="submit" class="btn btn-navy btn-sm">${ms('save')} Save Script</button>
          </form>
          ${scripts.map(s => `<div class="row spread" style="padding:7px 0;border-bottom:1px solid var(--border);font-size:13px"><span><strong>${esc(s.title)}</strong> (${s.duration_sec}s)</span><button type="button" class="btn btn-outline btn-sm" data-tp-load="${esc(s.id)}">Load</button></div>`).join('')}
        </div>
      </div>`
  }

  function renderHr(data) {
    if (!data) return '<div class="panel">Loading HR Management…</div>'
    return `
      <div class="kpi-grid">
        <div class="kpi-card"><small>Employees</small><strong>${data.employees.length}</strong></div>
        <div class="kpi-card"><small>Attendance Logs</small><strong>${data.attendance.length}</strong></div>
        <div class="kpi-card"><small>Pending Leaves</small><strong>${data.leaves.filter(l => l.status === 'pending').length}</strong></div>
        <div class="kpi-card"><small>Equipment Items</small><strong>${data.equipment.length}</strong></div>
      </div>
      <div class="adm-grid-2" style="margin-bottom:14px">
        <form id="hr-emp-form" class="panel" style="display:grid;gap:8px">
          <h3 style="margin:0;font-family:var(--font-serif)">Onboard / Update Employee</h3>
          <div class="adm-grid-2">
            <input name="employee_id" placeholder="TE-REP-0002 *" required>
            <input name="full_name" placeholder="Full Name *" required>
            <input name="designation" placeholder="Designation *" value="Field Reporter" required>
            <input name="department" placeholder="Department" value="Editorial">
            <input name="district" placeholder="District" value="Hyderabad">
            <input name="joining_date" type="date" value="${new Date().toISOString().slice(0, 10)}">
          </div>
          <input name="emergency_contact" placeholder="Emergency contact (private HR only)">
          <button type="submit" class="btn btn-primary btn-sm">${ms('how_to_reg')} Save Employee</button>
        </form>
        <form id="hr-eq-form" class="panel" style="display:grid;gap:8px">
          <h3 style="margin:0;font-family:var(--font-serif)">Camera &amp; Mic Inventory</h3>
          <div class="adm-grid-2">
            <input name="asset_tag" placeholder="Asset Tag (e.g. TE-MIC-01) *" required>
            <input name="name" placeholder="Equipment Name *" required>
            <select name="category"><option>camera</option><option>microphone</option><option>tripod</option><option>laptop</option><option>lighting</option></select>
            <input name="assigned_to" placeholder="Assigned Staff ID">
          </div>
          <button type="submit" class="btn btn-navy btn-sm">${ms('inventory_2')} Save Equipment</button>
          <div style="font-size:12px">${data.equipment.map(e => `<div class="row spread" style="padding:4px 0;border-bottom:1px solid var(--border)"><strong>${esc(e.asset_tag)}</strong><span>${esc(e.name)} → ${esc(e.assigned_to || 'Pool')}</span></div>`).join('')}</div>
        </form>
      </div>
      <div class="adm-grid-2">
        <div class="panel">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Staff Directory (Private HR)</h3>
          ${data.employees.map(e => `<div class="row spread" style="padding:7px 0;border-bottom:1px solid var(--border);font-size:13px"><div><strong>${esc(e.full_name)}</strong> (${esc(e.employee_id)})<div class="muted" style="font-size:11.5px">${esc(e.designation)} • ${esc(e.district)}</div></div><button type="button" class="btn btn-outline btn-sm" data-hr-letter="${esc(e.id)}">Print Letter</button></div>`).join('')}
        </div>
        <div class="panel">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Quick Attendance &amp; Expense Claim</h3>
          <form id="hr-att-form" class="row wrap" style="gap:6px;margin-bottom:10px">
            <input name="employee_id" placeholder="Emp ID" required style="width:120px">
            <select name="status" style="width:auto"><option>present</option><option>field</option><option>remote</option><option>leave</option></select>
            <button type="submit" class="btn btn-navy btn-sm">Log Attendance</button>
          </form>
          <form id="hr-exp-form" class="row wrap" style="gap:6px">
            <input name="employee_id" placeholder="Emp ID" required style="width:110px">
            <input name="amount_inr" type="number" min="0" placeholder="INR" required style="width:90px">
            <input name="description" placeholder="Travel/field expense" style="flex:1">
            <button type="submit" class="btn btn-outline btn-sm">Claim</button>
          </form>
        </div>
      </div>`
  }

  function renderCrm(data) {
    if (!data) return '<div class="panel">Loading Business CRM…</div>'
    const s = data.summary || { paidTotal: 0, pendingTotal: 0, expenseTotal: 0, netRecorded: 0 }
    return `
      <div class="kpi-grid">
        <div class="kpi-card"><small>Paid Invoices</small><strong>₹${s.paidTotal.toLocaleString('en-IN')}</strong><span>Recorded only</span></div>
        <div class="kpi-card"><small>Pending / Overdue</small><strong>₹${s.pendingTotal.toLocaleString('en-IN')}</strong></div>
        <div class="kpi-card"><small>Recorded Expenses</small><strong>₹${s.expenseTotal.toLocaleString('en-IN')}</strong></div>
        <div class="kpi-card"><small>Net Ledger</small><strong>₹${s.netRecorded.toLocaleString('en-IN')}</strong></div>
      </div>
      <div class="adm-grid-2" style="margin-bottom:14px">
        <form id="crm-client-form" class="panel" style="display:grid;gap:8px">
          <h3 style="margin:0;font-family:var(--font-serif)">Add Advertising Client</h3>
          <input name="business_name" placeholder="Business / Brand Name *" required>
          <div class="adm-grid-2"><input name="contact_person" placeholder="Contact Person"><input name="email" placeholder="Email"></div>
          <button type="submit" class="btn btn-navy btn-sm">+ Add Client</button>
        </form>
        <form id="crm-inv-form" class="panel" style="display:grid;gap:8px">
          <h3 style="margin:0;font-family:var(--font-serif)">Create Invoice (Draft)</h3>
          <input name="client_name" placeholder="Client Name *" required>
          <input name="item_summary" placeholder="Campaign / Placement" value="Digital Banner Campaign">
          <div class="adm-grid-3"><input name="amount_inr" type="number" min="0" placeholder="Amount ₹" required><input name="tax_inr" type="number" min="0" value="0" placeholder="GST ₹"><input name="due_date" type="date"></div>
          <button type="submit" class="btn btn-primary btn-sm">${ms('receipt_long')} Generate Invoice</button>
        </form>
      </div>
      <div class="adm-table-wrap"><table class="adm-table"><thead><tr><th>Invoice</th><th>Client</th><th>Item</th><th>Total</th><th>Status</th><th></th></tr></thead><tbody>
        ${data.invoices.map(i => `<tr><td><strong>${esc(i.invoice_no)}</strong></td><td>${esc(i.client_name)}</td><td>${esc(i.item_summary)}</td><td>₹${Number(i.total_inr).toLocaleString('en-IN')}</td><td><span class="status-pill status-${i.status === 'paid' ? 'published' : 'pending'}">${esc(i.status)}</span></td><td><button type="button" class="btn btn-outline btn-sm" data-inv-print="${esc(i.id)}">Print</button></td></tr>`).join('') || '<tr><td colspan="6" class="muted">No invoices recorded yet.</td></tr>'}
      </tbody></table></div>`
  }

  function renderAutomations(data) {
    if (!data) return '<div class="panel">Loading Automations…</div>'
    return `
      <form id="auto-form" class="panel" style="margin-bottom:14px">
        <h3 style="margin-top:0;font-family:var(--font-serif)">Create Automation Rule</h3>
        <div class="adm-grid-3">
          <input name="name" placeholder="Rule Name *" required>
          <select name="trigger_event"><option>article.approved</option><option>epaper.published</option><option>story.urgent</option><option>idcard.expiring</option><option>citizen.submitted</option></select>
          <select name="action_type"><option>prepare_social_draft</option><option>queue_digest</option><option>notify_editor</option><option>notify_hr</option><option>log_event</option></select>
        </div>
        <button type="submit" class="btn btn-primary btn-sm" style="margin-top:8px">${ms('automation')} Add Rule</button>
      </form>
      <div class="adm-table-wrap" style="margin-bottom:14px"><table class="adm-table"><thead><tr><th>Rule</th><th>Trigger</th><th>Action</th><th>Runs</th><th>Controls</th></tr></thead><tbody>
        ${data.rules.map(r => `<tr><td><strong>${esc(r.name)}</strong></td><td>${esc(r.trigger_event)}</td><td>${esc(r.action_type)}</td><td>${r.run_count}</td><td><div class="row-tight"><button type="button" class="btn btn-outline btn-sm" data-auto-tog="${esc(r.id)}" data-val="${r.enabled ? 0 : 1}">${r.enabled ? 'Pause' : 'Enable'}</button><button type="button" class="btn btn-navy btn-sm" data-auto-run="${esc(r.id)}">Test Run</button></div></td></tr>`).join('')}
      </tbody></table></div>
      <div class="panel"><h4 style="margin-top:0">Execution Logs</h4>${data.logs.slice(0, 15).map(l => `<div style="padding:5px 0;border-bottom:1px solid var(--border);font-size:12px"><strong>${esc(l.automation_name)}</strong> — ${esc(l.detail)}</div>`).join('') || '<p class="muted">No executions logged yet.</p>'}</div>`
  }

  function fmtBytes(b) {
    const n = Number(b || 0)
    if (n < 1024) return `${n} B`
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
    if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`
    return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`
  }

  function intBadge(st) {
    if (st === 'connected' || st === 'live' || st === 'ready') return ['published', 'Connected']
    if (st === 'configured' || st === 'fallback_active' || st === 'disconnected') return ['pending', st === 'disconnected' ? 'Disconnected' : 'Configured']
    if (st === 'failed' || st === 'error') return ['trashed', 'Failed']
    if (st === 'offline') return ['draft', 'Offline']
    return ['draft', 'Not Configured']
  }

  function renderIntegrations(data) {
    if (!data) return '<div class="panel">Checking live integration status…</div>'
    // Backwards-compatible fallback if old array shape is passed
    if (Array.isArray(data.integrations)) {
      return `<div class="adm-grid-3">${data.integrations.map(it => `<div class="panel"><strong>${esc(it.name)}</strong><div class="muted">${esc(it.detail)}</div></div>`).join('')}</div>`
    }
    const ai = Array.isArray(data.ai) ? data.ai.filter(p => ['groq', 'mistral', 'openrouter'].includes(p.id)) : []
    const routing = data.routing || {}
    const cl = data.cloudinary || {}
    const dr = data.drive || {}
    const vc = data.voice || {}
    const dbInfo = data.database || {}
    const br = data.broadcast || {}

    const aiCards = ai.map(p => {
      const [cls, lbl] = intBadge(p.status)
      const isPrimary = routing.primary === p.id
      return `
        <div class="panel" style="display:grid;gap:8px">
          <div class="row spread" style="gap:8px">
            <strong style="font-size:15px">${ms('psychology')} ${esc(p.label)} ${isPrimary ? '<span class="badge badge-navy" style="font-size:10px">Primary</span>' : ''}</strong>
            <span class="status-pill status-${cls}" id="int-st-${esc(p.id)}">${lbl}</span>
          </div>
          <div class="muted" style="font-size:12.5px">${esc(p.role)}</div>
          <div style="font-size:12px;color:#334155;display:grid;gap:3px">
            <div><strong>Model:</strong> <code>${esc(p.model)}</code></div>
            <div><strong>Requests:</strong> ${p.totalRequests} • <strong>Errors:</strong> ${p.totalErrors} • <strong>Latency:</strong> ${p.lastLatencyMs ? `${p.lastLatencyMs} ms` : '—'}</div>
            ${p.lastOkAt ? `<div><strong>Last OK:</strong> ${new Date(p.lastOkAt).toLocaleString('en-IN')}</div>` : ''}
            ${p.lastError ? `<div style="color:#DC2626"><strong>Last Error:</strong> ${esc(p.lastError.slice(0, 120))}</div>` : ''}
          </div>
          <div class="row wrap" style="gap:6px;margin-top:4px">
            <button type="button" class="btn btn-navy btn-sm" data-int-test="${esc(p.id)}">${ms('bolt')} Test</button>
          </div>
        </div>`
    }).join('')

    const [clCls, clLbl] = intBadge(cl.configured ? 'connected' : 'not_configured')
    const [drCls, drLbl] = intBadge(dr.status || (dr.configured ? 'disconnected' : 'not_configured'))
    const [vcCls, vcLbl] = intBadge(vc.cloudConfigured ? 'connected' : 'configured')
    const [dbCls, dbLbl] = intBadge(dbInfo.status || 'connected')
    const [brCls, brLbl] = intBadge(br.status || 'offline')

    return `
      <div class="panel" style="margin-bottom:14px">
        <div class="row spread wrap" style="gap:10px">
          <div>
            <h3 style="margin:0;font-family:var(--font-serif)">Telangana Echo 6.0 — Integrations Hub</h3>
            <p class="muted" style="font-size:13px;margin:4px 0 0">Live server-side status for Multi-AI, Cloudinary, Google Drive, Voice, Database &amp; Broadcast. Secret keys remain strictly hidden in <code>.env</code>.</p>
            <div style="font-size:12px;margin-top:6px">
              <strong>AI Routing:</strong> Primary <code>${esc(routing.primary || 'groq')}</code> → Secondary <code>${esc(routing.secondary || 'mistral')}</code> → Fallback <code>${esc(routing.fallback || 'openrouter')}</code> • Auto-Fallback: <strong>${routing.autoFallback !== false ? 'ON' : 'OFF'}</strong>
            </div>
          </div>
          <button type="button" class="btn btn-navy btn-sm" id="int-refresh">${ms('refresh')} Refresh Status</button>
        </div>
      </div>

      <div id="int-test-banner" class="banner-msg hidden" style="margin-bottom:12px"></div>

      <div class="adm-grid-3" style="margin-bottom:16px">
        ${aiCards}

        <div class="panel" style="display:grid;gap:8px">
          <div class="row spread" style="gap:8px">
            <strong style="font-size:15px">${ms('cloud_upload')} Cloudinary</strong>
            <span class="status-pill status-${clCls}">${clLbl}</span>
          </div>
          <div class="muted" style="font-size:12.5px">News photos, responsive thumbnails &amp; automatic unused-image cleanup.</div>
          <div style="font-size:12px;color:#334155;display:grid;gap:3px">
            <div><strong>Folder:</strong> <code>${esc(cl.folder || 'telangana-echo')}</code></div>
            <div><strong>Media DB:</strong> ${cl.totalMediaCount || 0} files (${fmtBytes(cl.totalMediaBytes || 0)})</div>
            <div><strong>Cleanup Queue:</strong> ${cl.pendingJobs || 0} pending • ${cl.failedJobs || 0} failed</div>
          </div>
          <div class="row wrap" style="gap:6px;margin-top:4px">
            <button type="button" class="btn btn-navy btn-sm" data-int-test="cloudinary">${ms('bolt')} Test</button>
            <button type="button" class="btn btn-outline btn-sm" id="int-cleanup-run">${ms('cleaning_services')} Run Cleanup</button>
          </div>
        </div>

        <div class="panel" style="display:grid;gap:8px">
          <div class="row spread" style="gap:8px">
            <strong style="font-size:15px">${ms('video_library')} Google Drive</strong>
            <span class="status-pill status-${drCls}">${drLbl}</span>
          </div>
          <div class="muted" style="font-size:12.5px">OAuth 2.0 video storage, ground reports &amp; broadcast archives.</div>
          <div style="font-size:12px;color:#334155;display:grid;gap:3px">
            <div><strong>Account:</strong> ${esc(dr.accountEmail || 'Not linked')}</div>
            <div><strong>Videos:</strong> ${dr.videoCount || 0} records • <strong>Folders:</strong> ${(dr.folders || []).length}/7</div>
            ${dr.storageQuota?.usage ? `<div><strong>Storage:</strong> ${fmtBytes(dr.storageQuota.usage)} used</div>` : ''}
          </div>
          <div class="row wrap" style="gap:6px;margin-top:4px">
            ${dr.configured && !dr.connected ? `<a href="/api/drive/connect?redirect=1" class="btn btn-primary btn-sm">${ms('link')} Connect Drive</a>` : ''}
            ${dr.connected ? `<button type="button" class="btn btn-outline btn-sm" id="int-drive-folders">${ms('create_new_folder')} Setup Folders</button><button type="button" class="btn btn-outline btn-sm" id="int-drive-disconnect">Disconnect</button>` : ''}
            <button type="button" class="btn btn-navy btn-sm" data-int-test="drive">${ms('bolt')} Check</button>
          </div>
        </div>

        <div class="panel" style="display:grid;gap:8px">
          <div class="row spread" style="gap:8px">
            <strong style="font-size:15px">${ms('record_voice_over')} Echo Voice</strong>
            <span class="status-pill status-${vcCls}">${vcLbl}</span>
          </div>
          <div class="muted" style="font-size:12.5px">Telugu (te-IN), Hindi (hi-IN) &amp; English (en-IN) narration &amp; dictation.</div>
          <div style="font-size:12px;color:#334155;display:grid;gap:3px">
            <div><strong>Provider:</strong> <code>${esc(vc.provider || 'google-tts-fallback')}</code></div>
            <div><strong>Available Voices:</strong> ${vc.voicesCount || 6}</div>
          </div>
          <div class="row wrap" style="gap:6px;margin-top:4px">
            <button type="button" class="btn btn-navy btn-sm" data-int-test="voice">${ms('bolt')} Test</button>
          </div>
        </div>

        <div class="panel" style="display:grid;gap:8px">
          <div class="row spread" style="gap:8px">
            <strong style="font-size:15px">${ms('database')} Database</strong>
            <span class="status-pill status-${dbCls}">${dbLbl}</span>
          </div>
          <div class="muted" style="font-size:12.5px">${esc(dbInfo.engine || 'SQLite (WAL)')} persistent storage.</div>
          <div style="font-size:12px;color:#334155;display:grid;gap:3px">
            <div><strong>Size:</strong> ${fmtBytes(dbInfo.sizeBytes || 0)}</div>
            <div><strong>Articles:</strong> ${dbInfo.articlesCount || 0} • <strong>Translations:</strong> ${dbInfo.translationsCount || 0} • <strong>Videos:</strong> ${dbInfo.videosCount || 0}</div>
          </div>
          <div class="row wrap" style="gap:6px;margin-top:4px">
            <button type="button" class="btn btn-navy btn-sm" data-int-test="database">${ms('bolt')} Check</button>
          </div>
        </div>

        <div class="panel" style="display:grid;gap:8px">
          <div class="row spread" style="gap:8px">
            <strong style="font-size:15px">${ms('live_tv')} Broadcasting</strong>
            <span class="status-pill status-${brCls}">${brLbl}</span>
          </div>
          <div class="muted" style="font-size:12.5px">${esc(br.provider || 'YouTube Live / HLS')} public stream integration.</div>
          <div style="font-size:12px;color:#334155">Configure YouTube Live embed or HLS URL in Broadcast Studio.</div>
        </div>
      </div>`
  }

  function renderPerformance(p) {
    if (!p) return '<div class="panel">Measuring live runtime performance…</div>'
    return `
      <div class="kpi-grid">
        <div class="kpi-card"><small>Node Runtime</small><strong style="font-size:20px">${esc(p.nodeVersion)}</strong><span>Uptime: ${p.uptimeSec}s</span></div>
        <div class="kpi-card"><small>Memory (RSS)</small><strong>${p.rssMb} MB</strong><span>Heap: ${p.heapUsedMb}/${p.heapTotalMb} MB</span></div>
        <div class="kpi-card"><small>CPU Time</small><strong>${p.cpuUserMs}ms</strong><span>Sys: ${p.cpuSysMs}ms</span></div>
        <div class="kpi-card"><small>Translations Cache</small><strong>${p.tables.translationsCache}</strong><span>Cached DB rows</span></div>
        <div class="kpi-card"><small>Locations DB</small><strong>${p.tables.locations}</strong><span>Hyperlocal nodes</span></div>
        <div class="kpi-card"><small>Active Rules</small><strong>${p.tables.automations}</strong><span>Automations</span></div>
      </div>`
  }

  function bindV4Admin(tab, api, data, reload, flash) {
    if (tab === 'teleprompter') {
      const clk = document.getElementById('tp-clock')
      const tick = () => { if (clk) clk.textContent = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false }) + ' IST' }
      tick()
      const scr = document.getElementById('tp-screen')
      document.getElementById('tp-size')?.addEventListener('input', e => { if (scr) scr.style.fontSize = e.target.value + 'px' })
      document.getElementById('tp-mirror')?.addEventListener('change', e => { if (scr) scr.style.transform = e.target.checked ? 'scaleX(-1)' : 'none' })
      document.getElementById('tp-start')?.addEventListener('click', () => {
        if (tpTimer) clearInterval(tpTimer)
        tpTimer = setInterval(() => { if (scr) scr.scrollTop += Number(document.getElementById('tp-speed')?.value || 2) }, 40)
      })
      document.getElementById('tp-pause')?.addEventListener('click', () => { if (tpTimer) { clearInterval(tpTimer); tpTimer = null } })
      document.getElementById('tp-reset')?.addEventListener('click', () => { if (tpTimer) { clearInterval(tpTimer); tpTimer = null } if (scr) scr.scrollTop = 0 })
      document.getElementById('tp-form')?.addEventListener('submit', async e => {
        e.preventDefault()
        await api('/api/admin/teleprompter/save', Object.fromEntries(new FormData(e.target).entries()))
        flash('Teleprompter script saved.'); reload()
      })
      document.querySelectorAll('[data-tp-load]').forEach(b => b.onclick = () => {
        const s = (data?.scripts || []).find(x => x.id === b.dataset.tpLoad)
        if (s && document.getElementById('tp-text')) document.getElementById('tp-text').innerHTML = esc(s.body).replace(/\n/g, '<br>')
      })
    }
    if (tab === 'hr') {
      document.getElementById('hr-emp-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/hr/employee/save', Object.fromEntries(new FormData(e.target).entries())); flash('Employee saved.'); reload() })
      document.getElementById('hr-eq-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/hr/equipment/save', Object.fromEntries(new FormData(e.target).entries())); flash('Equipment saved.'); reload() })
      document.getElementById('hr-att-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/hr/attendance/save', Object.fromEntries(new FormData(e.target).entries())); flash('Attendance logged.'); reload() })
      document.getElementById('hr-exp-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/hr/expense/save', Object.fromEntries(new FormData(e.target).entries())); flash('Expense claim submitted.'); reload() })
      document.querySelectorAll('[data-hr-letter]').forEach(b => b.onclick = () => {
        const e = (data?.employees || []).find(x => x.id === b.dataset.hrLetter)
        if (!e) return
        const w = window.open('', '_blank', 'width=760,height=900')
        if (!w) return
        w.document.write(`<!doctype html><html><head><title>Appointment Letter — ${esc(e.employee_id)}</title><style>body{font-family:Georgia,serif;padding:48px;line-height:1.7}h1{color:#081B38;border-bottom:3px solid #D90016;padding-bottom:8px}</style></head><body><h1>Telangana Echo Media — Company Appointment Letter</h1><p><strong>Date:</strong> ${new Date().toLocaleDateString('en-IN')}</p><p><strong>Employee ID:</strong> ${esc(e.employee_id)}</p><p>This is to confirm that <strong>${esc(e.full_name)}</strong> is associated with Telangana Echo Media as <strong>${esc(e.designation)}</strong> (${esc(e.department)} — ${esc(e.district)}).</p><p><small>Note: Company-issued confirmation template only. Does not represent government press accreditation.</small></p><br><br><p>Authorised Signatory<br><strong>Telangana Echo Media</strong></p><script>window.onload=()=>window.print()</script></body></html>`)
        w.document.close()
      })
    }
    if (tab === 'crm') {
      document.getElementById('crm-client-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/crm/client/save', Object.fromEntries(new FormData(e.target).entries())); flash('Client saved.'); reload() })
      document.getElementById('crm-inv-form')?.addEventListener('submit', async e => { e.preventDefault(); const r = await api('/api/admin/crm/invoice/save', Object.fromEntries(new FormData(e.target).entries())); flash(`Draft invoice ${r.invoice_no} created.`); reload() })
      document.querySelectorAll('[data-inv-print]').forEach(b => b.onclick = () => {
        const i = (data?.invoices || []).find(x => x.id === b.dataset.invPrint)
        if (!i) return
        const w = window.open('', '_blank', 'width=760,height=900')
        if (!w) return
        w.document.write(`<!doctype html><html><head><title>${esc(i.invoice_no)}</title><style>body{font-family:Inter,sans-serif;padding:42px}h1{color:#081B38}</style></head><body><h1>Telangana Echo Media — INVOICE</h1><p><strong>${esc(i.invoice_no)}</strong> | Status: ${esc(i.status.toUpperCase())}</p><p><strong>Bill To:</strong> ${esc(i.client_name)}</p><p><strong>Item:</strong> ${esc(i.item_summary)}</p><p><strong>Subtotal:</strong> ₹${i.amount_inr} | <strong>Tax:</strong> ₹${i.tax_inr} | <strong>Total: ₹${i.total_inr}</strong></p><script>window.onload=()=>window.print()</script></body></html>`)
        w.document.close()
      })
    }
    if (tab === 'integrations') {
      const showMsg = (txt, isErr = false) => {
        const b = document.getElementById('int-test-banner')
        if (b) {
          b.textContent = txt
          b.className = 'banner-msg' + (isErr ? ' err' : '')
          b.classList.remove('hidden')
        }
        flash(txt, isErr)
      }
      document.getElementById('int-refresh')?.addEventListener('click', async () => {
        reload()
        flash('Integration status refreshed.')
      })
      document.querySelectorAll('[data-int-test]').forEach(btn => {
        btn.onclick = async () => {
          const svc = btn.dataset.intTest
          btn.disabled = true
          const orig = btn.innerHTML
          btn.textContent = 'Testing…'
          try {
            const r = await api('/api/admin/integrations/test', { service: svc })
            if (r.ok || r.connected) {
              showMsg(`${svc.toUpperCase()} connected${r.model ? ` (${r.model})` : ''}${r.latencyMs ? ` — ${r.latencyMs} ms` : ''}.`)
            } else {
              showMsg(`${svc.toUpperCase()}: ${r.error || r.detail || r.status || 'Not configured'}`, true)
            }
          } catch (err) {
            showMsg(`${svc.toUpperCase()} test failed: ${err.message}`, true)
          } finally {
            btn.disabled = false
            btn.innerHTML = orig
          }
        }
      })
      document.getElementById('int-cleanup-run')?.addEventListener('click', async () => {
        try {
          const r = await api('/api/media/cleanup/run', {})
          showMsg(`Media cleanup finished: ${r.processed} queued job(s) processed.`)
          reload()
        } catch (err) { showMsg(err.message, true) }
      })
      document.getElementById('int-drive-folders')?.addEventListener('click', async () => {
        try {
          const r = await api('/api/drive/folders/setup', {})
          showMsg(`Google Drive folders verified (${(r.folders || []).length} ready, ${(r.created || []).length} newly created).`)
          reload()
        } catch (err) { showMsg(err.message, true) }
      })
      document.getElementById('int-drive-disconnect')?.addEventListener('click', async () => {
        if (!confirm('Disconnect Google Drive OAuth session? Existing Drive files will NOT be deleted.')) return
        try {
          await api('/api/drive/disconnect', {})
          showMsg('Google Drive disconnected.')
          reload()
        } catch (err) { showMsg(err.message, true) }
      })
    }
    if (tab === 'automations') {
      document.getElementById('auto-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/automations/save', Object.fromEntries(new FormData(e.target).entries())); flash('Automation rule created.'); reload() })
      document.querySelectorAll('[data-auto-tog]').forEach(b => b.onclick = async () => { await api('/api/admin/automations/toggle', { id: b.dataset.autoTog, enabled: b.dataset.val === '1' }); reload() })
      document.querySelectorAll('[data-auto-run]').forEach(b => b.onclick = async () => { await api('/api/admin/automations/run', { id: b.dataset.autoRun }); flash('Automation dry-run logged.'); reload() })
    }
  }

  window.TE_ADMIN_V4 = { renderTeleprompter, renderHr, renderCrm, renderAutomations, renderIntegrations, renderPerformance, bindV4Admin }
})()
