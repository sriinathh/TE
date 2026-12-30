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

  function renderIntegrations(data) {
    const items = data?.integrations || []
    if (!items.length) return '<div class="panel">Checking integration readiness…</div>'
    const badge = st => st === 'connected' ? 'published' : st === 'fallback_active' ? 'pending' : 'draft'
    const label = st => st === 'connected' ? 'Connected' : st === 'fallback_active' ? 'Fallback Active' : 'Not Configured'
    return `
      <div class="panel" style="margin-bottom:14px">
        <div class="row spread wrap">
          <div>
            <h3 style="margin:0;font-family:var(--font-serif)">Integration Settings Centre</h3>
            <p class="muted" style="font-size:13px;margin:4px 0 0">Live server-side readiness only — API keys and secrets remain strictly masked in <code>.env</code>.</p>
          </div>
          <button type="button" class="btn btn-navy btn-sm" id="int-refresh">${ms('refresh')} Recheck Status</button>
        </div>
      </div>
      <div class="adm-grid-3">
        ${items.map(it => `
          <div class="panel" style="display:grid;gap:6px">
            <div class="row spread" style="gap:8px">
              <strong style="font-size:14.5px">${esc(it.name)}</strong>
              <span class="status-pill status-${badge(it.status)}">${label(it.status)}</span>
            </div>
            <div class="muted" style="font-size:12.5px">${esc(it.detail)}</div>
          </div>`).join('')}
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
      document.getElementById('int-refresh')?.addEventListener('click', () => { reload(); flash('Integration status refreshed.') })
    }
    if (tab === 'automations') {
      document.getElementById('auto-form')?.addEventListener('submit', async e => { e.preventDefault(); await api('/api/admin/automations/save', Object.fromEntries(new FormData(e.target).entries())); flash('Automation rule created.'); reload() })
      document.querySelectorAll('[data-auto-tog]').forEach(b => b.onclick = async () => { await api('/api/admin/automations/toggle', { id: b.dataset.autoTog, enabled: b.dataset.val === '1' }); reload() })
      document.querySelectorAll('[data-auto-run]').forEach(b => b.onclick = async () => { await api('/api/admin/automations/run', { id: b.dataset.autoRun }); flash('Automation dry-run logged.'); reload() })
    }
  }

  window.TE_ADMIN_V4 = { renderTeleprompter, renderHr, renderCrm, renderAutomations, renderIntegrations, renderPerformance, bindV4Admin }
})()
