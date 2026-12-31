// =====================================================================
// Telangana Echo — Floating Bottom-Right Echo AI Assistant (Mistral + NLP)
// Compact pill -> expandable right-side assistant drawer
// Features: Select any news / current article / highlighted text / digest,
// EN / TE / HI responses, Voice Mic commands, One-tap Listen on any answer
// or news story, Selection-to-AI & Selection-to-Voice floating tooltip.
// =====================================================================
(function () {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  const langToCode = l => l === 'te' ? 'te-IN' : l === 'hi' ? 'hi-IN' : 'en-IN'

  const ui = {
    open: false,
    lang: localStorage.teAiLang || localStorage.teLang || 'en',
    providerLabel: 'Echo AI',
    mistralLive: false,
    articles: [],
    selectedId: 'digest',
    customText: '',
    messages: [],
    busy: false
  }

  function currentPageArticleSlug() {
    const m = location.pathname.match(/^\/(?:news|te\/news|hi\/news)\/([^/]+)/)
    return m ? decodeURIComponent(m[1]) : ''
  }

  async function refreshStatusAndArticles() {
    try {
      const [st, art] = await Promise.all([
        fetch('/api/public/ai-status').then(r => r.json()),
        fetch('/api/v1/articles?limit=25').then(r => r.json())
      ])
      ui.mistralLive = !!st.mistralConfigured
      ui.providerLabel = st.label || 'Echo AI'
      ui.articles = Array.isArray(art.items) ? art.items : []
      const slug = currentPageArticleSlug()
      if (slug && !ui.customText) {
        const hit = ui.articles.find(a => a.slug === slug || a.id === slug)
        if (hit) ui.selectedId = hit.id
      }
      renderBadge()
      renderArticleSelect()
    } catch {}
  }

  function articleTitle(a) {
    if (!a) return ''
    if (ui.lang === 'te') return a.te_title || a.en_title || a.hi_title
    if (ui.lang === 'hi') return a.hi_title || a.en_title || a.te_title
    return a.en_title || a.te_title || a.hi_title
  }

  // Signature custom Echo AI emblem (neural soundwave + pulse SVG)
  const ECHO_AI_SVG = `<svg class="eai-svg" viewBox="0 0 28 28" width="22" height="22" aria-hidden="true">
    <circle cx="14" cy="14" r="12" fill="none" stroke="currentColor" stroke-width="1.6" opacity="0.45"/>
    <path d="M7.5 14v0M10.8 10.5v7M14 7v14M17.2 10.5v7M20.5 14v0" stroke="#FDE047" stroke-width="2.2" stroke-linecap="round"/>
    <circle cx="21" cy="7" r="2.2" fill="#FFFFFF"/>
  </svg>`

  function mount() {
    if (document.getElementById('echo-ai-fab')) return

    // 1. Sleek compact launcher pill (collapsible: can hide to edge & reopen anytime)
    const fabWrap = document.createElement('div')
    fabWrap.id = 'echo-ai-fab-wrap'
    fabWrap.className = 'eai-fab-wrap no-print' + (localStorage.teAiHidden === '1' ? ' is-hidden' : '')

    const fab = document.createElement('button')
    fab.type = 'button'
    fab.id = 'echo-ai-fab'
    fab.className = 'eai-fab no-print'
    fab.setAttribute('aria-label', 'Open Echo AI Assistant')
    fab.innerHTML = `${ECHO_AI_SVG}<span class="eai-fab-label">Echo AI</span>`
    fab.onclick = () => toggle(true)

    const hideBtn = document.createElement('button')
    hideBtn.type = 'button'
    hideBtn.id = 'echo-ai-hide'
    hideBtn.className = 'eai-fab-hide'
    hideBtn.title = 'Hide Echo AI button'
    hideBtn.setAttribute('aria-label', 'Hide Echo AI button')
    hideBtn.innerHTML = '›'
    hideBtn.onclick = e => {
      e.stopPropagation()
      fabWrap.classList.add('is-hidden')
      localStorage.teAiHidden = '1'
    }

    const revealBtn = document.createElement('button')
    revealBtn.type = 'button'
    revealBtn.id = 'echo-ai-reveal'
    revealBtn.className = 'eai-fab-reveal no-print'
    revealBtn.title = 'Show Echo AI'
    revealBtn.setAttribute('aria-label', 'Show Echo AI button')
    revealBtn.innerHTML = '‹ AI'
    revealBtn.onclick = () => {
      fabWrap.classList.remove('is-hidden')
      localStorage.teAiHidden = '0'
    }

    fabWrap.appendChild(fab)
    fabWrap.appendChild(hideBtn)
    document.body.appendChild(fabWrap)
    document.body.appendChild(revealBtn)

    // 2. Right-side Assistant Drawer
    const panel = document.createElement('aside')
    panel.id = 'echo-ai-panel'
    panel.className = 'eai-panel hidden no-print'
    panel.setAttribute('aria-label', 'Echo AI News Assistant')
    panel.innerHTML = `
      <header class="eai-head">
        <div class="eai-head-l">
          <span class="eai-logo">${ECHO_AI_SVG}</span>
          <div>
            <strong>Echo AI</strong>
            <small id="eai-badge">Mistral &amp; NLP Assistant</small>
          </div>
        </div>
        <div class="row-tight">
          <select id="eai-lang" class="eai-lang" aria-label="AI Language">
            <option value="en">EN</option>
            <option value="te">తెలుగు</option>
            <option value="hi">हिन्दी</option>
          </select>
          <button type="button" id="eai-close" class="eai-icon-btn" aria-label="Close AI Assistant">×</button>
        </div>
      </header>

      <div class="eai-context">
        <label for="eai-source" class="eai-label">Selected News</label>
        <div class="eai-src-row">
          <select id="eai-source" class="eai-select"></select>
          <button type="button" id="eai-listen-src" class="eai-listen-pill" title="Listen to selected news">
            <span class="ms">volume_up</span> Listen
          </button>
        </div>
        <div id="eai-custom-banner" class="eai-custom hidden">
          <span id="eai-custom-preview"></span>
          <button type="button" id="eai-custom-clear" title="Clear highlighted text">×</button>
        </div>
      </div>

      <div class="eai-chips">
        <button type="button" data-eai-mode="summarize"><span class="ms">summarize</span> Summarize</button>
        <button type="button" data-eai-mode="explain"><span class="ms">lightbulb</span> Explain</button>
        <button type="button" data-eai-mode="facts"><span class="ms">fact_check</span> Key Facts</button>
        <button type="button" data-eai-mode="translate"><span class="ms">translate</span> Translate</button>
        <button type="button" data-eai-mode="related"><span class="ms">article</span> Related</button>
      </div>

      <div id="eai-log" class="eai-log"></div>

      <form id="eai-form" class="eai-form">
        <button type="button" id="eai-mic" class="eai-mic" title="Speak your question (TE / HI / EN)">
          <span class="ms">mic</span>
        </button>
        <input id="eai-input" type="text" placeholder="Ask anything about this news…" autocomplete="off">
        <button type="submit" id="eai-send" class="eai-send" title="Send">
          <span class="ms">send</span>
        </button>
      </form>
    `
    document.body.appendChild(panel)

    // 3. Compact Floating Tooltip when reader highlights any text on page
    const selBar = document.createElement('div')
    selBar.id = 'te-sel-tools'
    selBar.className = 'te-sel-tools hidden no-print'
    selBar.innerHTML = `
      <button type="button" id="te-sel-ask"><span class="ms">auto_awesome</span> Ask AI</button>
      <button type="button" id="te-sel-listen"><span class="ms">volume_up</span> Listen</button>
    `
    document.body.appendChild(selBar)

    // Bindings
    document.getElementById('eai-close').onclick = () => toggle(false)
    const langSel = document.getElementById('eai-lang')
    langSel.value = ['en', 'te', 'hi'].includes(ui.lang) ? ui.lang : 'en'
    langSel.onchange = e => {
      ui.lang = e.target.value
      localStorage.teAiLang = ui.lang
      renderArticleSelect()
    }
    document.getElementById('eai-source').onchange = e => {
      ui.selectedId = e.target.value
      ui.customText = ''
      renderCustomBanner()
    }
    document.getElementById('eai-custom-clear').onclick = () => {
      ui.customText = ''
      renderCustomBanner()
    }
    document.getElementById('eai-listen-src').onclick = listenToSelectedSource
    panel.querySelectorAll('[data-eai-mode]').forEach(btn => {
      btn.onclick = () => ask(btn.dataset.eaiMode, '')
    })
    document.getElementById('eai-form').onsubmit = e => {
      e.preventDefault()
      const inp = document.getElementById('eai-input')
      const q = inp.value.trim()
      if (!q) return
      inp.value = ''
      handleNaturalQuery(q)
    }
    document.getElementById('eai-mic').onclick = startVoiceCommand

    // Text-selection floating bar
    let lastSelected = ''
    const checkSelection = () => {
      const sel = window.getSelection?.()
      const txt = String(sel || '').trim()
      if (txt.length < 12 || panel.contains(sel?.anchorNode)) {
        selBar.classList.add('hidden')
        return
      }
      lastSelected = txt.slice(0, 4000)
      try {
        const range = sel.getRangeAt(0)
        const rect = range.getBoundingClientRect()
        const top = Math.max(10, rect.top - 44)
        const left = Math.min(window.innerWidth - 190, Math.max(10, rect.left + rect.width / 2 - 86))
        selBar.style.top = `${top}px`
        selBar.style.left = `${left}px`
        selBar.classList.remove('hidden')
      } catch {
        selBar.classList.add('hidden')
      }
    }
    document.addEventListener('mouseup', () => setTimeout(checkSelection, 20))
    document.addEventListener('touchend', () => setTimeout(checkSelection, 120))
    document.addEventListener('mousedown', e => {
      if (!selBar.contains(e.target)) selBar.classList.add('hidden')
    })

    document.getElementById('te-sel-listen').onclick = () => {
      selBar.classList.add('hidden')
      if (!lastSelected) return
      const detected = /[\u0C00-\u0C7F]/.test(lastSelected) ? 'te-IN' : /[\u0900-\u097F]/.test(lastSelected) ? 'hi-IN' : langToCode(ui.lang)
      window.ECHO_VOICE?.readInLanguage(lastSelected, detected, 'Selected News')
    }
    document.getElementById('te-sel-ask').onclick = () => {
      selBar.classList.add('hidden')
      if (!lastSelected) return
      ui.customText = lastSelected
      if (/[\u0C00-\u0C7F]/.test(lastSelected)) { ui.lang = 'te'; langSel.value = 'te' }
      else if (/[\u0900-\u097F]/.test(lastSelected)) { ui.lang = 'hi'; langSel.value = 'hi' }
      toggle(true)
      renderCustomBanner()
      ask('summarize', '')
    }

    // Welcome message
    ui.messages = [{
      role: 'ai',
      label: 'Echo AI',
      text: ui.lang === 'te'
        ? 'నమస్కారం! ఏదైనా వార్తను ఎంచుకోండి లేదా టెక్స్ట్ హైలైట్ చేయండి — సారాంశం, వివరణ, అనువాదం లేదా స్పష్టమైన వాయిస్‌లో వినవచ్చు.'
        : ui.lang === 'hi'
          ? 'नमस्ते! कोई भी समाचार चुनें या टेक्स्ट हाइलाइट करें — सारांश, सरल व्याख्या, अनुवाद और साफ़ आवाज़ में सुनने के लिए तैयार हूँ।'
          : 'Welcome! Select any news story or highlight text on the page. I can summarize, explain, translate, find related reports, and read answers aloud clearly in English, Telugu, or Hindi.'
    }]
    renderMessages()
    refreshStatusAndArticles()
  }

  function toggle(show) {
    ui.open = show
    const panel = document.getElementById('echo-ai-panel')
    const fab = document.getElementById('echo-ai-fab')
    if (!panel || !fab) return
    panel.classList.toggle('hidden', !show)
    fab.classList.toggle('hidden', show)
    if (show) {
      const slug = currentPageArticleSlug()
      if (slug && !ui.customText) {
        const hit = ui.articles.find(a => a.slug === slug || a.id === slug)
        if (hit) ui.selectedId = hit.id
      }
      refreshStatusAndArticles()
    }
  }

  function renderBadge() {
    const b = document.getElementById('eai-badge')
    if (!b) return
    b.textContent = ui.mistralLive ? `${ui.providerLabel} • Live` : `${ui.providerLabel} • TE/HI/EN`
  }

  function renderArticleSelect() {
    const sel = document.getElementById('eai-source')
    if (!sel) return
    const digestLbl = ui.lang === 'te' ? 'నేటి ముఖ్య వార్తలు (Digest)' : ui.lang === 'hi' ? 'आज की प्रमुख ख़बरें (Digest)' : "Today's Top News (Digest)"
    sel.innerHTML = `<option value="digest" ${ui.selectedId === 'digest' ? 'selected' : ''}>${esc(digestLbl)}</option>` +
      ui.articles.map(a => `<option value="${esc(a.id)}" ${ui.selectedId === a.id ? 'selected' : ''}>${esc((articleTitle(a) || '').slice(0, 58))} (${esc(a.district)})</option>`).join('')
  }

  function renderCustomBanner() {
    const ban = document.getElementById('eai-custom-banner')
    const prev = document.getElementById('eai-custom-preview')
    if (!ban || !prev) return
    if (!ui.customText) { ban.classList.add('hidden'); return }
    prev.textContent = `Selected: "${ui.customText.slice(0, 82)}${ui.customText.length > 82 ? '…' : ''}"`
    ban.classList.remove('hidden')
  }

  function renderMessages() {
    const log = document.getElementById('eai-log')
    if (!log) return
    log.innerHTML = ui.messages.map((m, i) => {
      if (m.role === 'user') {
        return `<div class="eai-msg eai-user">${esc(m.text)}</div>`
      }
      const rel = Array.isArray(m.related) && m.related.length
        ? `<div class="eai-related">${m.related.map(r => `<a href="/news/${esc(r.slug)}" data-eai-go="/news/${esc(r.slug)}">→ ${esc((m.lang === 'te' && r.teTitle) ? r.teTitle : (m.lang === 'hi' && r.hiTitle) ? r.hiTitle : r.title)}</a>`).join('')}</div>`
        : ''
      return `
        <div class="eai-msg eai-ai">
          <div class="eai-msg-top">
            <span class="eai-chip-tag">${esc(m.label || 'Echo AI')}</span>
            <button type="button" class="eai-speak-btn" data-eai-speak="${i}" title="Listen in clear voice">
              <span class="ms">volume_up</span> Listen
            </button>
          </div>
          <div class="eai-msg-text">${esc(m.text).replace(/\n/g, '<br>')}</div>
          ${rel}
        </div>`
    }).join('') + (ui.busy ? `<div class="eai-msg eai-ai eai-thinking">Thinking…</div>` : '')

    log.querySelectorAll('[data-eai-speak]').forEach(btn => {
      btn.onclick = () => {
        const msg = ui.messages[Number(btn.dataset.eaiSpeak)]
        if (!msg) return
        if (window.ECHO_VOICE?.isSpeaking() && btn.dataset.active === '1') {
          window.ECHO_VOICE.stop()
          btn.dataset.active = '0'
          btn.innerHTML = `<span class="ms">volume_up</span> Listen`
          return
        }
        const detected = /[\u0C00-\u0C7F]/.test(msg.text) ? 'te-IN' : /[\u0900-\u097F]/.test(msg.text) ? 'hi-IN' : langToCode(msg.lang || ui.lang)
        btn.dataset.active = '1'
        btn.innerHTML = `<span class="ms">stop</span> Stop`
        window.ECHO_VOICE?.readCustomText(msg.text, 'Echo AI Voice', detected, () => {
          btn.dataset.active = '0'
          btn.innerHTML = `<span class="ms">volume_up</span> Listen`
        })
      }
    })
    log.querySelectorAll('[data-eai-go]').forEach(a => {
      a.onclick = e => {
        e.preventDefault()
        history.pushState({}, '', a.dataset.eaiGo)
        window.dispatchEvent(new PopStateEvent('popstate'))
      }
    })
    log.scrollTop = log.scrollHeight
  }

  function handleNaturalQuery(q) {
    const low = q.toLowerCase()
    if (/telugu|తెలుగు/.test(low)) { ui.lang = 'te'; document.getElementById('eai-lang').value = 'te' }
    else if (/hindi|हिन्दी|हिंदी/.test(low)) { ui.lang = 'hi'; document.getElementById('eai-lang').value = 'hi' }
    if (/^(listen|read aloud|play|చదవండి|వినండి|सुनाओ|पढ़ो)/.test(low) || /read this|listen to this|చదువు|सुनाओ/.test(low)) {
      ui.messages.push({ role: 'user', text: q })
      renderMessages()
      listenToSelectedSource()
      return
    }
    if (/summari|brief|digest|సారాంశం|सारांश/.test(low)) return ask('summarize', q)
    if (/explain|simple|వివరించ|सरल/.test(low)) return ask('explain', q)
    if (/translat|అనువద|अनुवाद/.test(low)) return ask('translate', q)
    if (/fact|number|stat|district|గణాంక|तथ्य/.test(low)) return ask('facts', q)
    if (/related|similar|సంబంధిత|संबंधित/.test(low)) return ask('related', q)
    return ask('ask', q)
  }

  async function ask(mode, question) {
    if (ui.busy) return
    const labels = {
      summarize: ui.lang === 'te' ? 'సారాంశం చెప్పండి' : ui.lang === 'hi' ? 'सारांश दें' : 'Summarize this news',
      explain: ui.lang === 'te' ? 'సులభంగా వివరించండి' : ui.lang === 'hi' ? 'सरल भाषा में समझाएँ' : 'Explain simply',
      facts: ui.lang === 'te' ? 'ముఖ్య వాస్తవాలు' : ui.lang === 'hi' ? 'मुख्य तथ्य' : 'Extract key facts',
      translate: ui.lang === 'te' ? 'తెలుగులోకి అనువదించండి' : ui.lang === 'hi' ? 'हिंदी में अनुवाद करें' : 'Translate to English',
      related: ui.lang === 'te' ? 'సంబంధిత వార్తలు' : ui.lang === 'hi' ? 'संबंधित समाचार' : 'Find related news'
    }
    ui.messages.push({ role: 'user', text: question || labels[mode] || mode })
    ui.busy = true
    renderMessages()

    try {
      const r = await fetch('/api/public/ai-assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: ui.selectedId === 'digest' && mode === 'summarize' ? 'digest' : mode,
          question,
          lang: ui.lang,
          articleId: ui.customText ? '' : ui.selectedId,
          customText: ui.customText
        })
      })
      const d = await r.json()
      if (!r.ok) {
        ui.messages.push({ role: 'ai', label: 'Notice', text: d.error || 'Could not process right now.', lang: ui.lang })
      } else {
        ui.messages.push({
          role: 'ai',
          label: d.providerNote ? `${d.label || ui.providerLabel} • ${d.providerNote}` : (d.label || ui.providerLabel),
          text: d.answer || 'No response generated.',
          related: d.related || [],
          lang: d.lang || ui.lang
        })
      }
    } catch {
      ui.messages.push({ role: 'ai', label: 'Offline', text: 'Could not reach Telangana Echo AI service right now.', lang: ui.lang })
    } finally {
      ui.busy = false
      renderMessages()
    }
  }

  async function listenToSelectedSource() {
    const code = langToCode(ui.lang)
    if (ui.customText) {
      return window.ECHO_VOICE?.readInLanguage(ui.customText, code, 'Selected News')
    }
    if (ui.selectedId === 'digest') {
      const digestTxt = ui.articles.slice(0, 8).map((a, i) => `${i + 1}. ${articleTitle(a)} (${a.district}).`).join(' ')
      return window.ECHO_VOICE?.readInLanguage(digestTxt || 'No headlines available.', code, "Today's Top News")
    }
    try {
      const r = await fetch('/api/bootstrap')
      const b = await r.json()
      const art = (b.posts || []).find(p => p.id === ui.selectedId || p.slug === ui.selectedId)
      if (art) {
        return window.ECHO_VOICE?.playArticle(art, code, (b.posts || []).filter(p => p.id !== art.id).slice(0, 5))
      }
      const hit = ui.articles.find(a => a.id === ui.selectedId)
      if (hit) window.ECHO_VOICE?.readInLanguage(articleTitle(hit), code, 'Telangana Echo')
    } catch {
      const hit = ui.articles.find(a => a.id === ui.selectedId)
      if (hit) window.ECHO_VOICE?.readInLanguage(articleTitle(hit), code, 'Telangana Echo')
    }
  }

  function startVoiceCommand() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return alert('Voice input requires Chrome, Edge, or Android browser.')
    const micBtn = document.getElementById('eai-mic')
    const rec = new SR()
    rec.lang = langToCode(ui.lang)
    micBtn?.classList.add('recording')
    rec.onresult = ev => {
      const spoken = ev.results?.[0]?.[0]?.transcript || ''
      if (spoken) handleNaturalQuery(spoken)
    }
    rec.onend = () => micBtn?.classList.remove('recording')
    rec.onerror = () => micBtn?.classList.remove('recording')
    rec.start()
  }

  window.ECHO_AI = { open: () => toggle(true), close: () => toggle(false), ask, listenToSelectedSource }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount)
  else mount()
})()
