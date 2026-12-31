// =====================================================================
// Telangana Echo — Private "My Credentials" Studio (/admin/credentials)
// Matches reference Staff Card: Navy #071C34 · Crimson #D6092F · White
// Tabs: Profile | Certificates | Staff IDs | Privacy
// Languages: English · తెలుగు · हिन्दी
// Strictly private — never embeds profile data or contacts in frontend source.
// =====================================================================
(function () {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const NAVY = '#071C34'
  const CRIMSON = '#D6092F'

  const I18N = {
    en: { title: 'My Credentials', profile: 'Profile', certs: 'Certificates', ids: 'Staff IDs', privacy: 'Privacy', ach: 'Achievements', jmc: 'JMC & Marks Memos', internal: 'Internal staff ID' },
    te: { title: 'నా క్రెడెన్షియల్స్', profile: 'ప్రొఫైల్', certs: 'సర్టిఫికెట్లు', ids: 'స్టాఫ్ IDలు', privacy: 'గోప్యత', ach: 'సాధనలు', jmc: 'JMC & మార్క్స్ మెమోలు', internal: 'అంతర్గత స్టాఫ్ ID' },
    hi: { title: 'मेरे प्रमाण-पत्र', profile: 'प्रोफ़ाइल', certs: 'प्रमाण-पत्र', ids: 'स्टाफ़ ID', privacy: 'गोपनीयता', ach: 'उपलब्धियां', jmc: 'JMC और मार्क्स मेमो', internal: 'आंतरिक स्टाफ़ ID' }
  }

  function loadImg(src) {
    return new Promise(resolve => {
      if (!src) return resolve(null)
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => resolve(null)
      img.src = src
    })
  }

  function buildVCard(card) {
    const fields = new Set(card.qrContactFields || ['name', 'org'])
    const lines = ['BEGIN:VCARD', 'VERSION:3.0']
    if (fields.has('name') && card.full_name) lines.push(`FN:${card.full_name}`)
    if (fields.has('org') && card.organization) lines.push(`ORG:${card.organization}`)
    if (fields.has('role') && card.role_title) lines.push(`TITLE:${card.role_title}`)
    if (fields.has('mobile') && card.mobile) lines.push(`TEL:${card.mobile}`)
    if (fields.has('email') && card.email) lines.push(`EMAIL:${card.email}`)
    if (fields.has('office') && card.office) lines.push(`ADR:;;${card.office};;;;`)
    lines.push('END:VCARD')
    return lines.join('\n')
  }

  function qrPayloadForCard(card) {
    if (card.qr_mode === 'contact') return { text: buildVCard(card), label: 'SCAN TO\nSave contact' }
    return { text: `${location.origin}/verify/${encodeURIComponent(card.verify_token)}`, label: 'SCAN TO\nVerify Staff ID' }
  }

  function drawQrBox(ctx, text, x, y, size) {
    ctx.save()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(x - 6, y - 6, size + 12, size + 12)
    if (window.TE_POSTER?.drawQrMatrix) {
      window.TE_POSTER.drawQrMatrix(ctx, text, x, y, size)
    } else {
      ctx.fillStyle = NAVY
      ctx.fillRect(x, y, size, size)
    }
    ctx.restore()
  }

  // Exact Staff ID Card Canvas Renderer (4 switchable templates, Front & Back)
  // Vertical card ratio: 54 × 85.6 mm -> 648 × 1027 px at ~300 DPI print scale
  async function renderCardFace(canvas, card, face = 'front', profile = {}) {
    if (!canvas) return
    const tpl = card.template_id || 'navy-skyline'
    const isHoriz = tpl === 'horizontal'
    const W = isHoriz ? 1027 : 648
    const H = isHoriz ? 648 : 1027
    canvas.width = W
    canvas.height = H
    const ctx = canvas.getContext('2d')

    const [logoImg, portImg, skyImg, sigImg] = await Promise.all([
      loadImg(profile.logoUrl || '/logo.svg'),
      loadImg(card.portraitUrl || profile.portraitUrl || ''),
      loadImg('/assets/hyderabad-skyline.svg'),
      loadImg(card.signatureUrl || '')
    ])

    // White base
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, W, H)

    const qrInfo = qrPayloadForCard(card)

    if (face === 'front') {
      if (isHoriz) {
        // Horizontal newsroom card (85.6 × 54 mm)
        ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, 118)
        ctx.fillStyle = CRIMSON; ctx.fillRect(0, 118, W, 10)
        if (logoImg) ctx.drawImage(logoImg, 36, 28, 160, 62)
        ctx.fillStyle = '#FFFFFF'; ctx.font = '800 32px "Playfair Display", Georgia, serif'; ctx.textAlign = 'right'
        ctx.fillText('Telangana Echo', W - 40, 68)
        ctx.font = '700 18px "Plus Jakarta Sans", sans-serif'; ctx.fillStyle = '#CBD5E1'
        ctx.fillText('MEDIA • STAFF', W - 40, 98)

        // Portrait left
        ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.strokeRect(48, 164, 240, 300)
        if (portImg) drawCover(ctx, portImg, 50, 166, 236, 296)
        else { ctx.fillStyle = '#E2E8F0'; ctx.fillRect(50, 166, 236, 296) }

        ctx.textAlign = 'left'
        ctx.fillStyle = NAVY; ctx.font = '800 44px "Plus Jakarta Sans", sans-serif'
        ctx.fillText(String(card.full_name || '').toUpperCase(), 330, 245)
        ctx.fillStyle = CRIMSON; ctx.font = '700 28px "Plus Jakarta Sans", sans-serif'
        ctx.fillText(card.role_title || '', 330, 292)
        ctx.fillStyle = '#475569'; ctx.font = '600 22px "Plus Jakarta Sans", sans-serif'
        ctx.fillText(`${card.staff_id || ''}  /  ${(card.city || 'Hyderabad').toUpperCase()}`, 330, 344)
        ctx.fillText('Internal staff ID', 330, 444)

        if (skyImg) { ctx.globalAlpha = 0.25; ctx.drawImage(skyImg, 320, 460, W - 340, 120); ctx.globalAlpha = 1 }
        ctx.fillStyle = NAVY; ctx.fillRect(0, H - 56, W, 56)
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 20px "Plus Jakarta Sans", sans-serif'; ctx.textAlign = 'center'
        ctx.fillText(card.organization || 'Telangana Echo Media', W / 2, H - 20)
        return
      }

      if (tpl === 'minimal-white') {
        ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, W - 6, H - 6)
        ctx.fillStyle = CRIMSON; ctx.fillRect(0, 0, W, 18)
        if (logoImg) ctx.drawImage(logoImg, 44, 52, 92, 92)
        ctx.textAlign = 'left'; ctx.fillStyle = NAVY
        ctx.font = '800 44px "Playfair Display", Georgia, serif'
        ctx.fillText('Telangana Echo', 156, 108)
        ctx.fillStyle = '#64748B'; ctx.font = '700 20px "Plus Jakarta Sans", sans-serif'
        ctx.fillText('MEDIA  •  INTERNAL STAFF ID', 156, 140)
        ctx.fillStyle = '#E2E8F0'; ctx.fillRect(44, 174, W - 88, 3)

        if (portImg) drawCover(ctx, portImg, (W - 310) / 2, 224, 310, 370)
        else { ctx.fillStyle = '#F1F5F9'; ctx.fillRect((W - 310) / 2, 224, 310, 370) }
        ctx.strokeStyle = NAVY; ctx.lineWidth = 4; ctx.strokeRect((W - 310) / 2, 224, 310, 370)

        ctx.textAlign = 'center'
        ctx.fillStyle = NAVY; ctx.font = '800 40px "Plus Jakarta Sans", sans-serif'
        ctx.fillText(String(card.full_name || '').toUpperCase(), W / 2, 670)
        ctx.fillStyle = CRIMSON; ctx.font = '700 28px "Plus Jakarta Sans", sans-serif'
        ctx.fillText(card.role_title || '', W / 2, 720)
        ctx.fillStyle = '#64748B'; ctx.font = '700 22px "Plus Jakarta Sans", sans-serif'
        ctx.fillText(`${card.staff_id || ''}  /  ${(card.city || 'Hyderabad').toUpperCase()}`, W / 2, 774)
        ctx.fillStyle = NAVY; ctx.fillRect(0, H - 72, W, 72)
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 20px "Plus Jakarta Sans", sans-serif'
        ctx.fillText('Internal staff ID  •  Telangana Echo Media', W / 2, H - 28)
        return
      }

      // Default / Reference: Vertical Navy Skyline (#071C34 / #D6092F / white)
      // Also used for compact-badge with slightly tighter padding
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, 134)
      // TE Red Badge + Wordmark
      if (logoImg) {
        ctx.drawImage(logoImg, 36, 26, 86, 86)
      } else {
        ctx.fillStyle = CRIMSON; ctx.fillRect(36, 28, 80, 80)
        ctx.fillStyle = '#FFFFFF'; ctx.font = 'italic 800 44px Georgia, serif'; ctx.textAlign = 'center'
        ctx.fillText('TE', 76, 84)
      }
      ctx.textAlign = 'left'
      ctx.fillStyle = NAVY
      ctx.font = '800 50px "Playfair Display", Georgia, serif'
      ctx.fillText('Telangana Echo', 142, 86)

      // Navy hero band with crimson diagonal stripe
      ctx.fillStyle = NAVY; ctx.fillRect(0, 134, W, 240)
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(0, 322); ctx.lineTo(W, 250); ctx.lineTo(W, 292); ctx.lineTo(0, 364); ctx.closePath()
      ctx.fillStyle = CRIMSON; ctx.fill()
      ctx.beginPath()
      ctx.moveTo(0, 364); ctx.lineTo(W, 292); ctx.lineTo(W, 380); ctx.lineTo(0, 380); ctx.closePath()
      ctx.fillStyle = '#FFFFFF'; ctx.fill()
      ctx.restore()

      // MEDIA • STAFF label
      ctx.textAlign = 'center'
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '700 22px "Plus Jakarta Sans", sans-serif'
      ctx.fillText('M E D I A   •   S T A F F', W / 2, 184)

      // Rectangular portrait with crisp white frame
      const pw = 290, ph = 340
      const px = (W - pw) / 2, py = 208
      ctx.fillStyle = '#FFFFFF'; ctx.fillRect(px - 8, py - 8, pw + 16, ph + 16)
      if (portImg) drawCover(ctx, portImg, px, py, pw, ph)
      else {
        ctx.fillStyle = '#E2E8F0'; ctx.fillRect(px, py, pw, ph)
        ctx.fillStyle = '#64748B'; ctx.font = '700 20px "Plus Jakarta Sans", sans-serif'
        ctx.fillText('Upload Portrait', W / 2, py + ph / 2)
      }

      // Name & Role
      ctx.fillStyle = NAVY
      ctx.font = '800 42px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(String(card.full_name || 'SRINATH POTHARAJU').toUpperCase(), W / 2, 636)
      ctx.fillStyle = CRIMSON
      ctx.font = '700 30px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(card.role_title || 'Chief Administrator', W / 2, 686)

      // Hyderabad skyline silhouette
      if (skyImg) {
        ctx.globalAlpha = 0.24
        ctx.drawImage(skyImg, 24, 770, W - 48, 178)
        ctx.globalAlpha = 1
      }

      // Subtle internal ID label
      ctx.fillStyle = '#64748B'
      ctx.font = '600 16px "Plus Jakarta Sans", sans-serif'
      ctx.fillText('Internal staff ID', W / 2, 938)

      // Bottom navy bar
      ctx.fillStyle = NAVY; ctx.fillRect(0, H - 72, W, 72)
      ctx.fillStyle = '#FFFFFF'; ctx.font = '800 23px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(`${card.staff_id || 'TE-ADMIN-0001'}   /   ${(card.city || 'HYDERABAD').toUpperCase()}`, W / 2, H - 28)
      return
    }

    // ---- BACK FACE ----
    const pad = 42
    ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, isHoriz ? 96 : 132)
    ctx.fillStyle = CRIMSON; ctx.fillRect(0, isHoriz ? 96 : 132, W, 10)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 34px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(card.organization || 'Telangana Echo Media', W / 2, isHoriz ? 48 : 66)
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif'
    ctx.fillStyle = '#E2E8F0'
    ctx.fillText(`STAFF ID   /   ${card.staff_id || 'TE-ADMIN-0001'}`, W / 2, isHoriz ? 78 : 102)

    const qrSize = isHoriz ? 185 : 230
    const qrX = pad, qrY = isHoriz ? 140 : 188
    drawQrBox(ctx, qrInfo.text, qrX, qrY, qrSize)

    // Right side of QR
    ctx.textAlign = 'left'
    const rx = qrX + qrSize + 36
    let ry = qrY + 56
    ctx.fillStyle = '#475569'; ctx.font = '700 18px "Plus Jakarta Sans", sans-serif'
    ctx.fillText('SCAN TO', rx, ry)
    ry += 38
    ctx.fillStyle = NAVY; ctx.font = '800 30px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(qrInfo.label.split('\n')[1] || 'Verify Staff ID', rx, ry)
    ry += 20
    ctx.fillStyle = CRIMSON; ctx.fillRect(rx, ry, 180, 5)
    ry += 38
    ctx.fillStyle = NAVY; ctx.font = '800 26px "Plus Jakarta Sans", sans-serif'
    const nameParts = String(card.full_name || '').split(' ')
    ctx.fillText(nameParts[0] || '', rx, ry)
    if (nameParts.slice(1).join(' ')) { ry += 32; ctx.fillText(nameParts.slice(1).join(' '), rx, ry) }

    // Contact rows (only when explicitly toggled ON!)
    let fy = isHoriz ? 360 : 478
    const drawRow = (lbl, val) => {
      if (!val) return
      ctx.fillStyle = NAVY; ctx.font = '800 16px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(lbl, pad, fy)
      ctx.fillStyle = '#334155'; ctx.font = '600 21px "Plus Jakarta Sans", sans-serif'
      ctx.fillText(val, pad + 132, fy)
      fy += isHoriz ? 32 : 46
    }
    if (card.show_mobile_back && card.mobile) drawRow('MOBILE', card.mobile)
    if (card.show_email_back && card.email) drawRow('EMAIL', card.email)
    if (card.show_office_back !== 0 && card.office) drawRow('OFFICE', card.office)

    ctx.fillStyle = '#CBD5E1'; ctx.fillRect(pad, fy - 12, W - pad * 2, 2)
    fy += 28

    // Issue & Expiry Dates
    ctx.fillStyle = NAVY; ctx.font = '800 16px "Plus Jakarta Sans", sans-serif'
    ctx.fillText('ISSUED', pad, fy)
    ctx.fillText('VALID UNTIL', W / 2 + 12, fy)
    fy += 12
    ctx.fillStyle = '#F1F5F9'
    ctx.fillRect(pad, fy, W / 2 - pad - 20, 46)
    ctx.fillRect(W / 2 + 12, fy, W / 2 - pad - 12, 46)
    ctx.fillStyle = NAVY; ctx.font = '700 20px "Plus Jakarta Sans", sans-serif'
    ctx.fillText(card.issue_date || '—', pad + 14, fy + 30)
    ctx.fillText(card.expiry_date || '—', W / 2 + 26, fy + 30)

    // Signature area (holder only!)
    const sigY = isHoriz ? H - 108 : H - 166
    if (card.signature_mode === 'draw' || card.signature_mode === 'upload') {
      if (sigImg) ctx.drawImage(sigImg, W / 2 - 120, sigY - 56, 240, 52)
    } else if (card.signature_mode === 'script' && card.script_name) {
      ctx.textAlign = 'center'; ctx.fillStyle = NAVY
      ctx.font = 'italic 600 34px "Playfair Display", Georgia, serif'
      ctx.fillText(card.script_name, W / 2, sigY - 12)
    }
    ctx.fillStyle = NAVY; ctx.fillRect(W / 2 - 160, sigY, 320, 3)
    ctx.textAlign = 'center'; ctx.fillStyle = NAVY
    ctx.font = '800 15px "Plus Jakarta Sans", sans-serif'
    ctx.fillText("HOLDER'S SIGNATURE", W / 2, sigY + 24)

    // Footer bar
    ctx.fillStyle = NAVY; ctx.fillRect(0, H - 56, W, 56)
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 17px "Plus Jakarta Sans", sans-serif'
    ctx.fillText('If found, please contact the newsroom. • Internal staff ID', W / 2, H - 22)
  }

  function drawCover(ctx, img, x, y, w, h) {
    const ir = img.width / img.height, br = w / h
    let sw, sh
    if (ir > br) { sh = img.height; sw = sh * br } else { sw = img.width; sh = sw / br }
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h)
  }

  function mountCredentials(container, { api, flash }) {
    if (!container) return
    let lang = localStorage.teCredLang || 'en'
    let subTab = 'profile'
    let data = null
    let selectedCardId = ''
    let redactingDoc = null
    let regions = []
    let blurPreview = true

    const t = k => (I18N[lang] || I18N.en)[k] || k

    async function load() {
      try {
        data = await api('/api/credentials/state')
        if (!selectedCardId && data.cards?.length) selectedCardId = data.cards[0].id
        render()
      } catch (err) {
        container.innerHTML = `<div class="panel banner-msg err">Unable to load private credentials: ${esc(err.message)}</div>`
      }
    }

    function render() {
      if (!data) { container.innerHTML = '<div class="panel">Loading My Credentials…</div>'; return }
      const p = data.profile || {}
      const activeCard = data.cards.find(c => c.id === selectedCardId) || data.cards[0] || {}
      const achDocs = data.docs.filter(d => d.collection === 'achievement' && !d.archived)
      const jmcDocs = data.docs.filter(d => d.collection === 'jmc' && !d.archived)

      container.innerHTML = `
        <div class="panel" style="margin-bottom:14px;border-top:4px solid ${CRIMSON}">
          <div class="row spread wrap" style="gap:10px">
            <div>
              <h2 style="margin:0;color:${NAVY};font-family:var(--font-serif)">${esc(t('title'))}</h2>
              <small class="muted">Private Echo Studio workspace • ${esc(t('internal'))} • Contacts hidden by default</small>
            </div>
            <div class="row wrap" style="gap:6px">
              <select id="cred-lang" style="width:auto"><option value="en" ${lang==='en'?'selected':''}>EN</option><option value="te" ${lang==='te'?'selected':''}>తెలుగు</option><option value="hi" ${lang==='hi'?'selected':''}>हिन्दी</option></select>
              <button type="button" class="btn ${subTab==='profile'?'btn-navy':'btn-outline'} btn-sm" data-ctab="profile">${esc(t('profile'))}</button>
              <button type="button" class="btn ${subTab==='certs'?'btn-navy':'btn-outline'} btn-sm" data-ctab="certs">${esc(t('certs'))}</button>
              <button type="button" class="btn ${subTab==='ids'?'btn-navy':'btn-outline'} btn-sm" data-ctab="ids">${esc(t('ids'))}</button>
              <button type="button" class="btn ${subTab==='privacy'?'btn-navy':'btn-outline'} btn-sm" data-ctab="privacy">${esc(t('privacy'))}</button>
            </div>
          </div>
        </div>

        ${subTab === 'profile' ? renderProfileTab(p, activeCard) : ''}
        ${subTab === 'certs' ? renderCertsTab(achDocs, jmcDocs) : ''}
        ${subTab === 'ids' ? renderIdsTab(data.cards, activeCard) : ''}
        ${subTab === 'privacy' ? renderPrivacyTab(p, data.audit) : ''}
        ${redactingDoc ? renderRedactionModal(redactingDoc) : ''}`

      bind(p, activeCard)
    }

    function renderProfileTab(p, card) {
      return `
        <div class="adm-grid-2" style="align-items:start">
          <form id="cred-prof-form" class="panel" style="display:grid;gap:10px">
            <h3 style="margin:0;color:${NAVY}">Private Editable Profile</h3>
            <div class="adm-grid-2">
              <label>Full Name <input name="fullName" value="${esc(p.full_name)}"></label>
              <label>Role <input name="roleTitle" value="${esc(p.role_title)}"></label>
              <label>Organization <input name="organization" value="${esc(p.organization)}"></label>
              <label>Staff ID <input name="staffId" value="${esc(p.staff_id)}"></label>
              <label>Office <input name="office" value="${esc(p.office)}"></label>
              <label>Mobile (Private) <input name="mobile" value="${esc(p.mobile)}"></label>
            </div>
            <label>Email (Private) <input name="email" type="email" value="${esc(p.email)}"></label>
            <div class="adm-grid-2">
              <label>Upload Portrait <input type="file" id="cred-port-file" accept="image/png,image/jpeg,image/webp"></label>
              <label>Upload Logo <input type="file" id="cred-logo-file" accept="image/png,image/jpeg,image/webp"></label>
            </div>
            <button type="submit" class="btn btn-primary btn-sm">Save Private Profile</button>
          </form>
          <div class="panel" style="text-align:center">
            <h3 style="margin:0 0 10px;color:${NAVY}">Live Staff Card Preview</h3>
            <canvas id="cred-prev-front" style="max-width:260px;height:auto;border:1px solid #CBD5E1;border-radius:8px;box-shadow:0 8px 24px rgba(7,28,52,.18)"></canvas>
          </div>
        </div>`
    }

    function renderDocList(docs, colLabel) {
      return `
        <div class="panel" style="margin-top:12px">
          <h4 style="margin:0 0 10px;color:${NAVY}">${esc(colLabel)} (${docs.length})</h4>
          ${docs.length ? docs.map(d => `
            <div class="row spread wrap" style="padding:10px 0;border-bottom:1px solid #E2E8F0;gap:10px;font-size:13px">
              <div>
                <strong>${esc(d.title)}</strong>
                <span class="status-pill status-${d.public_approved ? 'published' : 'draft'}">${d.public_approved ? 'Public Approved' : 'Private'}</span>
                <div class="muted" style="font-size:11.5px">${esc(d.institution || '—')} • ${esc(d.issue_date || 'No date')}</div>
              </div>
              <div class="row wrap" style="gap:6px">
                <a class="btn btn-outline btn-sm" href="${esc(d.originalUrl)}" target="_blank">View Original</a>
                <button type="button" class="btn btn-navy btn-sm" data-redact="${esc(d.id)}">Redact &amp; Preview</button>
                ${d.redacted_file ? `<button type="button" class="btn btn-${d.public_approved ? 'outline' : 'primary'} btn-sm" data-approve-doc="${esc(d.id)}" data-val="${d.public_approved ? '0' : '1'}">${d.public_approved ? 'Unpublish' : 'Approve Public'}</button>` : ''}
                ${d.locked === 0 ? `<button type="button" class="btn btn-outline btn-sm" data-del-doc="${esc(d.id)}">Delete</button>` : `<span class="status-pill status-pending" title="Permanently locked in backend">Permanent</span>`}
              </div>
            </div>`).join('') : '<p class="muted" style="margin:0;font-size:13px">No documents uploaded yet. Upload your first document above.</p>'}
        </div>`
    }

    function renderCertsTab(achDocs, jmcDocs) {
      return `
        <form id="cred-doc-form" class="panel" style="display:grid;gap:8px">
          <h3 style="margin:0;color:${NAVY}">Upload Private Certificate (PDF, JPG, PNG, WebP)</h3>
          <div class="adm-grid-3">
            <select name="collection"><option value="achievement">${esc(t('ach'))}</option><option value="jmc">${esc(t('jmc'))}</option></select>
            <input name="title" placeholder="Title *" required>
            <input name="institution" placeholder="Institution / Issuer">
            <input name="credType" placeholder="Credential Type">
            <input name="issueDate" type="date">
            <input name="expiryDate" type="date">
            <input name="refNo" placeholder="Private Reference No.">
            <input name="verifyUrl" placeholder="Verification URL (optional)">
            <input name="tags" placeholder="Tags (comma separated)">
          </div>
          <textarea name="notes" rows="2" placeholder="Private notes"></textarea>
          <div class="row wrap" style="gap:10px">
            <input type="file" id="cred-doc-file" accept="application/pdf,image/png,image/jpeg,image/webp" required>
            <button type="submit" class="btn btn-primary btn-sm">Upload Privately</button>
          </div>
        </form>
        ${renderDocList(achDocs, t('ach'))}
        ${renderDocList(jmcDocs, t('jmc'))}`
    }

    function renderIdsTab(cards, c) {
      return `
        <div class="adm-grid-2" style="align-items:start">
          <form id="cred-card-form" class="panel" style="display:grid;gap:8px">
            <div class="row spread wrap">
              <h3 style="margin:0;color:${NAVY}">Staff ID Designer</h3>
              <span class="status-pill status-${c.effectiveStatus === 'active' ? 'published' : c.effectiveStatus === 'revoked' ? 'trashed' : 'draft'}">${esc(c.effectiveStatus || 'draft')}</span>
            </div>
            <label>Saved Versions
              <select id="cred-card-sel">${cards.map(x => `<option value="${esc(x.id)}" ${x.id===c.id?'selected':''}>v${x.version} • ${esc(x.staff_id)} (${esc(x.effectiveStatus)})</option>`).join('')}</select>
            </label>
            <label>Template
              <select name="templateId">
                <option value="navy-skyline" ${c.template_id==='navy-skyline'?'selected':''}>Vertical Navy Skyline (54 × 85.6 mm)</option>
                <option value="minimal-white" ${c.template_id==='minimal-white'?'selected':''}>Minimal White (54 × 85.6 mm)</option>
                <option value="horizontal" ${c.template_id==='horizontal'?'selected':''}>Horizontal Newsroom (85.6 × 54 mm)</option>
                <option value="compact-badge" ${c.template_id==='compact-badge'?'selected':''}>Compact Mobile Badge</option>
              </select>
            </label>
            <div class="adm-grid-2">
              <input name="fullName" value="${esc(c.full_name)}" placeholder="Full Name">
              <input name="roleTitle" value="${esc(c.role_title)}" placeholder="Role">
              <input name="organization" value="${esc(c.organization)}" placeholder="Organization">
              <input name="staffId" value="${esc(c.staff_id)}" placeholder="Staff ID">
              <input name="city" value="${esc(c.city)}" placeholder="City">
              <input name="office" value="${esc(c.office)}" placeholder="Office">
              <label>Issue Date <input name="issueDate" type="date" value="${esc(c.issue_date)}"></label>
              <label>Valid Until <input name="expiryDate" type="date" value="${esc(c.expiry_date)}"></label>
            </div>
            <label>QR Function
              <select name="qrMode">
                <option value="verify" ${c.qr_mode!=='contact'?'selected':''}>Staff Verification QR (no private leaks)</option>
                <option value="contact" ${c.qr_mode==='contact'?'selected':''}>Save Contact QR (vCard — chosen fields only)</option>
              </select>
            </label>
            <div class="row wrap" style="gap:10px;font-size:12px">
              <label class="row" style="gap:4px"><input name="showMobileBack" type="checkbox" ${c.show_mobile_back?'checked':''} style="width:auto"> Show Mobile</label>
              <label class="row" style="gap:4px"><input name="showEmailBack" type="checkbox" ${c.show_email_back?'checked':''} style="width:auto"> Show Email</label>
              <label class="row" style="gap:4px"><input name="showOfficeBack" type="checkbox" ${c.show_office_back!==0?'checked':''} style="width:auto"> Show Office</label>
            </div>
            <label>Signature Mode
              <select name="signatureMode">
                <option value="none" ${c.signature_mode==='none'?'selected':''}>Blank Signature Line</option>
                <option value="draw" ${c.signature_mode==='draw'?'selected':''}>Draw Signature</option>
                <option value="script" ${c.signature_mode==='script'?'selected':''}>Script Name Label</option>
              </select>
            </label>
            <input name="scriptName" value="${esc(c.script_name || '')}" placeholder="Typed script label (optional)">
            <canvas id="cred-sig-pad" width="320" height="90" style="border:1px dashed #94A3B8;border-radius:8px;background:#fff;touch-action:none"></canvas>
            <div class="row wrap" style="gap:6px">
              <button type="button" class="btn btn-outline btn-sm" id="cred-sig-clear">Clear Signature</button>
              <button type="submit" class="btn btn-navy btn-sm">Save Draft</button>
              <button type="button" class="btn btn-primary btn-sm" id="cred-card-issue">Issue Active Card</button>
              <button type="button" class="btn btn-outline btn-sm" id="cred-card-renew">Renew (New Version)</button>
              ${c.effectiveStatus !== 'revoked' ? `<button type="button" class="btn btn-outline btn-sm" style="color:${CRIMSON}" id="cred-card-revoke">Revoke Immediately</button>` : ''}
            </div>
          </form>

          <div class="panel" style="display:grid;gap:12px">
            <div class="row spread wrap">
              <h3 style="margin:0;color:${NAVY}">Front &amp; Back (54 × 85.6 mm)</h3>
              <div class="row wrap" style="gap:6px">
                <button type="button" class="btn btn-navy btn-sm" id="cred-dl-front">Front PNG</button>
                <button type="button" class="btn btn-navy btn-sm" id="cred-dl-back">Back PNG</button>
                <button type="button" class="btn btn-outline btn-sm" id="cred-print-card">Print / PDF</button>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;justify-items:center">
              <canvas id="cred-c-front" style="max-width:250px;height:auto;border:1px solid #CBD5E1;border-radius:8px;box-shadow:0 8px 20px rgba(7,28,52,.15)"></canvas>
              <canvas id="cred-c-back" style="max-width:250px;height:auto;border:1px solid #CBD5E1;border-radius:8px;box-shadow:0 8px 20px rgba(7,28,52,.15)"></canvas>
            </div>
            <div style="font-size:12px;color:#475569">
              <strong>Verification URL:</strong> <a href="/verify/${esc(c.verify_token)}" target="_blank">/verify/${esc(c.verify_token)}</a> (shows ONLY name, role, org, status &amp; validity).
            </div>
          </div>
        </div>`
    }

    function renderPrivacyTab(p, audit) {
      return `
        <div class="adm-grid-2">
          <form id="cred-priv-form" class="panel" style="display:grid;gap:10px">
            <h3 style="margin:0;color:${NAVY}">Privacy Controls</h3>
            <label class="row" style="gap:8px"><input name="privacyShowMobile" type="checkbox" ${p.privacy_show_mobile?'checked':''} style="width:auto"> Allow mobile number on Staff ID back</label>
            <label class="row" style="gap:8px"><input name="privacyShowEmail" type="checkbox" ${p.privacy_show_email?'checked':''} style="width:auto"> Allow email on Staff ID back</label>
            <label class="row" style="gap:8px"><input name="privacyShowOffice" type="checkbox" ${p.privacy_show_office!==0?'checked':''} style="width:auto"> Allow office location on Staff ID back</label>
            <label class="row" style="gap:8px"><input name="privacyShowAchievements" type="checkbox" ${p.privacy_show_achievements?'checked':''} style="width:auto"> Enable optional public Achievements section (redacted approved copies only)</label>
            <label>Suggested Expiry (months) <input name="defaultExpiryMonths" type="number" min="1" max="120" value="${esc(p.default_expiry_months || 24)}"></label>
            <button type="submit" class="btn btn-primary btn-sm">Save Privacy Settings</button>
          </form>
          <div class="panel" style="max-height:420px;overflow-y:auto">
            <h3 style="margin:0 0 8px;color:${NAVY}">Change History (${audit.length})</h3>
            ${audit.map(a => `<div style="font-size:12px;padding:6px 0;border-bottom:1px solid #E2E8F0"><strong>${esc(a.action)}</strong> — ${esc(a.detail)}<div class="muted" style="font-size:11px">${new Date(a.created_at).toLocaleString('en-IN')} • ${esc(a.user_name)}</div></div>`).join('') || '<p class="muted">No changes recorded yet.</p>'}
          </div>
        </div>`
    }

    function renderRedactionModal(doc) {
      return `
        <div style="position:fixed;inset:0;z-index:999;background:rgba(7,28,52,.78);display:flex;align-items:center;justify-content:center;padding:16px">
          <div style="background:#fff;border-radius:16px;max-width:900px;width:100%;max-height:92vh;overflow:auto;padding:18px">
            <div class="row spread wrap" style="margin-bottom:10px">
              <div><h3 style="margin:0;color:${NAVY}">Solid Redaction Studio — ${esc(doc.title)}</h3><small class="muted">Drag boxes over private marks, signatures, IDs or addresses. Public export flattens solid pixels only (no text layer/metadata).</small></div>
              <button type="button" class="btn btn-outline btn-sm" id="red-close">Close</button>
            </div>
            <div class="row wrap" style="gap:8px;margin-bottom:10px">
              <label class="row" style="gap:4px;font-size:12px"><input id="red-blur-tog" type="checkbox" ${blurPreview?'checked':''} style="width:auto"> Blur Preview Mode</label>
              <button type="button" class="btn btn-outline btn-sm" id="red-undo">Undo Box</button>
              <button type="button" class="btn btn-outline btn-sm" id="red-clear">Clear Boxes</button>
              <button type="button" class="btn btn-primary btn-sm" id="red-save">Save Flattened Solid Copy</button>
            </div>
            <div style="text-align:center;background:#E2E8F0;padding:12px;border-radius:10px;overflow:auto">
              <canvas id="red-canvas" style="max-width:100%;height:auto;cursor:crosshair;background:#fff"></canvas>
            </div>
          </div>
        </div>`
    }

    function bind(p, card) {
      container.querySelector('#cred-lang')?.addEventListener('change', e => { lang = e.target.value; localStorage.teCredLang = lang; render() })
      container.querySelectorAll('[data-ctab]').forEach(b => b.onclick = () => { subTab = b.dataset.ctab; render() })

      if (subTab === 'profile') {
        const prev = container.querySelector('#cred-prev-front')
        if (prev) renderCardFace(prev, { ...card, full_name: p.full_name, role_title: p.role_title, organization: p.organization, staff_id: p.staff_id, city: (p.office || 'Hyderabad').split(',')[0] }, 'front', p)
        let portraitDataUrl = '', logoDataUrl = ''
        container.querySelector('#cred-port-file')?.addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { portraitDataUrl = r.result }; r.readAsDataURL(f) })
        container.querySelector('#cred-logo-file')?.addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { logoDataUrl = r.result }; r.readAsDataURL(f) })
        container.querySelector('#cred-prof-form')?.addEventListener('submit', async e => {
          e.preventDefault()
          const payload = Object.fromEntries(new FormData(e.target).entries())
          if (portraitDataUrl) payload.portraitDataUrl = portraitDataUrl
          if (logoDataUrl) payload.logoDataUrl = logoDataUrl
          await api('/api/credentials/profile', payload)
          flash('Private profile saved.'); load()
        })
      }

      if (subTab === 'certs') {
        container.querySelector('#cred-doc-form')?.addEventListener('submit', async e => {
          e.preventDefault()
          const f = container.querySelector('#cred-doc-file')?.files?.[0]
          if (!f) return
          const r = new FileReader()
          r.onload = async () => {
            const payload = Object.fromEntries(new FormData(e.target).entries())
            payload.dataUrl = r.result; payload.filename = f.name
            try { await api('/api/credentials/docs', payload); flash('Certificate uploaded privately.'); load() }
            catch (err) { flash(err.message, true) }
          }
          r.readAsDataURL(f)
        })
        container.querySelectorAll('[data-redact]').forEach(b => b.onclick = () => {
          redactingDoc = data.docs.find(d => d.id === b.dataset.redact)
          regions = Array.isArray(redactingDoc?.redactionRegions) ? [...redactingDoc.redactionRegions] : []
          render()
        })
        container.querySelectorAll('[data-approve-doc]').forEach(b => b.onclick = async () => {
          await api(`/api/credentials/docs/${encodeURIComponent(b.dataset.approveDoc)}/approve`, { approve: b.dataset.val === '1' })
          flash(b.dataset.val === '1' ? 'Redacted copy approved for public Achievements.' : 'Unpublished from public view.')
          load()
        })
        container.querySelectorAll('[data-del-doc]').forEach(b => b.onclick = async () => {
          if (!confirm('Delete this document permanently?')) return
          await api(`/api/credentials/docs/${encodeURIComponent(b.dataset.delDoc)}`, undefined, 'DELETE').catch(() => fetch(`/api/credentials/docs/${encodeURIComponent(b.dataset.delDoc)}`, { method: 'DELETE' }))
          flash('Document deleted.'); load()
        })
      }

      if (subTab === 'ids') {
        const cf = container.querySelector('#cred-c-front')
        const cb = container.querySelector('#cred-c-back')
        if (cf) renderCardFace(cf, card, 'front', p)
        if (cb) renderCardFace(cb, card, 'back', p)

        // Signature pad drawing
        const pad = container.querySelector('#cred-sig-pad')
        let drawing = false, sigDirty = false
        if (pad) {
          const sctx = pad.getContext('2d')
          sctx.lineWidth = 2.5; sctx.strokeStyle = NAVY; sctx.lineCap = 'round'
          const pt = ev => { const rect = pad.getBoundingClientRect(); const t = ev.touches?.[0] || ev; return { x: (t.clientX - rect.left) * (pad.width / rect.width), y: (t.clientY - rect.top) * (pad.height / rect.height) } }
          pad.onmousedown = pad.ontouchstart = ev => { drawing = true; sigDirty = true; const q = pt(ev); sctx.beginPath(); sctx.moveTo(q.x, q.y) }
          pad.onmousemove = pad.ontouchmove = ev => { if (!drawing) return; ev.preventDefault(); const q = pt(ev); sctx.lineTo(q.x, q.y); sctx.stroke() }
          window.addEventListener('mouseup', () => { drawing = false })
          pad.ontouchend = () => { drawing = false }
          container.querySelector('#cred-sig-clear')?.addEventListener('click', () => { sctx.clearRect(0, 0, pad.width, pad.height); sigDirty = false })
        }

        container.querySelector('#cred-card-sel')?.addEventListener('change', e => { selectedCardId = e.target.value; render() })
        container.querySelector('#cred-card-form')?.addEventListener('submit', async e => {
          e.preventDefault()
          const fd = new FormData(e.target)
          const payload = {
            id: card.id,
            templateId: fd.get('templateId'), fullName: fd.get('fullName'), roleTitle: fd.get('roleTitle'),
            organization: fd.get('organization'), staffId: fd.get('staffId'), city: fd.get('city'),
            office: fd.get('office'), issueDate: fd.get('issueDate'), expiryDate: fd.get('expiryDate'),
            qrMode: fd.get('qrMode'), signatureMode: fd.get('signatureMode'), scriptName: fd.get('scriptName'),
            showMobileBack: Boolean(fd.get('showMobileBack')), showEmailBack: Boolean(fd.get('showEmailBack')),
            showOfficeBack: Boolean(fd.get('showOfficeBack')), mobile: p.mobile, email: p.email
          }
          if (sigDirty && pad) payload.signatureDataUrl = pad.toDataURL('image/png')
          try { await api('/api/credentials/cards', payload); flash('Staff ID draft saved.'); load() }
          catch (err) { flash(err.message, true) }
        })
        container.querySelector('#cred-card-issue')?.addEventListener('click', async () => {
          if (!confirm('Issue this Staff ID as ACTIVE?')) return
          const f = container.querySelector('#cred-card-form')
          try {
            await api(`/api/credentials/cards/${encodeURIComponent(card.id)}/issue`, {
              issueDate: f.issueDate.value || data.todayIst, expiryDate: f.expiryDate.value
            })
            flash('Staff ID issued as ACTIVE.'); load()
          } catch (err) { flash(err.message, true) }
        })
        container.querySelector('#cred-card-renew')?.addEventListener('click', async () => {
          try {
            const r = await api('/api/credentials/cards', { ...card, asNew: true, parentId: card.id, fullName: card.full_name, roleTitle: card.role_title, staffId: card.staff_id })
            selectedCardId = r.id; flash('New renewal draft version created.'); load()
          } catch (err) { flash(err.message, true) }
        })
        container.querySelector('#cred-card-revoke')?.addEventListener('click', async () => {
          const reason = prompt('Reason for immediate revocation:')
          if (!reason) return
          await api(`/api/credentials/cards/${encodeURIComponent(card.id)}/revoke`, { reason })
          flash('Staff ID revoked immediately.'); load()
        })
        container.querySelector('#cred-dl-front')?.addEventListener('click', () => cf?.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${card.staff_id}-front.png`; a.click() }))
        container.querySelector('#cred-dl-back')?.addEventListener('click', () => cb?.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `${card.staff_id}-back.png`; a.click() }))
        container.querySelector('#cred-print-card')?.addEventListener('click', () => {
          const w = window.open('', '_blank')
          if (!w) return
          w.document.write(`<!doctype html><html><head><title>Print Staff ID</title><style>body{margin:0;padding:12mm;display:flex;gap:8mm;justify-content:center}img{width:54mm;height:85.6mm;border:0.2mm solid #ccc}@media print{@page{size:A4;margin:10mm}}</style></head><body><img src="${cf.toDataURL('image/png')}"><img src="${cb.toDataURL('image/png')}" onload="window.print()"></body></html>`)
          w.document.close()
        })
      }

      if (subTab === 'privacy') {
        container.querySelector('#cred-priv-form')?.addEventListener('submit', async e => {
          e.preventDefault()
          const fd = new FormData(e.target)
          await api('/api/credentials/profile', {
            privacyShowMobile: Boolean(fd.get('privacyShowMobile')),
            privacyShowEmail: Boolean(fd.get('privacyShowEmail')),
            privacyShowOffice: Boolean(fd.get('privacyShowOffice')),
            privacyShowAchievements: Boolean(fd.get('privacyShowAchievements')),
            defaultExpiryMonths: Number(fd.get('defaultExpiryMonths') || 24)
          })
          flash('Privacy settings saved.'); load()
        })
      }

      if (redactingDoc) {
        const rc = container.querySelector('#red-canvas')
        const ctx = rc.getContext('2d')
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => {
          rc.width = Math.min(1200, img.width)
          rc.height = Math.round((rc.width / img.width) * img.height)
          const drawRed = (solidForce = false) => {
            ctx.drawImage(img, 0, 0, rc.width, rc.height)
            for (const r of regions) {
              if (!solidForce && blurPreview) {
                ctx.save(); ctx.fillStyle = 'rgba(7,28,52,0.58)'; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.restore()
              } else {
                ctx.fillStyle = '#000000'; ctx.fillRect(r.x, r.y, r.w, r.h)
              }
            }
          }
          drawRed()
          let st = null
          rc.onmousedown = ev => { const b = rc.getBoundingClientRect(); st = { x: (ev.clientX - b.left) * (rc.width / b.width), y: (ev.clientY - b.top) * (rc.height / b.height) } }
          rc.onmouseup = ev => {
            if (!st) return
            const b = rc.getBoundingClientRect()
            const ex = (ev.clientX - b.left) * (rc.width / b.width)
            const ey = (ev.clientY - b.top) * (rc.height / b.height)
            regions.push({ x: Math.min(st.x, ex), y: Math.min(st.y, ey), w: Math.abs(ex - st.x), h: Math.abs(ey - st.y) })
            st = null; drawRed()
          }
          container.querySelector('#red-blur-tog').onchange = e => { blurPreview = e.target.checked; drawRed() }
          container.querySelector('#red-undo').onclick = () => { regions.pop(); drawRed() }
          container.querySelector('#red-clear').onclick = () => { regions = []; drawRed() }
          container.querySelector('#red-save').onclick = async () => {
            drawRed(true) // ALWAYS export permanent solid black flattened PNG!
            const dataUrl = rc.toDataURL('image/png')
            await api(`/api/credentials/docs/${encodeURIComponent(redactingDoc.id)}/redact`, { redactedDataUrl: dataUrl, regions })
            flash('Flattened solid-redacted PNG saved (no metadata/text layer).')
            redactingDoc = null; load()
          }
        }
        img.src = redactingDoc.originalUrl
        container.querySelector('#red-close').onclick = () => { redactingDoc = null; render() }
      }
    }

    load()
  }

  window.TE_CREDENTIALS = { mountCredentials, renderCardFace }
})()
