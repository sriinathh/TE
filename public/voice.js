// =====================================================================
// Echo Voice — Multilingual Audio News Assistant & Sticky Mini Player
// Supports: Telugu (te-IN), English (en-IN), Hindi (hi-IN)
// Features: Play/Pause/Resume/Stop, Prev/Next paragraph highlight,
// -10s / +10s step, Progress slider, Volume, Voice selector,
// Speed 0.5x-2x, Sleep timer, Resume last position, Read selected text,
// Read headline/summary, Continuous playback, Playlist, Voice search,
// Play tracking (/api/audio/play).
// =====================================================================
(function () {
  const synth = window.speechSynthesis || null
  const state = {
    queue: [],
    currentArticle: null,
    paragraphs: [],
    pIdx: 0,
    lang: 'en-IN',
    rate: 1,
    volume: 1,
    voiceName: '',
    playing: false,
    paused: false,
    continuous: localStorage.teEvCont !== '0',
    sleepTimerId: null,
    playlist: JSON.parse(localStorage.teAudioPlaylist || '[]')
  }

  function populateVoices() {
    const sel = document.getElementById('ev-voice')
    if (!sel) return
    const voices = synth ? (synth.getVoices() || []) : []
    const prefix = state.lang.slice(0, 2).toLowerCase()
    const langLabel = prefix === 'te' ? 'తెలుగు' : prefix === 'hi' ? 'हिन्दी' : 'English'
    // STRICTLY match requested language — NEVER show Microsoft David (en-US) for Telugu or Hindi!
    const filtered = voices.filter(v => v.lang.toLowerCase().startsWith(prefix))
    const opts = [
      `<option value="cloud" ${state.voiceName === 'cloud' || (!filtered.length && !state.voiceName) ? 'selected' : ''}>Echo Cloud Voice (${langLabel})</option>`,
      ...filtered.slice(0, 30).map(v =>
        `<option value="${v.name}" ${v.name === state.voiceName ? 'selected' : ''}>${v.name.slice(0, 26)} (${v.lang})</option>`
      )
    ]
    sel.innerHTML = opts.join('')
    if (!filtered.length) state.voiceName = 'cloud'
    else if (state.voiceName && state.voiceName !== 'cloud' && !filtered.some(v => v.name === state.voiceName)) {
      state.voiceName = ''
    }
  }
  if (synth && typeof synth.onvoiceschanged !== 'undefined') {
    synth.onvoiceschanged = populateVoices
  }

  function saveResume() {
    if (!state.currentArticle) return
    try {
      localStorage.teEvResume = JSON.stringify({
        articleId: state.currentArticle.id,
        title: (document.getElementById('ev-title')?.textContent || '').slice(0, 80),
        pIdx: state.pIdx,
        lang: state.lang,
        at: Date.now()
      })
    } catch {}
  }

  function setPlayerOpenClass(isOpen) {
    document.body.classList.toggle('ev-player-open', !!isOpen)
  }

  function ensurePlayerDom() {
    if (document.getElementById('echo-voice-bar')) return
    const bar = document.createElement('div')
    bar.id = 'echo-voice-bar'
    bar.className = 'ev-bar hidden no-print'
    bar.innerHTML = `
      <div class="ev-top">
        <div class="ev-top-meta">
          <span class="ev-badge">ECHO VOICE</span>
          <strong id="ev-title">Ready to listen</strong>
        </div>
        <button type="button" id="ev-close" class="ev-x-btn" title="Close Player" aria-label="Close Echo Voice">×</button>
      </div>
      <div id="ev-meta" class="ev-status">Select any article to listen</div>
      <div id="ev-spoken-preview" class="ev-preview hidden"></div>
      <div class="ev-scrub-row">
        <input type="range" id="ev-progress" min="0" max="1" value="0" aria-label="Reading progress">
      </div>
      <div class="ev-transport">
        <button type="button" id="ev-rew" class="ev-pill-btn" title="Rewind sentence">−10s</button>
        <button type="button" id="ev-prev" class="ev-circle-btn" title="Previous paragraph" aria-label="Previous">⏮</button>
        <button type="button" id="ev-playpause" class="ev-play" title="Play / Pause" aria-label="Play or Pause">▶</button>
        <button type="button" id="ev-next" class="ev-circle-btn" title="Next paragraph" aria-label="Next">⏭</button>
        <button type="button" id="ev-fwd" class="ev-pill-btn" title="Forward sentence">+10s</button>
        <button type="button" id="ev-stop" class="ev-circle-btn" title="Stop" aria-label="Stop">■</button>
      </div>
      <div class="ev-lang-seg" role="group" aria-label="Narration language">
        <button type="button" data-ev-lang="en-IN" class="active">English</button>
        <button type="button" data-ev-lang="te-IN">తెలుగు</button>
        <button type="button" data-ev-lang="hi-IN">हिन्दी</button>
      </div>
      <select id="ev-lang" class="hidden" aria-hidden="true">
        <option value="en-IN" selected>English</option>
        <option value="te-IN">తెలుగు</option>
        <option value="hi-IN">हिन्दी</option>
      </select>
      <div class="ev-options">
        <select id="ev-voice" class="ev-opt-sel" aria-label="Voice Selection"><option value="">Auto Voice</option></select>
        <select id="ev-speed" class="ev-opt-sel" aria-label="Playback Speed">
          ${[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(r => `<option value="${r}" ${r === 1 ? 'selected' : ''}>${r}x</option>`).join('')}
        </select>
        <select id="ev-sleep" class="ev-opt-sel" aria-label="Sleep Timer" title="Sleep timer">
          <option value="0">Timer</option>
          <option value="5">5m</option>
          <option value="15">15m</option>
          <option value="30">30m</option>
        </select>
        <button type="button" id="ev-sel" class="ev-opt-pill" title="Read highlighted text">Read Selected</button>
        <button type="button" id="ev-cont" class="ev-opt-pill ${state.continuous ? 'active' : ''}" title="Toggle continuous playback">${state.continuous ? 'Auto-Next' : 'Single'}</button>
        <label class="ev-vol-wrap" title="Volume">
          <span>🔊</span>
          <input type="range" id="ev-vol" min="0" max="1" step="0.1" value="1" aria-label="Volume">
        </label>
      </div>`
    document.body.appendChild(bar)

    const syncLangPills = code => {
      document.getElementById('ev-lang').value = code
      bar.querySelectorAll('[data-ev-lang]').forEach(b => b.classList.toggle('active', b.dataset.evLang === code))
    }

    bar.querySelectorAll('[data-ev-lang]').forEach(btn => {
      btn.onclick = () => {
        const code = btn.dataset.evLang
        state.lang = code
        syncLangPills(code)
        populateVoices()
        if (state.currentArticle) playArticle(state.currentArticle, code)
        else if (state.paragraphs.length) readInLanguage(state.paragraphs.join(' '), code, document.getElementById('ev-title').textContent)
      }
    })

    document.getElementById('ev-prev').onclick = () => stepParagraph(-1)
    document.getElementById('ev-next').onclick = () => stepParagraph(1)
    document.getElementById('ev-rew').onclick = () => stepParagraph(-1)
    document.getElementById('ev-fwd').onclick = () => stepParagraph(1)
    document.getElementById('ev-stop').onclick = stop
    document.getElementById('ev-close').onclick = () => { stop(); bar.classList.add('hidden'); setPlayerOpenClass(false) }
    document.getElementById('ev-progress').oninput = e => {
      state.pIdx = Math.max(0, Math.min(state.paragraphs.length - 1, Number(e.target.value)))
      speakParagraph()
    }
    document.getElementById('ev-playpause').onclick = () => {
      if (state.playing && !state.paused) {
        if (cloudAudio && !cloudAudio.paused) { try { cloudAudio.pause() } catch {} }
        if (synth) { try { synth.pause() } catch {} }
        state.paused = true
        updateBtn()
      } else if (state.paused) {
        state.paused = false
        if (usingCloud && cloudAudio) {
          cloudAudio.play().catch(() => speakParagraph())
        } else if (synth) {
          try { synth.resume() } catch {}
        }
        updateBtn()
      } else {
        if (state.pIdx >= state.paragraphs.length) state.pIdx = 0
        speakParagraph()
      }
    }
    document.getElementById('ev-lang').onchange = e => {
      state.lang = e.target.value
      syncLangPills(state.lang)
      populateVoices()
      if (state.currentArticle) playArticle(state.currentArticle, state.lang)
    }
    document.getElementById('ev-voice').onchange = e => {
      state.voiceName = e.target.value
      if (state.playing) speakParagraph()
    }
    document.getElementById('ev-speed').onchange = e => {
      state.rate = Number(e.target.value)
      if (cloudAudio) cloudAudio.playbackRate = state.rate
      if (state.playing && !usingCloud) speakParagraph()
    }
    document.getElementById('ev-vol').oninput = e => {
      state.volume = Number(e.target.value)
      if (cloudAudio) cloudAudio.volume = state.volume
      if (state.playing && !usingCloud) speakParagraph()
    }
    document.getElementById('ev-sleep').onchange = e => {
      if (state.sleepTimerId) { clearTimeout(state.sleepTimerId); state.sleepTimerId = null }
      if (sleepCountdownTimer) { clearInterval(sleepCountdownTimer); sleepCountdownTimer = null }
      const mins = Number(e.target.value)
      if (mins > 0) {
        sleepEndAt = Date.now() + mins * 60_000
        state.sleepTimerId = setTimeout(() => {
          stop()
          if (sleepCountdownTimer) { clearInterval(sleepCountdownTimer); sleepCountdownTimer = null }
          setMeta(`Sleep timer stopped playback (${mins}m)`)
          e.target.value = '0'
        }, mins * 60_000)
        sleepCountdownTimer = setInterval(() => {
          const left = Math.max(0, Math.round((sleepEndAt - Date.now()) / 1000))
          const m = Math.floor(left / 60), s = String(left % 60).padStart(2, '0')
          if (state.playing) setMeta(`Part ${state.pIdx + 1}/${state.paragraphs.length} • Sleep ${m}:${s}`)
        }, 1000)
      }
    }
    document.getElementById('ev-sel').onclick = () => {
      const sel = String(window.getSelection?.() || '').trim()
      if (!sel) {
        setMeta('Highlight any news text on the page first, then tap Read Selected.')
        return
      }
      const detected = /[\u0C00-\u0C7F]/.test(sel) ? 'te-IN' : /[\u0900-\u097F]/.test(sel) ? 'hi-IN' : state.lang
      syncLangPills(detected)
      readCustomText(sel, 'Selected Text', detected)
    }
    document.getElementById('ev-voice').onfocus = populateVoices
    document.getElementById('ev-cont').onclick = e => {
      state.continuous = !state.continuous
      localStorage.teEvCont = state.continuous ? '1' : '0'
      e.currentTarget.textContent = state.continuous ? 'Auto-Next' : 'Single'
      e.currentTarget.classList.toggle('active', state.continuous)
    }
    populateVoices()
  }

  function updateBtn() {
    const b = document.getElementById('ev-playpause')
    if (b) b.textContent = (state.playing && !state.paused) ? '❚❚' : '▶'
  }

  function clearHighlight() {
    document.querySelectorAll('.ev-reading-active').forEach(el => el.classList.remove('ev-reading-active'))
  }

  let speakDelayTimer = null
  let sleepCountdownTimer = null
  let sleepEndAt = 0
  let cloudAudio = null
  let usingCloud = false

  function stopCloudAudio() {
    if (cloudAudio) {
      try { cloudAudio.onended = null; cloudAudio.onerror = null; cloudAudio.pause(); cloudAudio.removeAttribute('src'); cloudAudio.load() } catch {}
    }
    usingCloud = false
  }

  function playViaCloudTts(text, langKey) {
    stopCloudAudio()
    if (!cloudAudio) cloudAudio = new Audio()
    usingCloud = true
    const src = `/api/tts?lang=${encodeURIComponent(langKey)}&text=${encodeURIComponent(text.slice(0, 210))}`
    const lbl = langKey === 'te' ? 'తెలుగు' : langKey === 'hi' ? 'हिन्दी' : 'English'
    setMeta(`Part ${state.pIdx + 1}/${state.paragraphs.length} • Echo Cloud (${lbl})`)
    cloudAudio.src = src
    cloudAudio.playbackRate = state.rate || 1
    cloudAudio.volume = state.volume ?? 1
    cloudAudio.onended = () => {
      if (!state.playing || state.paused) return
      state.pIdx += 1
      saveResume()
      speakParagraph()
    }
    cloudAudio.onerror = () => {
      if (!state.playing) return
      setMeta(`Audio unavailable for ${lbl} — check internet or server connection.`)
      state.playing = false
      updateBtn()
    }
    cloudAudio.play().catch(err => {
      if (!state.playing) return
      setMeta(err?.name === 'NotAllowedError' ? 'Tap ▶ Play to enable audio.' : `Cloud voice error (${lbl})`)
      state.playing = false
      updateBtn()
    })
  }

  function setMeta(txt) {
    const meta = document.getElementById('ev-meta')
    if (meta) meta.textContent = txt
  }

  function highlightActiveParagraph() {
    clearHighlight()
    requestAnimationFrame(() => {
      const ps = document.querySelectorAll('.article-body p')
      const target = ps[Math.max(0, state.pIdx - 1)]
      if (target) {
        target.classList.add('ev-reading-active')
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    })
  }

  function cleanTextForSpeech(raw) {
    return String(raw || '')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[*_#`~>]+/g, ' ')
      .replace(/^[•\-–—]+\s*/gm, '')
      .replace(/\s+/g, ' ')
      .trim()
  }

  function pickBestVoice(voices, langCode) {
    if (!voices || !voices.length) return null
    const langLower = String(langCode || 'en-IN').toLowerCase()
    const prefix = langLower.slice(0, 2)
    if (state.voiceName) {
      const exact = voices.find(v => v.name === state.voiceName)
      if (exact) return exact
    }
    const candidates = voices.filter(v => v.lang.toLowerCase().startsWith(prefix))
    if (!candidates.length) return null
    const score = v => {
      const n = (v.name || '').toLowerCase()
      const l = (v.lang || '').toLowerCase()
      let s = 0
      if (l === langLower) s += 30
      if (/natural|neural|online/.test(n)) s += 25
      if (/google/.test(n)) s += 18
      if (/microsoft/.test(n)) s += 14
      if (/swara|neerja|mohan|shruti|madhur|kalpana|heera|ravi|prabhat|samantha|aria/.test(n)) s += 10
      if (v.localService) s += 2
      return s
    }
    return [...candidates].sort((a, b) => score(b) - score(a))[0]
  }

  function splitNaturalChunks(text, maxLen = 220) {
    const clean = cleanTextForSpeech(text)
    if (!clean) return []
    const sents = clean.split(/(?<=[.!?।])\s+/).map(s => s.trim()).filter(Boolean)
    const chunks = []
    let buf = ''
    for (const s of sents) {
      if ((buf + ' ' + s).trim().length <= maxLen) {
        buf = (buf ? buf + ' ' : '') + s
      } else {
        if (buf) chunks.push(buf)
        if (s.length <= maxLen) buf = s
        else {
          for (let i = 0; i < s.length; i += maxLen) chunks.push(s.slice(i, i + maxLen))
          buf = ''
        }
      }
    }
    if (buf) chunks.push(buf)
    return chunks
  }

  function speakParagraph() {
    if (speakDelayTimer) { clearTimeout(speakDelayTimer); speakDelayTimer = null }
    const rawText = state.paragraphs[state.pIdx]
    const text = cleanTextForSpeech(rawText)
    if (!text) {
      if (rawText !== undefined && state.pIdx + 1 < state.paragraphs.length) {
        state.pIdx += 1
        return speakParagraph()
      }
      stopCloudAudio()
      state.playing = false
      clearHighlight()
      updateBtn()
      setMeta('Finished playback')
      if (state.onDoneCb) { const fn = state.onDoneCb; state.onDoneCb = null; fn() }
      if (state.continuous && state.queue.length) {
        playArticle(state.queue.shift(), state.lang)
      }
      return
    }
    state.playing = true
    state.paused = false
    updateBtn()
    const prog = document.getElementById('ev-progress')
    if (prog) { prog.max = Math.max(1, state.paragraphs.length - 1); prog.value = state.pIdx }
    const langKey = state.lang.startsWith('te') ? 'te' : state.lang.startsWith('hi') ? 'hi' : 'en'
    const nativeVoices = synth ? (synth.getVoices() || []).filter(v => v.lang.toLowerCase().startsWith(langKey)) : []
    const chosen = (state.voiceName !== 'cloud' && nativeVoices.length) ? pickBestVoice(nativeVoices, state.lang) : null
    const useCloud = !chosen || state.voiceName === 'cloud' || langKey === 'te' || langKey === 'hi' && !nativeVoices.length

    const prevEl = document.getElementById('ev-spoken-preview')
    if (prevEl) {
      prevEl.textContent = text.slice(0, 220) + (text.length > 220 ? '…' : '')
      prevEl.classList.remove('hidden')
    }
    const bar = document.getElementById('echo-voice-bar')
    if (bar) {
      bar.querySelectorAll('[data-ev-lang]').forEach(b => b.classList.toggle('active', b.dataset.evLang === state.lang))
    }
    setPlayerOpenClass(true)
    highlightActiveParagraph()
    saveResume()

    if (synth) { try { synth.cancel() } catch {} }
    stopCloudAudio()

    // Use Echo Cloud MP3 TTS when no native Telugu/Hindi voice is installed (fixes silent Windows playback!)
    if (useCloud && (state.voiceName === 'cloud' || !chosen)) {
      playViaCloudTts(text, langKey)
      return
    }

    setMeta(`Part ${state.pIdx + 1}/${state.paragraphs.length} • ${chosen.name.slice(0, 18)}`)
    // Non-blocking async cancel+speak eliminates Chrome's 2-3s synchronous click stall!
    speakDelayTimer = setTimeout(() => {
      if (!state.playing || state.paused) return
      const u = new SpeechSynthesisUtterance(text)
      u.lang = state.lang
      u.rate = state.rate
      u.volume = state.volume
      u.voice = chosen
      u.onend = () => {
        if (!state.playing) return
        state.pIdx += 1
        saveResume()
        speakParagraph()
      }
      u.onerror = e => {
        if (!state.playing || e?.error === 'canceled' || e?.error === 'interrupted') return
        // Automatic fallback to Echo Cloud TTS if OS voice fails!
        playViaCloudTts(text, langKey)
      }
      try { synth.speak(u) } catch { playViaCloudTts(text, langKey) }
    }, 65)
  }

  function stepParagraph(delta) {
    state.pIdx = Math.max(0, Math.min(state.paragraphs.length - 1, state.pIdx + delta))
    speakParagraph()
  }

  function stop() {
    if (speakDelayTimer) { clearTimeout(speakDelayTimer); speakDelayTimer = null }
    if (synth) { try { synth.cancel() } catch {} }
    stopCloudAudio()
    state.playing = false
    state.paused = false
    clearHighlight()
    updateBtn()
  }

  function readCustomText(text, label = 'Audio Clip', langCode = state.lang, onDone = null) {
    ensurePlayerDom()
    state.lang = langCode
    state.paragraphs = splitNaturalChunks(text, 220)
    state.pIdx = 0
    state.queue = []
    state.onDoneCb = onDone
    if (!state.paragraphs.length) return
    document.getElementById('echo-voice-bar').classList.remove('hidden')
    setPlayerOpenClass(true)
    document.getElementById('ev-title').textContent = label
    document.getElementById('ev-lang').value = langCode
    document.getElementById('echo-voice-bar').querySelectorAll('[data-ev-lang]').forEach(b => b.classList.toggle('active', b.dataset.evLang === langCode))
    populateVoices()
    fetch('/api/audio/play', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ articleId: 'assistant', lang: langCode.slice(0, 2), mode: 'selection' })
    }).catch(() => {})
    speakParagraph()
  }

  function matchesScript(text, langKey) {
    const s = String(text || '').trim()
    if (!s) return false
    if (langKey === 'te') return /[\u0C00-\u0C7F]/.test(s)
    if (langKey === 'hi') return /[\u0900-\u097F]/.test(s)
    return /[A-Za-z]/.test(s)
  }

  async function translateForVoice(opts) {
    const targetLang = opts.langKey
    try {
      const r = await fetch('/api/public/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleId: opts.articleId || '',
          title: opts.title || '',
          text: opts.text || '',
          targetLang
        })
      })
      return await r.json()
    } catch {
      return { ok: false, error: 'Translation service unreachable.' }
    }
  }

  async function playArticle(article, langCode = 'en-IN', queueRest = [], mode = 'article', startIdx = 0) {
    ensurePlayerDom()
    state.currentArticle = article
    state.lang = langCode
    if (queueRest.length) state.queue = [...queueRest]
    const key = langCode.startsWith('te') ? 'te' : langCode.startsWith('hi') ? 'hi' : 'en'
    const langLabel = key === 'te' ? 'తెలుగు' : key === 'hi' ? 'हिन्दी' : 'English'
    let title = article[key]?.[0] || ''
    let body = article[key]?.[1] || ''
    let statusPrefix = ''

    document.getElementById('echo-voice-bar').classList.remove('hidden')
    setPlayerOpenClass(true)
    document.getElementById('ev-lang').value = langCode
    document.getElementById('echo-voice-bar').querySelectorAll('[data-ev-lang]').forEach(b => b.classList.toggle('active', b.dataset.evLang === langCode))
    populateVoices()

    // If stored version is missing or NOT in the requested script, translate via backend first!
    if (!matchesScript(title || body, key)) {
      const meta = document.getElementById('ev-meta')
      if (meta) meta.textContent = `Translating to ${langLabel}…`
      document.getElementById('ev-title').textContent = `Translating (${langLabel})…`
      const tr = await translateForVoice({
        articleId: article.id || article.slug,
        title: article.en?.[0] || article.te?.[0] || article.hi?.[0] || '',
        text: article.en?.[1] || article.te?.[1] || article.hi?.[1] || '',
        langKey: key
      })
      if (tr && tr.ok && matchesScript(tr.title || tr.body, key)) {
        title = tr.title || title
        body = tr.body || body
        statusPrefix = tr.machineTranslated ? 'Translated • ' : ''
      } else {
        // Honest fallback: pick whichever approved script IS actually present so voice matches text!
        const fallbackKey = matchesScript(article.en?.[0] || article.en?.[1], 'en') ? 'en'
          : matchesScript(article.te?.[0] || article.te?.[1], 'te') ? 'te' : 'hi'
        title = article[fallbackKey]?.[0] || 'News Bulletin'
        body = article[fallbackKey]?.[1] || ''
        state.lang = fallbackKey === 'te' ? 'te-IN' : fallbackKey === 'hi' ? 'hi-IN' : 'en-IN'
        document.getElementById('ev-lang').value = state.lang
        statusPrefix = `Original (${fallbackKey.toUpperCase()}) • Add AI key for ${langLabel} • `
      }
    }

    if (mode === 'headline') {
      state.paragraphs = [title]
    } else if (mode === 'summary') {
      state.paragraphs = splitNaturalChunks(body, 220).slice(0, 2)
      if (title) state.paragraphs.unshift(title)
    } else {
      state.paragraphs = [title, ...splitNaturalChunks(body, 220)]
    }
    state.pIdx = Math.min(startIdx, Math.max(0, state.paragraphs.length - 1))
    document.getElementById('ev-title').textContent = (title || 'News Bulletin').slice(0, 64)
    const meta = document.getElementById('ev-meta')
    if (meta && statusPrefix) meta.textContent = `${statusPrefix}${state.lang}`
    fetch('/api/audio/play', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ articleId: article.id, lang: key, mode })
    }).catch(() => {})
    speakParagraph()
  }

  async function readInLanguage(text, langCode = 'en-IN', label = 'Echo Voice', onDone = null) {
    ensurePlayerDom()
    const key = langCode.startsWith('te') ? 'te' : langCode.startsWith('hi') ? 'hi' : 'en'
    const langLabel = key === 'te' ? 'తెలుగు' : key === 'hi' ? 'हिन्दी' : 'English'
    let speakText = String(text || '').trim()
    let useLang = langCode
    if (!matchesScript(speakText, key)) {
      document.getElementById('echo-voice-bar').classList.remove('hidden')
      document.getElementById('ev-title').textContent = `Translating (${langLabel})…`
      const tr = await translateForVoice({ text: speakText, langKey: key })
      if (tr && tr.ok && matchesScript(tr.body || tr.title, key)) {
        speakText = `${tr.title ? tr.title + '. ' : ''}${tr.body || ''}`.trim()
      } else {
        useLang = /[\u0C00-\u0C7F]/.test(speakText) ? 'te-IN' : /[\u0900-\u097F]/.test(speakText) ? 'hi-IN' : 'en-IN'
      }
    }
    readCustomText(speakText, label, useLang, onDone)
  }

  function getResume() {
    try { return JSON.parse(localStorage.teEvResume || 'null') } catch { return null }
  }

  function togglePlaylist(article) {
    const id = article.id
    if (state.playlist.includes(id)) state.playlist = state.playlist.filter(x => x !== id)
    else state.playlist.push(id)
    localStorage.teAudioPlaylist = JSON.stringify(state.playlist)
    return state.playlist.includes(id)
  }

  function startVoiceSearch(onQuery) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) return alert('Voice search requires Chrome, Edge, or Android browser.')
    const rec = new SR()
    rec.lang = document.documentElement.lang === 'te' ? 'te-IN' : document.documentElement.lang === 'hi' ? 'hi-IN' : 'en-IN'
    rec.onresult = ev => onQuery(ev.results[0][0].transcript)
    rec.start()
  }

  window.ECHO_VOICE = {
    playArticle, readCustomText, readInLanguage, stop, togglePlaylist, startVoiceSearch, getResume,
    cleanTextForSpeech, matchesScript,
    isSpeaking: () => state.playing && !state.paused,
    getPlaylist: () => state.playlist
  }
})()
