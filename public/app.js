// =====================================================================
// Telangana Echo Media — Public Frontend Application
// Multilingual (EN / TE / HI), SPA Router, Live TV, e-Paper, Reader,
// Poster Studio, Citizen Desk, Real-time SSE
// =====================================================================
(function () {
  const $ = id => document.getElementById(id)
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

  const I = {
    home: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
    search: '<svg class="ico" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    bell: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    paper: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M4 21h16V3H8a4 4 0 0 0-4 4v14z"/><path d="M8 3v18M11 7h6M11 11h6M11 15h5"/></svg>',
    tv: '<svg class="ico ico-sm" viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="m8 2 4 4 4-4"/><polygon points="10 11 15 14 10 17 10 11"/></svg>',
    live: '<svg class="ico ico-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2.2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>',
    pin: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M12 21s7-6 7-12a7 7 0 1 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.3"/></svg>',
    menu: '<svg class="ico" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    more: '<svg class="ico" viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg>',
    sun: '<svg class="ico ico-sm" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>',
    moon: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/></svg>',
    bookmark: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4V3z"/></svg>',
    volume: '<svg class="ico ico-sm" viewBox="0 0 24 24"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
    print: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    share: '<svg class="ico ico-sm" viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4"/></svg>',
    clock: '<svg class="ico ico-xs" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    flag: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>',
    shield: '<svg class="ico ico-sm" viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>',
    mic: '<svg class="ico ico-sm" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/></svg>',
    mail: '<svg class="ico ico-sm" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
    play: '<svg class="ico ico-sm ico-fill" viewBox="0 0 24 24"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    arrowR: '<svg class="ico ico-xs" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    yt: '<svg class="ico ico-sm ico-fill" viewBox="0 0 24 24"><path d="M23 7.1a3 3 0 0 0-2.1-2.1C19 4.5 12 4.5 12 4.5s-7 0-8.9.5A3 3 0 0 0 1 7.1 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.9A3 3 0 0 0 3.1 19c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 23.5 12a31 31 0 0 0-.5-4.9zM9.7 15.2V8.8l5.8 3.2-5.8 3.2z"/></svg>',
    fb: '<svg class="ico ico-sm ico-fill" viewBox="0 0 24 24"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12z"/></svg>',
    ig: '<svg class="ico ico-sm" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg>',
    x: '<svg class="ico ico-xs ico-fill" viewBox="0 0 24 24"><path d="M18.2 2h3.4l-7.4 8.5L23 22h-6.8l-5.3-7-6.1 7H1.4l7.9-9L1 2h7l4.8 6.4L18.2 2zm-1.2 18h1.9L7.1 3.9H5L17 20z"/></svg>',
    wa: '<svg class="ico ico-sm ico-fill" viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.1c-.2.6-1.3 1.2-1.8 1.3-.5.1-1 .1-1.7-.1a14 14 0 0 1-5.6-4.9c-.8-1.1-1.3-2.3-1.3-3.4s.6-1.7 1-2.1c.3-.3.6-.3.9-.3h.6c.2 0 .5 0 .7.5l1 2.4c.1.2.1.4 0 .6l-.5.6-.3.4c-.1.1-.3.3-.1.6a8 8 0 0 0 3.7 3.2c.3.1.5.1.7-.1l.8-.9c.2-.2.4-.2.7-.1l2.2 1c.3.1.5.2.5.4s0 .9-.3 1.5z"/></svg>',
    tg: '<svg class="ico ico-sm ico-fill" viewBox="0 0 24 24"><path d="M21.9 4.3 2.7 11.7c-.8.3-.8 1.4 0 1.7l4.7 1.5 1.8 5.4c.2.7 1.1.9 1.6.4l2.7-2.6 4.8 3.5c.6.4 1.5.1 1.7-.6l3-15.4c.2-.9-.6-1.7-1.1-1.3zM8.5 14.3l9.7-6.1-7.4 7.7-.4 3.4-1.9-5z"/></svg>'
  }

  const state = {
    data: null,
    lang: localStorage.teLang || 'en',
    theme: localStorage.teTheme || 'light',
    district: localStorage.teDistrict || 'All',
    route: { page: 'home', param: '' },
    font: Number(localStorage.teFont || 18),
    bookmarks: JSON.parse(localStorage.teBookmarks || '[]'),
    votes: JSON.parse(localStorage.teVotes || '{}'),
    tickerIdx: 0,
    tickerPaused: false,
    sideTab: 'trending',
    liveTab: 'live',
    epaperTab: 'reader',
    epaperId: null,
    epaperPage: 1,
    epaperZoom: 1,
    weather: null,
    notifications: [],
    hasUnreadNotif: false,
    comments: []
  }

  const vid = localStorage.teVid || (localStorage.teVid = 'v-' + Math.random().toString(36).slice(2, 10))
  const dict = () => window.TE_I18N[state.lang] || window.TE_I18N.en
  const t = (key, fallback) => dict()[key] || fallback || key

  const THEMES = [
    ['light', 'Classic Navy', '#071B38'],
    ['saffron', 'Deccan Saffron', '#C2410C'],
    ['sepia', 'Heritage Paper', '#8B4513'],
    ['emerald', 'Emerald Gold', '#064E3B'],
    ['royal', 'Royal Indigo', '#312E81']
  ]
  let deferredInstallPrompt = null
  window.addEventListener('beforeinstallprompt', e => {
    // Do not call preventDefault() so Chrome never logs "Banner not shown" warning
    deferredInstallPrompt = e
  })
  window.addEventListener('appinstalled', () => { deferredInstallPrompt = null })

  function applyThemeAndLang() {
    document.documentElement.dataset.theme = state.theme
    document.documentElement.lang = state.lang
    document.documentElement.style.setProperty('--reader-size', state.font + 'px')
    // Only apply custom DB colors on the default light/dark themes so palette themes shine cleanly
    const s = state.data?.settings
    if (state.theme === 'light' || state.theme === 'dark') {
      if (s?.primaryColor && /^#[0-9a-f]{6}$/i.test(s.primaryColor)) {
        document.documentElement.style.setProperty('--navy', s.primaryColor)
      }
      if (s?.breakingColor && /^#[0-9a-f]{6}$/i.test(s.breakingColor)) {
        document.documentElement.style.setProperty('--red', s.breakingColor)
      }
    } else {
      document.documentElement.style.removeProperty('--navy')
      document.documentElement.style.removeProperty('--red')
    }
  }

  function buildNotifications() {
    const items = []
    const d = state.data
    if (!d) return items
    const s = d.settings
    if (s.liveStatus === 'live') {
      items.push({ type: 'live', badge: 'LIVE NOW', title: s.liveTitle || 'TE LIVE Broadcast', sub: `${s.liveLocation || 'Hyderabad'} • ${s.liveReporter || 'TE NEWS'}`, url: '/live', ts: Date.now(), img: '0' })
    }
    ;(d.broadcastUpdates || []).slice(0, 4).forEach(u => {
      items.push({ type: 'live', badge: u.is_breaking ? 'LIVE BREAKING' : 'LIVE UPDATE', title: state.lang === 'te' ? (u.text_te || u.text_en) : u.text_en, sub: `${u.location || 'Hyderabad'} • ${u.reporter || 'TE NEWS'}`, url: '/live', ts: u.created_at || Date.now(), img: '0' })
    })
    ;(d.ePapers || []).slice(0, 2).forEach(ep => {
      items.push({ type: 'epaper', badge: 'e-PAPER', title: `${ep.titleTe || 'తెలంగాణ ఎకో'} — ${ep.date}`, sub: `${ep.district} Edition • ${ep.articleIds?.length || 0} stories`, url: '/epaper', ts: ep.updatedAt || ep.createdAt || Date.now(), img: '2' })
    })
    ;(d.posts || []).filter(p => p.breaking).slice(0, 8).forEach(p => {
      items.push({ type: 'breaking', badge: 'BREAKING', title: artTitle(p), sub: `${catLabel(p.catSlug)} • ${distLabel(p.district)}`, url: artUrl(p), ts: p.createdAt || 0, img: p.img })
    })
    ;(d.posts || []).slice(0, 10).forEach(p => {
      if (!p.breaking) {
        items.push({ type: 'published', badge: 'PUBLISHED', title: artTitle(p), sub: `${catLabel(p.catSlug)} • ${distLabel(p.district)}`, url: artUrl(p), ts: p.createdAt || 0, img: p.img })
      }
    })
    return items.sort((a, b) => (b.ts || 0) - (a.ts || 0))
  }

  function unreadNotifCount() {
    const seenAt = Number(localStorage.teNotifSeenAt || 0)
    return buildNotifications().filter(n => (n.ts || 0) > seenAt).length
  }

  function renderThemeSwatches() {
    return `<div class="theme-swatches" role="group" aria-label="Color themes">${THEMES.map(([id, label, color]) => `<button type="button" class="theme-swatch ${state.theme === id ? 'active' : ''}" data-set-theme="${id}" title="${label}" aria-label="${label}" style="background:${color}"></button>`).join('')}</div>`
  }

  function toast(msg) {
    const c = $('toasts')
    if (!c) return
    const el = document.createElement('div')
    el.className = 'toast'
    el.textContent = msg
    c.appendChild(el)
    setTimeout(() => el.remove(), 3400)
  }

  function catLabel(slug) {
    const c = state.data?.categories?.find(x => x.slug === slug)
    if (!c) return slug || 'News'
    return state.lang === 'te' ? c.name_te : state.lang === 'hi' ? c.name_hi : c.name_en
  }

  function distLabel(nameEn) {
    if (!nameEn || nameEn === 'All') return t('allTelangana')
    const d = state.data?.districts?.find(x => x.name_en === nameEn || x.slug === nameEn)
    if (!d) return nameEn
    return state.lang === 'te' ? d.name_te : state.lang === 'hi' ? d.name_hi : d.name_en
  }

  function artTitle(p) {
    return (p[state.lang]?.[0] || p.en?.[0] || p.te?.[0] || p.hi?.[0] || 'Untitled')
  }
  function artSub(p) {
    return (state.lang === 'te' ? p.teSub : state.lang === 'hi' ? p.hiSub : p.enSub) || p.enSub || ''
  }
  function artBody(p) {
    return (p[state.lang]?.[1] || p.en?.[1] || p.te?.[1] || p.hi?.[1] || '')
  }
  function excerpt(p, len = 140) {
    const txt = (artSub(p) || artBody(p)).replace(/\s+/g, ' ').trim()
    return txt.length > len ? txt.slice(0, len).trim() + '…' : txt
  }
  function artUrl(p) {
    const prefix = state.lang === 'te' ? '/te/news/' : state.lang === 'hi' ? '/hi/news/' : '/news/'
    return prefix + encodeURIComponent(p.slug || p.id)
  }
  function fmtIstTime(ms) {
    try {
      return new Date(ms).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true })
    } catch { return '' }
  }
  function fmtIstShortDate(ms) {
    try {
      return new Date(ms).toLocaleDateString(state.lang === 'en' ? 'en-IN' : state.lang + '-IN', { timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric' })
    } catch { return '' }
  }
  function fmtIstFull(ms) {
    try {
      return new Date(ms).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true
      }) + ' IST'
    } catch { return '' }
  }

  function mediaEl(p, cls = '') {
    const img = String(p?.img ?? '0')
    if (/^\d$/.test(img)) {
      const idx = Number(img)
      const x = (idx % 2) * 100
      const y = idx > 1 ? 100 : 0
      return `<span class="photo-sprite ${cls}" style="background-position:${x}% ${y}%" role="img" aria-label="${esc(artTitle(p))}"></span>`
    }
    return `<img class="${cls}" src="${esc(img)}" alt="${esc(artTitle(p))}" loading="lazy">`
  }

  function ytEmbedUrl(raw) {
    if (!raw) return ''
    const m = String(raw).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|live\/|shorts\/))([A-Za-z0-9_-]{6,})/)
    if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0`
    if (/youtube(?:-nocookie)?\.com\/embed\//.test(raw)) return raw
    return ''
  }

  function filteredPosts() {
    if (!state.data) return []
    return state.data.posts.filter(p => state.district === 'All' || p.district === state.district)
  }

  // Router
  function parsePath(pathname) {
    const p = (pathname || '/').replace(/\/+$/, '') || '/'
    if (p === '/') return { page: 'home', param: '' }
    if (p === '/live') return { page: 'live', param: '' }
    if (p === '/epaper') return { page: 'epaper', param: '' }
    if (p === '/districts') return { page: 'districts', param: '' }
    if (p === '/submit' || p === '/submit-news') return { page: 'submit', param: '' }
    if (p === '/citizen' || p === '/public-issues') return { page: 'citizen', param: '' }
    if (p === '/hyperlocal') return { page: 'hyperlocal', param: '' }
    const locM = p.match(/^\/location\/([^/]+)$/)
    if (locM) return { page: 'hyperlocal', param: decodeURIComponent(locM[1]) }
    if (p === '/listen' || p.startsWith('/listen/')) return { page: 'listen', param: p.split('/')[2] || 'latest' }
    if (p === '/account' || p === '/my-feed') return { page: 'account', param: '' }
    if (p === '/radio' || p === '/audio-news') return { page: 'radio', param: '' }
    if (p === '/fact-check') return { page: 'static', param: 'fact-check-policy' }
    if (p === '/track-complaint') return { page: 'track', param: '' }
    if (p === '/search') return { page: 'search', param: '' }
    if (p === '/archive') return { page: 'archive', param: '' }
    if (p === '/poster') return { page: 'poster', param: '' }
    const authM = p.match(/^\/author\/([^/]+)$/)
    if (authM) return { page: 'author', param: decodeURIComponent(authM[1]) }
    const jobM = p.match(/^\/careers\/([^/]+)$/)
    if (jobM) return { page: 'job', param: decodeURIComponent(jobM[1]) }
    const catM = p.match(/^\/category\/([^/]+)$/)
    if (catM) return { page: 'category', param: decodeURIComponent(catM[1]) }
    const pageM = p.match(/^\/page\/([^/]+)$/)
    if (pageM) return { page: 'static', param: decodeURIComponent(pageM[1]) }
    const artM = p.match(/^\/(?:news|te\/news|hi\/news)\/([^/]+)$/)
    if (artM) return { page: 'article', param: decodeURIComponent(artM[1]) }
    return { page: 'home', param: '' }
  }

  function navigate(path, push = true) {
    if (push) history.pushState({}, '', path)
    state.route = parsePath(path)
    if (['static', 'author', 'job', 'track'].includes(state.route.page) && window.TE_PAGES) {
      window.TE_PAGES.loadOrg(true).then(() => {
        if (state.route.page === 'author') {
          fetch(`/api/author/${encodeURIComponent(state.route.param)}`).then(r => r.json()).then(d => { state.authorData = d; render() }).catch(() => render())
        } else if (state.route.page === 'job') {
          fetch(`/api/jobs/${encodeURIComponent(state.route.param)}`).then(r => r.json()).then(d => { state.jobData = d; render() }).catch(() => render())
        } else render()
      }).catch(() => render())
    }
    if (state.route.page === 'article') {
      const post = state.data?.posts?.find(x => x.slug === state.route.param || x.id === state.route.param)
      if (post) {
        fetch('/api/view', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: post.id, vid }) }).catch(() => {})
        post.views = (post.views || 0) + 1
        loadComments(post.id)
        document.title = `${artTitle(post)} — Telangana Echo`
      }
    } else {
      document.title = state.data?.settings?.seoTitle || 'Telangana Echo'
    }
    if (state.route.page === 'live') {
      $('live-float')?.classList.add('hidden')
    }
    render()
    requestAnimationFrame(() => window.scrollTo(0, 0))
  }

  async function loadComments(articleId) {
    try {
      const r = await fetch(`/api/comments?articleId=${encodeURIComponent(articleId)}`)
      if (r.ok) {
        state.comments = await r.json()
        const box = $('comments-list')
        if (box) box.innerHTML = renderCommentsList()
      }
    } catch {}
  }

  // Header & Footer
  function renderHeader() {
    const s = state.data.settings
    const navCats = state.data.categories.filter(c => c.show_in_nav).slice(0, 10)
    const isLive = s.liveStatus === 'live'
    const nowStr = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true
    }) + ' IST'

    const breakingPool = state.data.posts.filter(p => p.breaking)
    const tickerPool = breakingPool.length ? breakingPool : state.data.posts.slice(0, 6)
    const tickItem = tickerPool[state.tickerIdx % Math.max(1, tickerPool.length)]

    return `
    <div class="util-bar">
      <div class="container util-inner">
        <div class="lang-switcher" role="group" aria-label="Language selector">
          <button type="button" class="${state.lang === 'en' ? 'active' : ''}" data-lang="en">English</button>
          <span class="lang-sep">|</span>
          <button type="button" class="${state.lang === 'te' ? 'active' : ''}" data-lang="te">తెలుగు</button>
          <span class="lang-sep">|</span>
          <button type="button" class="${state.lang === 'hi' ? 'active' : ''}" data-lang="hi">हिन्दी</button>
        </div>
        <div class="util-right">
          <span class="util-date hide-md mono" id="ist-clock">${esc(nowStr)}</span>
          <span class="util-divider hide-md"></span>
          <a href="/epaper" class="util-epaper" data-nav="/epaper">${I.paper}<span>${esc(t('epaper'))}</span></a>
          <span class="util-divider hide-xs"></span>
          <div class="social-strip hide-xs" aria-label="Social media channels">
            ${s.youtubeUrl ? `<a class="soc-yt" href="${esc(s.youtubeUrl)}" target="_blank" rel="noopener" aria-label="YouTube">${I.yt}</a>` : ''}
            ${s.facebookUrl ? `<a class="soc-fb" href="${esc(s.facebookUrl)}" target="_blank" rel="noopener" aria-label="Facebook">${I.fb}</a>` : ''}
            ${s.instagramUrl ? `<a class="soc-ig" href="${esc(s.instagramUrl)}" target="_blank" rel="noopener" aria-label="Instagram">${I.ig}</a>` : ''}
            ${s.xUrl ? `<a class="soc-x" href="${esc(s.xUrl)}" target="_blank" rel="noopener" aria-label="X">${I.x}</a>` : ''}
            ${s.whatsappChannelUrl ? `<a class="soc-wa" href="${esc(s.whatsappChannelUrl)}" target="_blank" rel="noopener" aria-label="WhatsApp Channel">${I.wa}</a>` : ''}
            ${s.telegramUrl ? `<a class="soc-tg" href="${esc(s.telegramUrl)}" target="_blank" rel="noopener" aria-label="Telegram">${I.tg}</a>` : ''}
          </div>
          <span class="util-divider hide-xs"></span>
          <div class="hide-xs">${renderThemeSwatches()}</div>
          <button type="button" class="notif-btn" id="btn-theme" title="${esc(state.theme === 'dark' ? t('lightMode') : t('darkMode'))}" aria-label="Toggle dark mode">
            ${state.theme === 'dark' ? I.sun : I.moon}
          </button>
          <button type="button" class="notif-btn" id="btn-notif" title="${esc(t('notifications'))}" aria-label="Notifications">
            ${I.bell}${(() => { const n = unreadNotifCount(); return n > 0 ? `<span class="notif-count-badge">${Math.min(9, n)}${n > 9 ? '+' : ''}</span>` : '' })()}
          </button>
        </div>
      </div>
    </div>

    <header class="masthead-wrap">
      <div class="container masthead">
        <button type="button" class="mobile-menu-trigger" id="btn-open-drawer" aria-label="Open menu">${I.menu}</button>
        <a href="/" data-nav="/" class="brand-btn" aria-label="Telangana Echo Home">
          <img src="/logo.svg" alt="TE" class="brand-logo-box" width="52" height="52">
          <div class="brand-wordmark">
            <span class="brand-title">${esc(state.lang === 'te' ? s.newspaperName : s.siteName)}</span>
            <span class="brand-sub-divider hide-md"></span>
            <span class="brand-tagline hide-md">${esc(t('tagline'))}<span class="brand-tagline-te">${esc(state.lang === 'te' ? s.taglineEn : s.taglineTe)}</span></span>
          </div>
        </a>
        <div class="masthead-skyline hide-md" aria-hidden="true">
          <img src="/assets/hyderabad-skyline.svg" alt="">
        </div>
        <div class="masthead-actions">
          <a href="/live" data-nav="/live" class="watch-live-btn ${isLive ? 'is-live' : ''}">
            ${I.live}<span class="wl-text">${esc(t('watchLive'))}</span>
          </a>
        </div>
      </div>
    </header>

    <div class="primary-nav-wrap">
      <nav class="container primary-nav" aria-label="Primary navigation">
        <div class="nav-scroll-shell">
          <button type="button" class="nav-scroll-btn hide-xs" id="nav-scroll-left" aria-label="Scroll left">‹</button>
          <div class="nav-links" id="primary-nav-links">
            <a href="/" data-nav="/" class="${state.route.page === 'home' ? 'active' : ''}" aria-label="${esc(t('home'))}">${I.home}</a>
            <span class="nav-sep"></span>
            ${navCats.map(c => {
              const label = state.lang === 'te' ? c.name_te : state.lang === 'hi' ? c.name_hi : c.name_en
              const active = state.route.page === 'category' && state.route.param === c.slug
              return `<a href="/category/${esc(c.slug)}" data-nav="/category/${esc(c.slug)}" class="${active ? 'active' : ''}">${esc(label)}</a>`
            }).join('')}
            <a href="/districts" data-nav="/districts" class="${state.route.page === 'districts' ? 'active' : ''}">${esc(t('districts'))}</a>
            <a href="/live" data-nav="/live" class="${state.route.page === 'live' ? 'active' : ''}">${esc(t('liveTv'))}</a>
            <a href="/epaper" data-nav="/epaper" class="${state.route.page === 'epaper' ? 'active' : ''}">${esc(t('epaper'))}</a>
            <a href="/radio" data-nav="/radio" class="${state.route.page === 'radio' ? 'active' : ''}">TE Radio</a>
            <a href="/submit" data-nav="/submit" class="${state.route.page === 'submit' ? 'active' : ''}">${esc(t('submitNews'))}</a>
          </div>
          <button type="button" class="nav-scroll-btn hide-xs" id="nav-scroll-right" aria-label="Scroll right">›</button>
        </div>
        <div class="nav-right">
          <button type="button" class="district-pill-btn hide-xs" id="btn-district-picker">${I.pin}<span>${esc(distLabel(state.district))}</span></button>
          <span class="nav-sep"></span>
          <button type="button" class="nav-icon-btn" id="btn-search" aria-label="${esc(t('search'))}">${I.search}</button>
        </div>
      </nav>
    </div>

    ${s.breakingTickerEnabled !== false && tickItem && state.route.page === 'home' ? `
      <div class="container ticker-bar">
        <div class="ticker-inner">
          <span class="ticker-ribbon">${esc(t('breakingNews'))}</span>
          <div class="ticker-track">
            <a href="${esc(artUrl(tickItem))}" data-nav="${esc(artUrl(tickItem))}" class="ticker-item-btn">${esc(artTitle(tickItem))}</a>
          </div>
          <div class="ticker-controls">
            <button type="button" class="ticker-ctrl-btn" id="tick-prev" aria-label="Previous">‹</button>
            <button type="button" class="ticker-ctrl-btn" id="tick-pause" aria-label="${state.tickerPaused ? t('play') : t('pause')}">${state.tickerPaused ? '▶' : '❚❚'}</button>
            <button type="button" class="ticker-ctrl-btn" id="tick-next" aria-label="Next">›</button>
          </div>
        </div>
      </div>
    ` : ''}
    `
  }

  function renderFooter() {
    const s = state.data.settings
    return `
    <footer class="site-footer">
      <div class="footer-top-accent"></div>
      <div class="container" style="padding-top:26px">
        <div class="footer-status-bar">
          <div class="row wrap" style="gap:16px">
            <span><span class="footer-status-dot ${s.liveStatus === 'live' ? 'live' : ''}"></span><strong>${esc(s.liveBrand)}:</strong> ${s.liveStatus === 'live' ? 'LIVE NOW' : 'Standby / Offline'}</span>
            <span><strong>e-Paper:</strong> ${esc(state.data.ePapers?.[0]?.date || 'Today')} (${esc(s.newspaperName)})</span>
            <span><strong>Readers online:</strong> ${state.data.liveReaders || 0}</span>
          </div>
          <div class="row wrap" style="gap:10px">
            ${renderThemeSwatches()}
            <button type="button" class="btn btn-sm" style="background:rgba(255,255,255,.12);color:#fff" id="btn-install-pwa">${I.paper} Install App</button>
          </div>
        </div>
      </div>
      <div class="container footer-grid" style="padding-top:10px">
        <div class="footer-col footer-brand-card">
          <div class="row">
            <img src="/logo.svg" alt="TE" width="46" height="46" style="border-radius:6px;box-shadow:0 4px 14px rgba(229,9,20,0.35)">
            <div>
              <strong style="color:#fff;font-family:var(--font-serif);font-size:22px;display:block;line-height:1.1">${esc(s.siteName)}</strong>
              <small style="color:#94A3B8;font-family:'Noto Sans Telugu',sans-serif;font-size:12px">${esc(s.newspaperName)} • ${esc(s.companyName)}</small>
            </div>
          </div>
          <p class="footer-brand-desc">${esc(s.taglineTe)} — ${esc(t('tagline'))}</p>
          <div class="footer-contact-list">
            ${s.contactEmail ? `<a href="mailto:${esc(s.contactEmail)}">${I.mail}<span>${esc(s.contactEmail)}</span></a>` : ''}
            ${s.newsEmail ? `<a href="mailto:${esc(s.newsEmail)}">${I.mail}<span>${esc(t('submitNews'))} · ${esc(s.newsEmail)}</span></a>` : ''}
          </div>
          <div class="footer-social-row" aria-label="Social Channels">
            ${s.youtubeUrl ? `<a class="soc-yt" href="${esc(s.youtubeUrl)}" target="_blank" rel="noopener" aria-label="YouTube" title="YouTube">${I.yt}</a>` : ''}
            ${s.facebookUrl ? `<a class="soc-fb" href="${esc(s.facebookUrl)}" target="_blank" rel="noopener" aria-label="Facebook" title="Facebook">${I.fb}</a>` : ''}
            ${s.instagramUrl ? `<a class="soc-ig" href="${esc(s.instagramUrl)}" target="_blank" rel="noopener" aria-label="Instagram" title="Instagram">${I.ig}</a>` : ''}
            ${s.xUrl ? `<a class="soc-x" href="${esc(s.xUrl)}" target="_blank" rel="noopener" aria-label="X" title="X">${I.x}</a>` : ''}
            ${s.whatsappChannelUrl ? `<a class="soc-wa" href="${esc(s.whatsappChannelUrl)}" target="_blank" rel="noopener" aria-label="WhatsApp" title="WhatsApp Channel">${I.wa}</a>` : ''}
            ${s.telegramUrl ? `<a class="soc-tg" href="${esc(s.telegramUrl)}" target="_blank" rel="noopener" aria-label="Telegram" title="Telegram">${I.tg}</a>` : ''}
          </div>
        </div>
        <div class="footer-col">
          <h4>Sections</h4>
          <div class="footer-links">
            <a href="/live" data-nav="/live">${esc(t('liveTv'))} (${esc(s.liveBrand)})</a>
            <a href="/epaper" data-nav="/epaper">${esc(t('epaper'))} (${esc(s.newspaperName)})</a>
            <a href="/districts" data-nav="/districts">${esc(t('districts'))}</a>
            <a href="/category/ground-reports" data-nav="/category/ground-reports">${esc(t('groundReports'))}</a>
            <a href="/category/investigations" data-nav="/category/investigations">${esc(t('investigations'))}</a>
            <a href="/category/fact-check" data-nav="/category/fact-check">${esc(t('factCheck'))}</a>
            <a href="/submit" data-nav="/submit">${esc(t('submitNews'))}</a>
          </div>
        </div>
        <div class="footer-col">
          <h4>Organization</h4>
          <div class="footer-links">
            <a href="/page/about" data-nav="/page/about">About Us</a>
            <a href="/page/contact" data-nav="/page/contact">Contact Us</a>
            <a href="/page/team" data-nav="/page/team">Our Team</a>
            <a href="/page/advertise" data-nav="/page/advertise">Advertise With Us</a>
            <a href="/page/careers" data-nav="/page/careers">Careers</a>
            <a href="/page/social" data-nav="/page/social">Social Channels</a>
            <a href="/page/rss" data-nav="/page/rss">RSS Feeds</a>
          </div>
        </div>
        <div class="footer-col">
          <h4>Policies &amp; Ethics</h4>
          <div class="footer-links">
            <a href="/page/editorial-policy" data-nav="/page/editorial-policy">Editorial Policy</a>
            <a href="/page/fact-check-policy" data-nav="/page/fact-check-policy">Fact Checking Policy</a>
            <a href="/page/corrections-policy" data-nav="/page/corrections-policy">Corrections Policy</a>
            <a href="/page/privacy" data-nav="/page/privacy">Privacy Policy</a>
            <a href="/page/terms" data-nav="/page/terms">Terms and Conditions</a>
            <a href="/page/grievance" data-nav="/page/grievance">Grievance Contact</a>
            <a href="/track-complaint" data-nav="/track-complaint">Track Complaint</a>
          </div>
        </div>
      </div>
      <div class="footer-bottom-wrap">
        <div class="container footer-bottom">
          <span>© ${new Date().getFullYear()} ${esc(s.companyName)}. All rights reserved.</span>
          <div class="footer-auth-btns">
            <a href="/reporter/login" class="footer-btn-reporter">${I.mic}<span>${esc(t('reporterLogin'))}</span></a>
            <a href="/admin/login" class="footer-btn-admin">${I.shield}<span>${esc(t('adminLogin'))}</span></a>
          </div>
        </div>
      </div>
    </footer>

    <nav class="mobile-bottom-nav" aria-label="Mobile navigation">
      <button type="button" data-nav="/" class="${state.route.page === 'home' ? 'active' : ''}">${I.home}<span>${esc(t('home'))}</span></button>
      <button type="button" data-nav="/live" class="${state.route.page === 'live' ? 'active' : ''}">${I.tv}<span>${esc(t('liveTv'))}</span></button>
      <button type="button" data-nav="/districts" class="${state.route.page === 'districts' ? 'active' : ''}">${I.pin}<span>${esc(t('districts'))}</span></button>
      <button type="button" data-nav="/epaper" class="${state.route.page === 'epaper' ? 'active' : ''}">${I.paper}<span>${esc(t('epaper'))}</span></button>
      <button type="button" id="btn-mnav-more">${I.more}<span>${esc(t('more'))}</span></button>
    </nav>
    `
  }

  // Homepage Sections (configurable order from Admin)
  function renderArticleCard(p) {
    return `
      <div class="article-card" style="position:relative">
        <a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" style="display:block">
          <div class="article-card-media">${mediaEl(p)}</div>
          <div class="article-card-body">
            <span class="kicker">${esc(catLabel(p.catSlug))}</span>
            <h3 class="article-card-title">${esc(artTitle(p))}</h3>
            <p class="article-card-excerpt">${esc(excerpt(p, 110))}</p>
            <div class="article-card-meta">
              <span>${esc(distLabel(p.district))}</span>
              <time>${esc(fmtIstShortDate(p.createdAt))}</time>
            </div>
          </div>
        </a>
        <div class="card-quick-actions no-print">
          <button type="button" data-quick-listen="${esc(p.id)}" title="Listen">${I.volume}</button>
          <button type="button" data-quick-share="${esc(p.id)}" title="Share">${I.share}</button>
        </div>
      </div>`
  }

  function renderHomeSection(secId, pool) {
    const d = state.data
    const s = d.settings
    if (!pool.length && secId !== 'epaper' && secId !== 'widgets' && secId !== 'whatsapp' && secId !== 'newsletter') return ''

    if (secId === 'hero') {
      const lead = pool.find(p => p.featured) || pool[0]
      const timeline = pool.filter(p => p.id !== lead.id).slice(0, 6)
      return `
        <section class="hero-grid">
          <a href="${esc(artUrl(lead))}" data-nav="${esc(artUrl(lead))}" class="lead-article">
            <div class="lead-media">
              ${mediaEl(lead)}
              <span class="badge lead-badge-overlay">${esc(distLabel(lead.district))}</span>
            </div>
            <h1 class="lead-title">${esc(artTitle(lead))}</h1>
            <p class="lead-excerpt">${esc(excerpt(lead, 190))}</p>
            <div class="lead-meta">
              <span class="kicker">${esc(catLabel(lead.catSlug))}</span>
              <span>|</span>
              <span>${esc(distLabel(lead.district))}</span>
              <span>|</span>
              <time>${esc(fmtIstFull(lead.createdAt))}</time>
            </div>
          </a>
          <aside class="latest-timeline">
            <h2 class="timeline-head">${esc(t('latestNews'))}</h2>
            ${timeline.map(p => `
              <a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" class="timeline-item">
                <div class="timeline-time">${esc(fmtIstTime(p.createdAt))}<small>${esc(fmtIstShortDate(p.createdAt))}</small></div>
                <div class="timeline-title">${esc(artTitle(p))}</div>
              </a>`).join('')}
            <a href="/category/latest-news" data-nav="/category/latest-news" class="timeline-more">${esc(t('moreLatestNews'))} ${I.arrowR}</a>
          </aside>
        </section>`
    }

    if (secId === 'ground') {
      const ground = pool.filter(p => p.isGroundReport || p.catSlug === 'ground-reports').slice(0, 3)
      const list = ground.length >= 2 ? ground : pool.slice(0, 3)
      return `
        <section class="ed-section">
          <div class="ed-section-head">
            <h2 class="ed-section-title">${esc(t('groundReports'))}</h2>
            <span class="ed-section-rule"></span>
            <a href="/category/ground-reports" data-nav="/category/ground-reports" class="ed-section-link">${esc(t('viewAll'))} ${I.arrowR}</a>
          </div>
          <div class="ground-grid">
            ${list.map(p => `
              <a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" class="ground-card">
                <div class="thumb-wrap">${mediaEl(p)}</div>
                <div>
                  <span class="kicker">${esc(catLabel(p.catSlug))}</span>
                  <h3>${esc(artTitle(p))}</h3>
                  <p>${esc(excerpt(p, 115))}</p>
                  <time>${esc(fmtIstFull(p.createdAt))}</time>
                </div>
              </a>`).join('')}
          </div>
        </section>`
    }

    if (secId === 'live_mini') {
      const isLive = s.liveStatus === 'live'
      const ad = d.ads.find(a => a.slot === 'banner' && a.active)
      return `
        ${ad ? `<section class="ed-section"><div class="ad-banner"><div><span class="ad-tag">${esc(t('sponsored'))} • ${esc(ad.sponsor)}</span><div style="font-weight:700;margin-top:2px">${esc(ad.title)}</div></div>${ad.target_url ? `<a class="btn btn-navy btn-sm" href="${esc(ad.target_url)}" target="_blank" rel="noopener" onclick="window._teTrackAd('${esc(ad.id)}','click')">Learn More</a>` : ''}</div></section>` : ''}
        <section class="ed-section">
          <div class="panel" style="background:var(--navy);color:#fff;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:16px">
            <div>
              <div class="row" style="margin-bottom:6px">
                <span class="badge ${isLive ? '' : 'badge-muted'}" style="${isLive ? '' : 'background:rgba(255,255,255,.14);color:#E2E8F0'}">${isLive ? '● LIVE' : esc(t(s.liveStatus || 'offline').toUpperCase())}</span>
                <span style="font-weight:800;font-size:13px;letter-spacing:.05em">${esc(s.liveBrand)}</span>
              </div>
              <h3 style="margin:0 0 4px;font-family:var(--font-serif);font-size:22px;color:#fff">${esc(s.liveTitle)}</h3>
              <p style="margin:0;color:#CBD5E1;font-size:13px">${isLive ? `${esc(s.liveLocation)} • ${esc(s.liveReporter)}` : 'Check today’s broadcast schedule, upcoming bulletins, and past coverage.'}</p>
            </div>
            <a href="/live" data-nav="/live" class="btn btn-primary btn-lg">${I.live} ${esc(t('watchLive'))}</a>
          </div>
        </section>`
    }

    if (secId === 'districts') {
      const distPosts = d.posts.filter(p => state.district === 'All' || p.district === state.district).slice(0, 4)
      return `
        <section class="ed-section">
          <div class="ed-section-head">
            <h2 class="ed-section-title">${esc(t('districtCoverage'))}</h2>
            <span class="ed-section-rule navy"></span>
            <a href="/districts" data-nav="/districts" class="ed-section-link">${esc(t('viewAll'))} ${I.arrowR}</a>
          </div>
          <div class="district-layout">
            <div class="panel">
              <strong style="font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">33 Districts</strong>
              <div class="district-chips">
                <button type="button" class="district-chip ${state.district === 'All' ? 'active' : ''}" data-district="All">${esc(t('allTelangana'))}</button>
                ${d.districts.slice(0, 15).map(x => `<button type="button" class="district-chip ${state.district === x.name_en ? 'active' : ''}" data-district="${esc(x.name_en)}">${esc(state.lang === 'te' ? x.name_te : state.lang === 'hi' ? x.name_hi : x.name_en)}</button>`).join('')}
              </div>
              <button type="button" class="btn btn-outline btn-sm" style="margin-top:12px;width:100%" id="btn-all-districts">All 33 Districts…</button>
            </div>
            <div class="news-grid-2">
              ${distPosts.length ? distPosts.map(renderArticleCard).join('') : `<div class="empty-state">${esc(t('noResults'))}</div>`}
            </div>
          </div>
        </section>`
    }

    if (secId === 'investigations') {
      const inv = pool.filter(p => p.isInvestigation || p.catSlug === 'investigations')
      const list = inv.length ? inv.slice(0, 4) : pool.slice(2, 6)
      return `
        <section class="ed-section">
          <div class="ed-section-head">
            <h2 class="ed-section-title">${esc(t('investigations'))}</h2>
            <span class="ed-section-rule"></span>
            <a href="/category/investigations" data-nav="/category/investigations" class="ed-section-link">${esc(t('viewAll'))} ${I.arrowR}</a>
          </div>
          <div class="news-grid-4">${list.map(renderArticleCard).join('')}</div>
        </section>`
    }

    if (secId === 'most_read') {
      const ranked = [...d.posts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 6)
      return `
        <section class="ed-section">
          <div class="ed-section-head">
            <h2 class="ed-section-title">${esc(t('mostRead'))}</h2>
            <span class="ed-section-rule navy"></span>
          </div>
          <div class="rank-list">
            ${ranked.map((p, i) => `
              <a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" class="rank-item">
                <span class="rank-num">${String(i + 1).padStart(2, '0')}</span>
                <div>
                  <strong>${esc(artTitle(p))}</strong>
                  <small>${esc(catLabel(p.catSlug))} • ${esc(distLabel(p.district))} • ${p.views || 0} views</small>
                </div>
              </a>`).join('')}
          </div>
        </section>`
    }

    if (secId === 'epaper') {
      const ep = d.ePapers[0]
      const previewLead = ep ? d.posts.find(p => ep.articleIds.includes(p.id)) || d.posts[0] : d.posts[0]
      return `
        <section class="ed-section">
          <div class="ed-section-head">
            <h2 class="ed-section-title">${esc(t('todaysEpaper'))} — ${esc(s.newspaperName)}</h2>
            <span class="ed-section-rule"></span>
            <a href="/epaper" data-nav="/epaper" class="ed-section-link">${esc(t('readFullEdition'))} ${I.arrowR}</a>
          </div>
          <div class="panel" style="display:grid;grid-template-columns:minmax(220px,300px) 1fr;gap:22px;align-items:center">
            <a href="/epaper" data-nav="/epaper" class="newspaper-sheet" style="padding:14px;pointer-events:auto">
              <div style="text-align:center;border-bottom:2px double #111;padding-bottom:6px">
                <div style="font-family:'Noto Sans Telugu',serif;font-weight:800;font-size:20px;color:#E50914">${esc(s.newspaperName)}</div>
                <div style="font-size:10px;font-weight:700;letter-spacing:.08em">TELANGANA ECHO • ${esc(ep?.date || new Date().toISOString().slice(0, 10))}</div>
              </div>
              ${previewLead ? `<div style="margin-top:8px"><strong style="font-size:13px;line-height:1.25;display:block;font-family:var(--font-serif)">${esc(artTitle(previewLead))}</strong><div style="margin-top:6px;aspect-ratio:16/9;overflow:hidden">${mediaEl(previewLead)}</div></div>` : ''}
            </a>
            <div>
              <span class="kicker">${esc(ep?.issue || 'Daily Edition')} • ${esc(ep?.district || 'All Telangana')}</span>
              <h3 style="margin:6px 0 10px;font-family:var(--font-serif);font-size:26px">${esc(s.newspaperName)} Digital Edition</h3>
              <p class="muted" style="margin:0 0 16px">Read today’s broadsheet layout with page navigation, zoom controls, date archives, printable PDF export, and shareable news clippings — fully supporting Telugu, English, and Hindi scripts.</p>
              <div class="row wrap">
                <a href="/epaper" data-nav="/epaper" class="btn btn-primary">${I.paper} ${esc(t('readFullEdition'))}</a>
                <a href="/epaper" data-nav="/epaper" class="btn btn-outline">${esc(t('archives'))}</a>
              </div>
            </div>
          </div>
        </section>`
    }

    if (secId === 'videos') {
      const shorts = pool.slice(0, 4)
      return `
        <section class="ed-section">
          <div class="ed-section-head">
            <h2 class="ed-section-title">${esc(t('videos'))} &amp; ${esc(t('shortVideos'))}</h2>
            <span class="ed-section-rule"></span>
            <a href="/category/video-news" data-nav="/category/video-news" class="ed-section-link">${esc(t('viewAll'))} ${I.arrowR}</a>
          </div>
          <div class="shorts-grid">
            ${shorts.map(p => `
              <a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" class="short-card">
                ${mediaEl(p)}
                <span class="short-play-icon">${I.play}</span>
                <div class="short-body">
                  <span class="badge">${esc(catLabel(p.catSlug))}</span>
                  <h4>${esc(artTitle(p))}</h4>
                  <small>${esc(distLabel(p.district))}</small>
                </div>
              </a>`).join('')}
          </div>
        </section>`
    }

    if (secId === 'photos') {
      const photos = pool.slice(0, 3)
      return `
        <section class="ed-section">
          <div class="ed-section-head">
            <h2 class="ed-section-title">${esc(t('photoGallery'))}</h2>
            <span class="ed-section-rule navy"></span>
          </div>
          <div class="news-grid-3">${photos.map(renderArticleCard).join('')}</div>
        </section>`
    }

    if (secId === 'widgets') {
      const poll = d.polls[0]
      const w = state.weather
      const totalVotes = poll ? (poll.options.reduce((n, o) => n + (o.votes || 0), 0) || 1) : 1
      return `
        <section class="ed-section">
          <div class="widgets-grid">
            <div class="panel">
              <span class="kicker">${esc(t('publicPolls'))}</span>
              ${poll ? `
                <h3 style="margin:6px 0 10px;font-size:16px">${esc(state.lang === 'te' ? (poll.questionTe || poll.questionEn) : state.lang === 'hi' ? (poll.questionHi || poll.questionEn) : poll.questionEn)}</h3>
                ${poll.options.map(o => {
                  const pct = Math.round(((o.votes || 0) / totalVotes) * 100)
                  const voted = state.votes[poll.id] === o.id
                  return `<button type="button" class="poll-option ${voted ? 'voted' : ''}" data-poll="${esc(poll.id)}" data-opt="${esc(o.id)}"><span class="poll-bar" style="width:${pct}%"></span><span class="poll-label"><span>${esc(state.lang === 'te' ? (o.te || o.en) : o.en)}</span><span>${pct}%</span></span></button>`
                }).join('')}
                <small class="muted" style="display:block;margin-top:8px">${totalVotes} votes recorded</small>
              ` : '<p class="muted">No active polls.</p>'}
            </div>

            <div class="weather-card">
              <div>
                <span class="badge" style="background:rgba(255,255,255,0.16)">${esc(t('weather'))} • ${esc(state.district === 'All' ? 'Hyderabad' : state.district)}</span>
                <div style="margin-top:14px">
                  ${w?.available
                    ? `<div class="weather-temp">${w.tempC}°C <small style="font-size:15px;font-weight:600;color:#CBD5E1">${esc(w.condition || '')}</small></div><div class="weather-meta"><span>Feels ${w.feelsLikeC ?? w.tempC}°C</span><span>Humidity: ${w.humidity}%</span><span>Wind: ${w.windKmh} km/h</span>${w.rainChance != null ? `<span>Rain: ${w.rainChance}%</span>` : ''}${w.minC != null && w.maxC != null ? `<span>${w.minC}° / ${w.maxC}°C</span>` : ''}${w.aqi != null ? `<span>AQI ${w.aqi} (${esc(w.aqiLabel)})</span>` : ''}${w.pm25 != null ? `<span>PM2.5: ${w.pm25}</span>` : ''}</div>`
                    : `<div style="font-size:15px;font-weight:700;margin-top:8px">Weather Feed Unavailable</div><p style="font-size:12px;color:#94A3B8;margin:4px 0 0">${esc(w?.note || 'Connect outbound network to fetch live Open-Meteo temperatures.')}</p>`}
                </div>
              </div>
              <small style="color:#94A3B8;margin-top:14px">Source: Open-Meteo Live (IST)</small>
            </div>

            <div class="panel">
              <span class="kicker">${esc(t('promiseTracker'))} &amp; ${esc(t('factCheck'))}</span>
              ${d.promises.slice(0, 2).map(pr => `
                <div style="padding:8px 0;border-bottom:1px solid var(--border)">
                  <div class="row spread"><strong style="font-size:13px">${esc(state.lang === 'te' ? (pr.titleTe || pr.titleEn) : pr.titleEn)}</strong><span class="badge badge-blue" style="font-size:9px">${esc(pr.status)}</span></div>
                  <small class="muted">${esc(pr.district)} • ${pr.progress}%</small>
                  <div style="height:5px;background:var(--surface-2);border-radius:99px;overflow:hidden;margin-top:5px"><div style="height:100%;width:${pr.progress}%;background:var(--navy)"></div></div>
                </div>`).join('')}
              ${d.factChecks[0] ? `
                <div style="padding-top:10px">
                  <span class="badge" style="font-size:9.5px">${esc(d.factChecks[0].verdict)}</span>
                  <div style="font-size:12.5px;font-weight:700;margin-top:4px">${esc(state.lang === 'te' ? (d.factChecks[0].claimTe || d.factChecks[0].claimEn) : d.factChecks[0].claimEn)}</div>
                </div>` : ''}
            </div>
          </div>
        </section>`
    }

    if (secId === 'editors_pick') {
      const picks = pool.filter(p => p.isEditorPick).slice(0, 3)
      const list = picks.length ? picks : pool.slice(0, 3)
      return `
        <section class="ed-section">
          <div class="ed-section-head">
            <h2 class="ed-section-title">${esc(t('editorsPicks'))}</h2>
            <span class="ed-section-rule navy"></span>
          </div>
          <div class="news-grid-3">${list.map(renderArticleCard).join('')}</div>
        </section>`
    }

    if (secId === 'whatsapp') {
      return `
        <section class="ed-section">
          <div class="whatsapp-banner">
            <div class="row">
              <span style="width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,0.16);display:grid;place-items:center;flex-shrink:0">${I.wa}</span>
              <div>
                <h3>${esc(t('whatsappTitle'))} — ${esc(s.whatsappChannelName)}</h3>
                <p>${esc(t('whatsappSub'))}</p>
              </div>
            </div>
            ${s.whatsappChannelUrl
              ? `<a href="${esc(s.whatsappChannelUrl)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-lg">${I.wa} ${esc(t('whatsappBtn'))} ›</a>`
              : `<a href="/page/social" data-nav="/page/social" class="btn btn-whatsapp btn-lg">${I.wa} Channel Info ›</a>`}
          </div>
        </section>`
    }

    if (secId === 'newsletter') {
      return `
        <section class="ed-section">
          <div class="panel row spread wrap" style="gap:16px">
            <div>
              <h3 style="margin:0 0 3px;font-family:var(--font-serif);font-size:20px">${esc(t('newsletterTitle'))}</h3>
              <small class="muted">${esc(t('newsletterSub'))}</small>
            </div>
            <form id="newsletter-form" class="row" style="width:min(430px,100%);gap:8px">
              <input type="email" name="email" required placeholder="you@example.com" style="margin:0">
              <button type="submit" class="btn btn-navy">${esc(t('subscribe'))}</button>
            </form>
          </div>
        </section>`
    }

    return ''
  }

  function renderTePillars() {
    const items = [
      ['TE LIVE', '/live', 'live'],
      ['TE Ground', '/category/ground-reports', ''],
      ['TE Expose', '/category/investigations', ''],
      ['TE Voice', '/submit', ''],
      ['TE Districts', '/districts', ''],
      ['TE Politics', '/category/politics', ''],
      ['TE Shorts', '/category/short-videos', ''],
      ['TE Fact Check', '/category/fact-check', ''],
      ['TE e-Paper', '/epaper', ''],
      ['TE Radio', '/radio', ''],
      ['TE Connect', '/page/social', ''],
      ['TE Reporter', '/reporter/login', 'ext']
    ]
    return `
      <div class="te-pillars-shell" aria-label="Telangana Echo network">
        <button type="button" class="te-pillars-arrow" id="pillars-left" aria-label="Scroll left">‹</button>
        <nav class="te-pillars-bar" id="te-pillars-bar">
          ${items.map(([lbl, href, cls]) => cls === 'ext'
            ? `<a href="${esc(href)}" class="te-pillar-chip">${esc(lbl)}</a>`
            : `<a href="${esc(href)}" data-nav="${esc(href)}" class="te-pillar-chip ${cls === 'live' ? 'is-live' : ''}">${cls === 'live' ? '● ' : ''}${esc(lbl)}</a>`
          ).join('')}
        </nav>
        <button type="button" class="te-pillars-arrow" id="pillars-right" aria-label="Scroll right">›</button>
      </div>`
  }

  function renderHome() {
    const pool = filteredPosts()
    const order = state.data.settings.homepageSections || []
    if (!pool.length) {
      return `<main id="main-content" class="container main-content" style="padding-top:24px"><div class="empty-state"><h2>No published articles yet</h2><p>Change your district filter or check back soon.</p><button type="button" class="btn btn-primary" data-district="All">Show All Telangana</button></div></main>`
    }
    const ep = state.data.ePapers?.[0]
    const realIstDay = new Date().toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true
    }) + ' IST'
    const mobileEdCard = `
      <div class="mobile-edition-card">
        <div>
          <span class="kicker" style="color:#FCA5A5">TODAY'S EDITION • ${esc(ep?.date || new Date().toISOString().slice(0, 10))}</span>
          <strong>${esc(state.data.settings.newspaperName)} — Digital e-Paper</strong>
          <small>${esc(ep?.district || 'All Telangana')} • Read, zoom &amp; share clippings</small>
        </div>
        <a href="/epaper" data-nav="/epaper" class="btn btn-primary btn-sm">Read ›</a>
      </div>`
    const ecoHub = `
      <section class="eco-hub-grid" aria-label="Telangana Echo Ecosystem">
        <a href="/hyperlocal" data-nav="/hyperlocal" class="eco-tile"><span class="ms">map</span><strong>Hyperlocal News</strong><small>District → Mandal → Village</small></a>
        <a href="/citizen" data-nav="/citizen" class="eco-tile"><span class="ms">record_voice_over</span><strong>Citizen Voice</strong><small>ప్రజల గొంతుక • Issues</small></a>
        <a href="/listen" data-nav="/listen" class="eco-tile"><span class="ms">podcasts</span><strong>Echo Voice Pro</strong><small>Audio Bulletins &amp; Car Mode</small></a>
        <a href="/epaper" data-nav="/epaper" class="eco-tile"><span class="ms">newspaper</span><strong>Daily e-Paper</strong><small>${esc(state.data.settings.newspaperName)} • PDF/Print</small></a>
        <a href="/live" data-nav="/live" class="eco-tile"><span class="ms">live_tv</span><strong>TE LIVE Studio</strong><small>Broadcast &amp; Schedule</small></a>
        <a href="/account" data-nav="/account" class="eco-tile"><span class="ms">person</span><strong>My News Feed</strong><small>Saved, History &amp; Prefs</small></a>
      </section>
      <div class="audio-brief-bar">
        <div>
          <span class="badge" style="background:rgba(255,255,255,0.18)">ECHO VOICE PRO</span>
          <strong style="display:block;font-family:var(--font-serif);font-size:19px;margin-top:4px">Today’s Audio News Briefing</strong>
          <small style="color:#CBD5E1">${esc(realIstDay)} • Tap to hear top Telangana headlines hands-free</small>
        </div>
        <div class="row wrap" style="gap:8px">
          <button type="button" class="btn btn-primary btn-sm" data-brief-lang="en-IN">▶ English</button>
          <button type="button" class="btn btn-on-dark btn-sm" data-brief-lang="te-IN">▶ తెలుగు</button>
          <button type="button" class="btn btn-on-dark btn-sm" data-brief-lang="hi-IN">▶ हिन्दी</button>
        </div>
      </div>`
    const hyperStrip = `
      <section class="panel" style="margin:10px 0 18px;padding:12px 16px">
        <div class="row spread wrap" style="gap:8px;margin-bottom:8px">
          <strong style="font-size:13.5px;color:var(--navy)">Hyperlocal Telangana Explorer</strong>
          <a href="/hyperlocal" data-nav="/hyperlocal" style="font-size:12px;font-weight:700;color:var(--red)">Browse All Locations →</a>
        </div>
        <div class="row wrap" style="gap:6px">
          ${[['Sangareddy', 'sangareddy'], ['Gummadidala', 'gummadidala'], ['Mambapur', 'mambapur'], ['Hyderabad', 'hyderabad'], ['Warangal', 'warangal'], ['Karimnagar', 'karimnagar'], ['Khammam', 'khammam'], ['Nizamabad', 'nizamabad'], ['Siddipet', 'siddipet']].map(([lbl, sl]) =>
            `<a href="/location/${sl}" data-nav="/location/${sl}" class="district-chip">${lbl}</a>`
          ).join('')}
        </div>
      </section>`
    return `<main id="main-content" class="container main-content">
      ${renderTePillars()}
      ${mobileEdCard}
      ${order.filter(sec => sec.enabled !== false).map(sec => renderHomeSection(sec.id, pool)).join('')}
      ${ecoHub}
      ${hyperStrip}
    </main>`
  }

  // Dynamic Category Page
  function renderCategory(slug) {
    const list = state.data.posts.filter(p => {
      if (slug === 'latest-news' || slug === 'all') return true
      if (slug === 'breaking-news') return p.breaking
      if (slug === 'ground-reports') return p.isGroundReport || p.catSlug === slug
      if (slug === 'investigations') return p.isInvestigation || p.catSlug === slug
      return p.catSlug === slug
    })
    return `
      <main id="main-content" class="container main-content" style="padding-top:22px">
        <div class="ed-section-head">
          <h1 class="ed-section-title" style="font-size:28px">${esc(catLabel(slug))}</h1>
          <span class="ed-section-rule"></span>
          <span class="muted" style="font-size:13px">${list.length} stories</span>
        </div>
        ${list.length
          ? `<div class="news-grid-3">${list.map(renderArticleCard).join('')}</div>`
          : `<div class="empty-state"><h3>${esc(t('noResults'))}</h3><p>No stories have been published in this category yet.</p><a href="/" data-nav="/" class="btn btn-primary">${esc(t('backToHome'))}</a></div>`}
      </main>`
  }

  // Districts Hub
  function renderDistricts() {
    const list = filteredPosts()
    return `
      <main id="main-content" class="container main-content" style="padding-top:22px">
        <div class="ed-section-head">
          <h1 class="ed-section-title" style="font-size:28px">${esc(t('districtCoverage'))}</h1>
          <span class="ed-section-rule navy"></span>
        </div>
        <div class="panel" style="margin-bottom:22px">
          <div class="district-chips">
            <button type="button" class="district-chip ${state.district === 'All' ? 'active' : ''}" data-district="All">${esc(t('allTelangana'))}</button>
            ${state.data.districts.map(x => `<button type="button" class="district-chip ${state.district === x.name_en ? 'active' : ''}" data-district="${esc(x.name_en)}">${esc(state.lang === 'te' ? x.name_te : state.lang === 'hi' ? x.name_hi : x.name_en)}</button>`).join('')}
          </div>
        </div>
        ${list.length
          ? `<div class="news-grid-3">${list.map(renderArticleCard).join('')}</div>`
          : `<div class="empty-state"><h3>No stories for ${esc(distLabel(state.district))} yet.</h3><a href="/submit" data-nav="/submit" class="btn btn-primary">Submit a Local Report</a></div>`}
      </main>`
  }

  // Live TV & Broadcasting Page (Matches Mobile Screen 2!)
  function renderLive() {
    const s = state.data.settings
    const isLive = s.liveStatus === 'live'
    const embed = ytEmbedUrl(s.liveYoutubeEmbed)
    const hasHls = s.liveStreamType === 'hls' && /^https?:\/\//i.test(s.liveHlsUrl || '')
    const programs = state.data.programs || []
    const shownProgs = state.liveTab === 'specials' ? programs.filter(p => p.is_special) : programs
    const updates = state.data.broadcastUpdates || []
    const chat = state.data.liveChat || []

    return `
      <main id="main-content" class="container main-content">
        <div class="live-view">
          <div class="subtabs">
            <button type="button" class="${state.liveTab === 'live' ? 'active' : ''}" data-livetab="live">${esc(t('liveTv'))}</button>
            <button type="button" class="${state.liveTab === 'programs' ? 'active' : ''}" data-livetab="programs">${esc(t('programs'))}</button>
            <button type="button" class="${state.liveTab === 'specials' ? 'active' : ''}" data-livetab="specials">${esc(t('specials'))}</button>
            <button type="button" class="${state.liveTab === 'demand' ? 'active' : ''}" data-livetab="demand">${esc(t('onDemand'))}</button>
          </div>
          <div class="live-grid">
            <div class="live-stage-col">
              <div class="live-player-frame" id="live-stage">
                <div class="live-overlay-top">
                  <span class="badge ${isLive ? '' : 'badge-muted'}" style="${isLive ? '' : 'background:rgba(15,23,42,.85);color:#CBD5E1'}">
                    ${isLive ? '● LIVE' : esc(t(s.liveStatus || 'offline').toUpperCase())} • ${esc(s.liveLocation || 'Hyderabad')}
                  </span>
                  <img src="/assets/te-watermark.svg" alt="TE NEWS" class="live-watermark">
                </div>
                ${isLive && embed
                  ? `<iframe src="${esc(embed)}&autoplay=1" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="${esc(s.liveTitle)}"></iframe>`
                  : isLive && hasHls
                    ? `<video id="hls-video" controls autoplay playsinline></video>`
                    : `<div class="live-offline-box">
                        <img src="/assets/te-watermark.svg" alt="TE NEWS" style="height:44px">
                        <h2 style="margin:6px 0 0;font-family:var(--font-serif);color:#fff">${isLive ? 'Stream Source Pending' : 'Broadcast Currently Offline'}</h2>
                        <p style="max-width:440px;margin:0;color:#94A3B8;font-size:13.5px">${isLive ? 'The channel is marked Live, awaiting a YouTube Live embed or HLS stream URL in Admin Studio → Live TV.' : 'TE LIVE displays real broadcast status only. No live feed is currently active. Configure YouTube Live or HLS/OBS ingest in Admin Studio to go live.'}</p>
                        ${s.youtubeUrl ? `<a class="btn btn-primary" style="margin-top:8px" href="${esc(s.youtubeUrl)}" target="_blank" rel="noopener">${I.yt} Visit Telangana Echo News on YouTube</a>` : ''}
                      </div>`}
                ${s.liveLowerThird ? `<div class="live-lower-third"><span class="live-lt-brand">TE NEWS</span><span class="live-lt-text">${esc(s.liveLowerThird)}</span></div>` : ''}
              </div>

              <div class="live-meta-bar">
                <div class="row wrap">
                  <span style="font-weight:800;font-size:15px">${esc(s.liveTitle)}</span>
                  <span class="muted" style="color:#94A3B8">| ${esc(s.liveReporter)} (${esc(s.liveLocation)})</span>
                </div>
                <div class="live-controls-bar">
                  <button type="button" class="btn btn-sm" style="background:rgba(255,255,255,.12);color:#fff" id="btn-live-fs">Fullscreen</button>
                  ${hasHls ? `<button type="button" class="btn btn-sm" style="background:rgba(255,255,255,.12);color:#fff" id="btn-live-pip">PiP</button>` : ''}
                </div>
              </div>

              <h3 style="margin:18px 0 8px;font-family:var(--font-serif);font-size:20px;color:#fff">${esc(t('liveUpdates'))}</h3>
              <div style="display:grid;gap:8px">
                ${updates.map(u => `
                  <div style="padding:10px 12px;border-radius:6px;background:rgba(255,255,255,.06);border-left:3px solid ${u.is_breaking ? '#E50914' : '#3B82F6'}">
                    <div style="font-size:11px;color:#94A3B8;margin-bottom:3px">${esc(u.location)} • ${esc(u.reporter)} • ${esc(fmtIstTime(u.created_at))}</div>
                    <div style="font-size:13.5px">${esc(state.lang === 'te' ? (u.text_te || u.text_en) : state.lang === 'hi' ? (u.text_hi || u.text_en) : u.text_en)}</div>
                  </div>`).join('')}
              </div>

              <h3 style="margin:22px 0 10px;font-family:var(--font-serif);font-size:20px;color:#fff">District Video Reports</h3>
              <div class="live-district-grid">
                ${state.data.posts.slice(0, 4).map(p => `
                  <a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" class="live-dist-card">
                    <div class="live-dist-thumb">${mediaEl(p)}<span class="live-dist-play">${I.play}</span></div>
                    <div style="padding:9px 10px">
                      <span class="kicker" style="color:#FCA5A5">${esc(distLabel(p.district))}</span>
                      <div style="font-size:13px;font-weight:700;color:#fff;line-height:1.3;margin-top:3px">${esc(artTitle(p).slice(0, 68))}</div>
                    </div>
                  </a>`).join('')}
              </div>

              <div class="channel-grid">
                ${s.youtubeUrl ? `<a class="channel-card" href="${esc(s.youtubeUrl)}" target="_blank" rel="noopener">${I.yt} YouTube</a>` : ''}
                ${s.whatsappChannelUrl ? `<a class="channel-card" href="${esc(s.whatsappChannelUrl)}" target="_blank" rel="noopener">${I.wa} WhatsApp</a>` : ''}
                ${s.telegramUrl ? `<a class="channel-card" href="${esc(s.telegramUrl)}" target="_blank" rel="noopener">${I.tg} Telegram</a>` : ''}
                ${s.instagramUrl ? `<a class="channel-card" href="${esc(s.instagramUrl)}" target="_blank" rel="noopener">${I.ig} Instagram</a>` : ''}
                ${s.facebookUrl ? `<a class="channel-card" href="${esc(s.facebookUrl)}" target="_blank" rel="noopener">${I.fb} Facebook</a>` : ''}
                ${s.xUrl ? `<a class="channel-card" href="${esc(s.xUrl)}" target="_blank" rel="noopener">${I.x} X</a>` : ''}
                ${s.threadsUrl ? `<a class="channel-card" href="${esc(s.threadsUrl)}" target="_blank" rel="noopener">@ Threads</a>` : ''}
              </div>
            </div>

            <aside class="live-side-col">
              <div>
                <h3 style="margin:0 0 10px;font-family:var(--font-serif);font-size:20px;color:#fff">${esc(t('todaysSchedule'))}</h3>
                <div style="display:grid;gap:4px">
                  ${shownProgs.map(pr => `
                    <div class="schedule-item ${pr.status === 'live' && isLive ? 'is-now' : ''}">
                      <span class="schedule-time">${esc(pr.start_time)} – ${esc(pr.end_time)}</span>
                      <div><strong style="display:block">${esc(state.lang === 'te' ? (pr.title_te || pr.title) : pr.title)}</strong><small style="color:#94A3B8">${esc(pr.host)}</small></div>
                      ${pr.status === 'live' && isLive ? '<span class="badge">LIVE</span>' : ''}
                    </div>`).join('') || '<p style="color:#94A3B8;font-size:13px">No programmes scheduled.</p>'}
                </div>
              </div>

              ${s.whatsappChannelUrl ? `<a href="${esc(s.whatsappChannelUrl)}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-lg" style="width:100%">${I.wa} ${esc(t('whatsappTitle'))} ›</a>` : ''}

              ${s.liveChatEnabled !== false ? `
                <div>
                  <h4 style="margin:6px 0 8px;color:#fff;font-size:14px">${esc(t('liveDiscussion'))}</h4>
                  <div class="live-chat-box" id="live-chat-box">
                    ${chat.length ? chat.map(m => `<div class="live-chat-msg"><strong>${esc(m.name)}:</strong> ${esc(m.message)}</div>`).join('') : '<div style="color:#94A3B8;font-size:12px">Moderated discussion messages appear here after approval.</div>'}
                  </div>
                  <form id="live-chat-form" style="display:grid;gap:6px;margin-top:8px">
                    <input name="name" placeholder="Your name" required style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.2);color:#fff;min-height:36px">
                    <div class="row-tight">
                      <input name="message" placeholder="Write a respectful message..." required style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.2);color:#fff;min-height:36px;margin:0">
                      <button type="submit" class="btn btn-primary btn-sm">Send</button>
                    </div>
                  </form>
                </div>` : ''}
            </aside>
          </div>
        </div>
      </main>`
  }

  // e-Paper Public Reader (Matches Mobile Screen 3!)
  function renderEpaper() {
    const s = state.data.settings
    const editions = state.data.ePapers || []
    const issue = editions.find(e => e.id === state.epaperId) || editions[0]
    if (!issue) {
      return `<main id="main-content" class="container main-content" style="padding-top:24px"><div class="empty-state"><h2>No published e-Paper editions yet</h2><p>Create and publish an edition inside Admin Studio → e-Paper Studio.</p></div></main>`
    }
    const stories = (issue.articleIds || []).map(id => state.data.posts.find(p => p.id === id)).filter(Boolean)
    const fallbackStories = stories.length ? stories : state.data.posts.slice(0, 6)
    const perPage = 4
    const totalPages = Math.max(1, Math.ceil(fallbackStories.length / perPage))
    state.epaperPage = Math.max(1, Math.min(totalPages, state.epaperPage))
    const pageStories = fallbackStories.slice((state.epaperPage - 1) * perPage, state.epaperPage * perPage)
    const lead = pageStories[0]
    const rest = pageStories.slice(1)

    return `
      <main id="main-content" class="container main-content epaper-shell">
        <div class="subtabs no-print">
          <button type="button" class="${state.epaperTab === 'reader' ? 'active' : ''}" data-eptab="reader">${esc(t('epaper'))}</button>
          <button type="button" class="${state.epaperTab === 'archives' ? 'active' : ''}" data-eptab="archives">${esc(t('archives'))}</button>
          <button type="button" class="${state.epaperTab === 'about' ? 'active' : ''}" data-eptab="about">${esc(t('aboutEpaper'))}</button>
        </div>

        ${state.epaperTab === 'archives' ? `
          <div class="news-grid-3">
            ${editions.map(e => `
              <button type="button" class="panel" style="text-align:left" data-ep-id="${esc(e.id)}">
                <span class="kicker">${esc(e.date)} • ${esc(e.district)}</span>
                <h3 style="margin:6px 0;font-family:var(--font-serif)">${esc(e.titleTe || 'తెలంగాణ ఎకో')}</h3>
                <div class="muted" style="font-size:12.5px">${esc(e.issue)} • ${e.articleIds.length} stories • ${esc(e.language.toUpperCase())}</div>
              </button>`).join('')}
          </div>
        ` : state.epaperTab === 'about' ? `
          <div class="panel" style="max-width:720px">
            <h2 style="font-family:var(--font-serif);margin-top:0">${esc(s.newspaperName)} Digital e-Paper</h2>
            <p>${esc(s.aboutUs)}</p>
            <p class="muted">Our digital newspaper renders authentic broadsheet pages in Telugu, English, and Hindi directly from verified published newsroom stories. Use the zoom, page navigation, print/PDF export, or single-article clipping generator to read and share editions cleanly.</p>
          </div>
        ` : `
          <div class="epaper-toolbar no-print">
            <div class="row wrap">
              <label style="font-size:12px;font-weight:700;color:var(--muted)">${esc(t('pickDate'))}:</label>
              <select id="ep-select" style="width:auto;min-height:34px;margin:0">
                ${editions.map(e => `<option value="${esc(e.id)}" ${e.id === issue.id ? 'selected' : ''}>${esc(e.date)} — ${esc(e.district)} (${esc(e.language.toUpperCase())})</option>`).join('')}
              </select>
            </div>
            <div class="row wrap">
              ${lead ? `<button type="button" class="btn btn-outline btn-sm" id="btn-ep-clip">${I.share} Front Page PNG / Clip</button>` : ''}
              ${issue.allowDownload !== false ? `<button type="button" class="btn btn-primary btn-sm" id="btn-ep-print">${I.print} Print / Save PDF</button>` : ''}
              <button type="button" class="btn btn-whatsapp btn-sm" id="btn-ep-wa">${I.wa} Share</button>
            </div>
          </div>

          <div class="epaper-stage">
            <div>
              <div class="epaper-viewport" id="epaper-viewport">
                <article class="newspaper-sheet" id="newspaper-sheet" style="--paper-accent:${esc(issue.accent || '#E50914')};--np-cols:${Math.min(3, Math.max(2, rest.length || 2))};transform:scale(${state.epaperZoom})">
                  <header class="np-masthead">
                    <img src="/logo.svg" alt="TE" width="52" height="52">
                    <div class="np-mast-title">
                      <h1>${esc(issue.titleTe || s.newspaperName)}</h1>
                      <div class="np-en">${esc(s.siteName)}</div>
                    </div>
                    <div class="np-mast-side">Telangana's Leading Regional Daily</div>
                  </header>
                  <div class="np-dateline">
                    <span>${esc(issue.volNo)}, No. ${esc(issue.editionNo)} | ${esc(issue.district)}</span>
                    <span>${esc(new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) + ' IST')}</span>
                    <span>Page ${state.epaperPage} of ${totalPages}${issue.price ? ' | ' + esc(issue.price) : ''}</span>
                  </div>
                  ${lead ? `
                    <section class="np-lead">
                      <div>
                        <span class="kicker">${esc(catLabel(lead.catSlug))}</span>
                        <h2>${esc(artTitle(lead))}</h2>
                        <p><strong>${esc((lead.location || lead.district || 'HYDERABAD').toUpperCase())}:</strong> ${esc(artBody(lead).slice(0, 520))}</p>
                        <button type="button" class="btn btn-outline btn-sm no-print" data-nav="${esc(artUrl(lead))}">Read Full Story →</button>
                      </div>
                      <div class="np-lead-img">
                        ${mediaEl(lead)}
                        <div class="np-caption">${esc(lead.imgCredit || `${distLabel(lead.district)} — Telangana Echo`)}</div>
                      </div>
                    </section>` : ''}
                  <div class="np-columns">
                    ${rest.map((p, i) => `
                      <section class="np-col-story">
                        <span class="kicker">${esc(catLabel(p.catSlug))}</span>
                        <h3>${esc(artTitle(p))}</h3>
                        ${mediaEl(p)}
                        <p><strong>${esc((p.district || 'TELANGANA').toUpperCase())}:</strong> ${esc(artBody(p).slice(0, 260))}…<span class="np-page-ref">P${Math.min(totalPages, state.epaperPage + i)}</span></p>
                      </section>`).join('')}
                  </div>
                  <footer class="np-footer">
                    <div style="display:grid;gap:2px">
                      <span><strong>${esc(issue.publisher || 'Telangana Echo Media')}</strong> • Editor: ${esc(issue.editor || 'Editorial Desk')}</span>
                      <span>Published: ${esc(new Date().toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))} • ${esc(issue.district)} Edition</span>
                    </div>
                    <div class="row-tight">
                      <canvas id="np-qr-canvas" width="56" height="56" style="width:46px;height:46px;border:1px solid #071B38;background:#fff"></canvas>
                      <span style="text-align:right">Page ${state.epaperPage}/${totalPages}<br><small>Scan Edition</small></span>
                    </div>
                  </footer>
                </article>
              </div>
              <div class="epaper-bottom-bar no-print">
                <div class="row-tight">
                  <button type="button" class="btn btn-outline btn-sm" id="ep-prev" ${state.epaperPage <= 1 ? 'disabled' : ''}>‹</button>
                  <span style="font-size:13px;font-weight:700;padding:0 8px">${esc(t('pageOf').replace('{n}', state.epaperPage).replace('{t}', totalPages))}</span>
                  <button type="button" class="btn btn-outline btn-sm" id="ep-next" ${state.epaperPage >= totalPages ? 'disabled' : ''}>›</button>
                </div>
                <div class="row-tight">
                  <button type="button" class="btn btn-outline btn-sm" id="ep-zoom-out">−</button>
                  <span style="font-size:12.5px;font-weight:700;min-width:48px;text-align:center">${Math.round(state.epaperZoom * 100)}%</span>
                  <button type="button" class="btn btn-outline btn-sm" id="ep-zoom-in">+</button>
                  <button type="button" class="btn btn-outline btn-sm" id="ep-fullscreen">${esc(t('fullscreen'))}</button>
                </div>
              </div>
            </div>
            <aside class="epaper-thumbs no-print">
              <strong style="font-size:12px;text-transform:uppercase;color:var(--muted)">Pages</strong>
              ${Array.from({ length: totalPages }, (_, i) => `
                <button type="button" class="epaper-thumb ${state.epaperPage === i + 1 ? 'active' : ''}" data-ep-page="${i + 1}">
                  Page ${i + 1}${i === 0 ? ' — Front Page' : ''}
                </button>`).join('')}
            </aside>
          </div>
        `}
      </main>`
  }

  function renderCommentsList() {
    if (!state.comments.length) return '<p class="muted" style="font-size:13px">No approved comments yet. Be the first to share a thoughtful response.</p>'
    return state.comments.map(c => `
      <div style="padding:10px 0;border-bottom:1px solid var(--border)">
        <div class="row spread"><strong style="font-size:13.5px">${esc(c.name)}</strong><small class="muted">${esc(fmtIstFull(c.created_at))}</small></div>
        <p style="margin:4px 0 0;font-size:14px">${esc(c.body)}</p>
      </div>`).join('')
  }

  // Full Article Reading Page
  function renderArticle(slug) {
    const posts = state.data.posts
    const idx = posts.findIndex(p => p.slug === slug || p.id === slug)
    const p = posts[idx]
    if (!p) {
      return `<main id="main-content" class="container main-content" style="padding-top:28px"><div class="empty-state"><h2>Article not found</h2><a href="/" data-nav="/" class="btn btn-primary">${esc(t('backToHome'))}</a></div></main>`
    }
    const prev = posts[idx + 1]
    const next = posts[idx - 1]
    const related = posts.filter(x => x.id !== p.id && (x.catSlug === p.catSlug || x.district === p.district)).slice(0, 4)
    const isSaved = state.bookmarks.includes(p.id)
    const bodyHtml = artBody(p).split(/\n\n+/).map(para => `<p>${esc(para).replace(/\n/g, '<br>')}</p>`).join('')
    const embed = ytEmbedUrl(p.videoUrl)

    return `
      <main id="main-content" class="container main-content">
        <div class="article-page">
          <article class="article-main">
            <div class="row wrap" style="margin-bottom:6px">
              <a href="/category/${esc(p.catSlug)}" data-nav="/category/${esc(p.catSlug)}" class="badge">${esc(catLabel(p.catSlug))}</a>
              <span class="badge badge-navy">${esc(distLabel(p.district))}</span>
              <span class="muted row-tight" style="font-size:12px">${I.clock} ${p.readingTime || 2} ${esc(t('readingTime'))}</span>
            </div>
            <h1 class="article-headline">${esc(artTitle(p))}</h1>
            ${artSub(p) ? `<p class="article-subhead">${esc(artSub(p))}</p>` : ''}

            <div class="article-byline">
              <div class="row">
                <span class="author-avatar">${esc((p.author || 'T')[0].toUpperCase())}</span>
                <div>
                  <strong style="color:var(--text);display:block">${esc(p.author || 'Telangana Echo Desk')}</strong>
                  <small>${esc(p.location || distLabel(p.district))} • ${esc(fmtIstFull(p.createdAt))}${p.updatedAt > p.createdAt + 60000 ? ` • ${esc(t('updated'))}: ${esc(fmtIstFull(p.updatedAt))}` : ''}</small>
                </div>
              </div>
              <span class="muted" style="font-size:12px">${p.views || 0} views</span>
            </div>

            <div class="article-hero-img">${mediaEl(p)}</div>
            ${p.imgCredit ? `<div class="article-img-credit">Photo: ${esc(p.imgCredit)}</div>` : ''}

            <div class="article-tools no-print">
              <button type="button" class="btn btn-outline btn-sm" id="btn-font-dec">A−</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-font-inc">A+</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-save-art" data-id="${esc(p.id)}">${I.bookmark} ${isSaved ? esc(t('saved')) : esc(t('save'))}</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-tts">${I.volume} ${esc(t('listen'))}</button>
              <div class="row-tight" style="border:1px solid var(--border-strong);border-radius:6px;padding:2px 4px;background:var(--surface-2)" title="Listen in chosen language">
                <button type="button" class="btn btn-ghost btn-sm" data-tts-lang="en-IN" style="min-height:26px;padding:2px 7px;font-size:11px">EN</button>
                <button type="button" class="btn btn-ghost btn-sm" data-tts-lang="te-IN" style="min-height:26px;padding:2px 7px;font-size:11px">తెలుగు</button>
                <button type="button" class="btn btn-ghost btn-sm" data-tts-lang="hi-IN" style="min-height:26px;padding:2px 7px;font-size:11px">हिन्दी</button>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="btn-ai-reader" data-id="${esc(p.id)}" style="color:#7138C8;border-color:#7138C8">Echo AI</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-quote-share">Quote</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-distract">Focus</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-hc-toggle">Contrast</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-follow-dist" data-dist="${esc(p.district)}">${(JSON.parse(localStorage.teFollowDist || '[]').includes(p.district)) ? 'Following' : '+ Follow'} ${esc(distLabel(p.district))}</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-print-art">${I.print} ${esc(t('print'))}</button>
              <button type="button" class="btn btn-outline btn-sm" id="btn-clip-art">${I.paper} ${esc(t('clipping'))}</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-poster-art">${I.share} ${esc(t('sharePoster'))}</button>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-err-art" data-id="${esc(p.id)}">${I.flag} ${esc(t('reportError'))}</button>
            </div>

            ${embed ? `<div style="aspect-ratio:16/9;margin:16px 0;border-radius:6px;overflow:hidden"><iframe src="${esc(embed)}" style="width:100%;height:100%;border:0" allowfullscreen></iframe></div>` : ''}

            <div class="article-body">${bodyHtml}</div>

            ${p.sources?.length ? `
              <div class="panel" style="margin:18px 0;background:var(--surface-2)">
                <strong style="font-size:12px;text-transform:uppercase;color:var(--muted)">${esc(t('sources'))}</strong>
                <ul style="margin:6px 0 0;padding-left:18px;font-size:13px">${p.sources.map(src => `<li>${esc(src)}</li>`).join('')}</ul>
              </div>` : ''}

            ${p.corrections?.length ? `
              <div class="correction-box">
                <strong>${esc(t('corrections'))}</strong>
                ${p.corrections.map(c => `<div style="margin-top:4px">${esc(c.text)} <small>(${esc(c.date || '')})</small></div>`).join('')}
              </div>` : ''}

            <div class="reactions-row no-print">
              <button type="button" class="reaction-btn" data-react="like" data-id="${esc(p.id)}">👍 <span>${p.reactions?.like || p.likes || 0}</span></button>
              <button type="button" class="reaction-btn" data-react="insightful" data-id="${esc(p.id)}">💡 <span>${p.reactions?.insightful || 0}</span></button>
              <button type="button" class="reaction-btn" data-react="support" data-id="${esc(p.id)}">🙏 <span>${p.reactions?.support || 0}</span></button>
              <button type="button" class="reaction-btn" data-react="concern" data-id="${esc(p.id)}">⚠️ <span>${p.reactions?.concern || 0}</span></button>
            </div>

            <div class="no-print" style="padding:14px 0;border-top:1px solid var(--border);border-bottom:1px solid var(--border)">
              <strong style="font-size:12.5px;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)">Share this article across platforms</strong>
              <div class="share-grid">
                <a class="share-chip sc-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(artTitle(p) + ' — ' + location.href)}">${I.wa} WhatsApp</a>
                <button type="button" class="share-chip sc-ig" id="btn-share-ig">${I.ig} Instagram Card</button>
                <a class="share-chip sc-tg" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(location.href)}&text=${encodeURIComponent(artTitle(p))}">${I.tg} Telegram</a>
                <a class="share-chip sc-fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}">${I.fb} Facebook</a>
                <a class="share-chip sc-x" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=${encodeURIComponent(location.href)}&text=${encodeURIComponent(artTitle(p))}">${I.x} X</a>
                <a class="share-chip sc-em" href="mailto:?subject=${encodeURIComponent(artTitle(p))}&body=${encodeURIComponent(excerpt(p, 200) + '\n\n' + location.href)}">${I.mail} Email</a>
                <button type="button" class="share-chip sc-cp" id="btn-copy-link">${I.share} Copy Link</button>
                <button type="button" class="share-chip sc-pdf" id="btn-share-clip">${I.paper} Clipping PDF</button>
              </div>
            </div>

            <div class="prev-next-grid no-print">
              ${prev ? `<a href="${esc(artUrl(prev))}" data-nav="${esc(artUrl(prev))}" class="prev-next-card"><small class="muted">← ${esc(t('previous'))}</small><strong style="display:block;font-size:13.5px;margin-top:3px">${esc(artTitle(prev))}</strong></a>` : '<div></div>'}
              ${next ? `<a href="${esc(artUrl(next))}" data-nav="${esc(artUrl(next))}" class="prev-next-card" style="text-align:right"><small class="muted">${esc(t('next'))} →</small><strong style="display:block;font-size:13.5px;margin-top:3px">${esc(artTitle(next))}</strong></a>` : '<div></div>'}
            </div>

            ${p.allowComments ? `
              <section class="no-print" style="margin-top:26px">
                <h3 style="font-family:var(--font-serif);margin:0 0 6px">${esc(t('comments'))}</h3>
                <p class="muted" style="font-size:12.5px;margin:0 0 12px">${esc(t('commentPending'))}</p>
                <form id="comment-form" data-id="${esc(p.id)}" style="display:grid;gap:8px;margin-bottom:18px">
                  <div class="news-grid-2">
                    <input name="name" placeholder="Your name *" required>
                    <input name="contact" placeholder="Email (optional, private)">
                  </div>
                  <textarea name="body" placeholder="Write your comment..." required></textarea>
                  <button type="submit" class="btn btn-navy" style="justify-self:start">${esc(t('postComment'))}</button>
                </form>
                <div id="comments-list">${renderCommentsList()}</div>
              </section>` : ''}
          </article>

          <aside class="no-print" style="display:grid;gap:18px">
            <div class="panel">
              <h3 style="margin:0 0 10px;font-family:var(--font-serif);font-size:19px;border-bottom:2px solid var(--red);padding-bottom:6px">${esc(t('relatedNews'))}</h3>
              ${related.map(r => `
                <a href="${esc(artUrl(r))}" data-nav="${esc(artUrl(r))}" class="story-row">
                  <div class="thumb-wrap">${mediaEl(r)}</div>
                  <div>
                    <span class="kicker">${esc(catLabel(r.catSlug))}</span>
                    <h4>${esc(artTitle(r))}</h4>
                    <time>${esc(fmtIstShortDate(r.createdAt))}</time>
                  </div>
                </a>`).join('')}
            </div>
          </aside>
        </div>
      </main>`
  }

  // Citizen Desk / Public Interaction Page
  function renderSubmit() {
    return `
      <main id="main-content" class="container main-content" style="padding-top:22px">
        <div class="ed-section-head">
          <h1 class="ed-section-title" style="font-size:28px">${esc(t('submitNews'))}</h1>
          <span class="ed-section-rule"></span>
        </div>
        <div class="article-page">
          <form id="citizen-form" class="article-main">
            <h2 style="margin-top:0;font-family:var(--font-serif)">${esc(t('submitTitle'))}</h2>
            <p class="muted" style="font-size:13.5px">All public submissions enter our editorial review queue before verification or publication. Never include passwords, banking details, or private medical records.</p>
            <div class="news-grid-2">
              <div>
                <label class="field-label">Submission Type</label>
                <select name="type">
                  <option value="problem">Local Public Problem</option>
                  <option value="citizen_news">Citizen Journalism Report</option>
                  <option value="tip">Anonymous Investigative Tip</option>
                  <option value="misinfo">Report Misinformation / Fake News</option>
                  <option value="feedback">Reader Feedback</option>
                  <option value="contact">Contact Newsroom</option>
                </select>
              </div>
              <div>
                <label class="field-label">District</label>
                <select name="district">${state.data.districts.map(d => `<option value="${esc(d.name_en)}">${esc(d.name_en)}</option>`).join('')}</select>
              </div>
            </div>
            <div class="news-grid-2">
              <div>
                <label class="field-label">Mandal / Area</label>
                <input name="mandal" placeholder="e.g. Kukatpally, Hanumakonda">
              </div>
              <div>
                <label class="field-label">Category</label>
                <input name="category" placeholder="Roads, Water, Land, Education...">
              </div>
            </div>
            <label class="field-label">Headline / Subject *</label>
            <input name="title" required placeholder="Brief clear summary">
            <label class="field-label">Full Details *</label>
            <textarea name="description" rows="5" required placeholder="Describe what happened, where, when, and who is affected..."></textarea>
            <label class="field-label">Supporting Photo (PNG/JPEG/WEBP, max 4 MB)</label>
            <input type="file" id="cit-file" accept="image/png,image/jpeg,image/webp">
            <div id="cit-uploaded" class="muted" style="font-size:12px;margin:4px 0"></div>
            <label class="row" style="margin:10px 0;font-size:13.5px;font-weight:600">
              <input type="checkbox" name="anonymous" id="cit-anon" style="width:auto">
              <span>${esc(t('anonymousTip'))} (Your name and contact will not be stored)</span>
            </label>
            <div id="cit-identity" class="news-grid-2">
              <div>
                <label class="field-label">Your Name</label>
                <input name="name" placeholder="Optional">
              </div>
              <div>
                <label class="field-label">Phone or Email (for verification only)</label>
                <input name="contact" placeholder="Private, never published">
              </div>
            </div>
            <button type="submit" class="btn btn-primary btn-lg" style="margin-top:12px">Submit to Editorial Review Queue</button>
            <div id="cit-result" style="margin-top:14px"></div>
          </form>

          <aside class="panel">
            <h3 style="margin-top:0;font-family:var(--font-serif)">${esc(t('trackSubmission'))}</h3>
            <form id="track-form" style="display:grid;gap:8px">
              <input name="id" placeholder="e.g. TE-2026-1001" required>
              <button type="submit" class="btn btn-navy">Check Status</button>
            </form>
            <div id="track-result" style="margin-top:12px"></div>
          </aside>
        </div>
      </main>`
  }

  // Dynamic Organization & Policy Pages (delegates to public/pages.js)
  function renderStaticPage(slug) {
    const org = state.orgData
    const P = window.TE_PAGES
    if (!P || !org) {
      if (P) P.loadOrg().then(d => { state.orgData = d; render() }).catch(() => {})
      return `<main id="main-content" class="container main-content" style="padding:36px 0"><div class="skeleton" style="height:180px;margin-bottom:16px"></div><div class="skeleton" style="height:260px"></div></main>`
    }
    if (slug === 'about') return P.renderAbout(org)
    if (slug === 'contact') return P.renderContact(org)
    if (slug === 'team') return P.renderTeam(org, state.data.districts)
    if (slug === 'advertise') return P.renderAdvertise(org)
    if (slug === 'careers') return P.renderCareers(org, state.data.districts)
    if (slug === 'social') return P.renderSocial(org)
    if (slug === 'rss') return P.renderRssPage(state.data.categories, state.data.districts)
    return P.renderPolicyPage(org, slug)
  }

  // Modal helpers (Search, Notifications, Bookmarks, District Picker, Poster Studio, Error Report)
  function openModal(html) {
    $('modal-body').innerHTML = html
    if (!$('modal').open) $('modal').showModal()
  }

  function openSearchModal() {
    openModal(`
      <h2 style="font-family:var(--font-serif);margin:0 0 12px">${esc(t('search'))}</h2>
      <div class="row" style="gap:8px">
        <input id="search-input" type="search" placeholder="${esc(t('searchPlaceholder'))}" autofocus style="flex:1">
        <button type="button" class="btn btn-navy btn-sm" id="search-voice-btn" title="Voice Search">${I.mic}</button>
      </div>
      <div id="search-results" style="margin-top:12px"></div>
    `)
    const run = () => {
      const q = ($('search-input').value || '').toLowerCase().trim()
      const hits = state.data.posts.filter(p => !q || `${artTitle(p)} ${artBody(p)} ${p.district} ${p.catSlug}`.toLowerCase().includes(q)).slice(0, 12)
      $('search-results').innerHTML = hits.length
        ? hits.map(p => `<a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" class="story-row" onclick="$('modal').close()"><div class="thumb-wrap">${mediaEl(p)}</div><div><span class="kicker">${esc(catLabel(p.catSlug))}</span><h4>${esc(artTitle(p))}</h4><time>${esc(distLabel(p.district))}</time></div></a>`).join('')
        : `<p class="muted">${esc(t('noResults'))}</p>`
    }
    $('search-input').oninput = run
    $('search-voice-btn')?.addEventListener('click', () => {
      window.ECHO_VOICE?.startVoiceSearch(q => { $('search-input').value = q; run() })
    })
    run()
  }

  function renderSearchPage() {
    const qInit = new URLSearchParams(location.search).get('q') || ''
    return `
      <main id="main-content" class="container main-content" style="padding-top:22px">
        <div class="ed-section-head"><h1 class="ed-section-title" style="font-size:28px">${esc(t('search'))}</h1><span class="ed-section-rule"></span></div>
        <div class="panel" style="margin-bottom:16px">
          <div class="row wrap" style="gap:8px">
            <input id="pg-search-q" type="search" value="${esc(qInit)}" placeholder="${esc(t('searchPlaceholder'))}" style="flex:1;min-width:220px">
            <button type="button" class="btn btn-navy" id="pg-search-voice">${I.mic} Voice</button>
          </div>
        </div>
        <div id="pg-search-out" class="news-grid-3"></div>
      </main>`
  }

  function renderArchivePage() {
    const hist = JSON.parse(localStorage.teReadHistory || '[]')
    const followD = JSON.parse(localStorage.teFollowDist || '[]')
    const byDate = {}
    state.data.posts.forEach(p => {
      const k = new Date(p.createdAt || Date.now()).toISOString().slice(0, 10)
      ;(byDate[k] = byDate[k] || []).push(p)
    })
    return `
      <main id="main-content" class="container main-content" style="padding-top:22px">
        <div class="ed-section-head"><h1 class="ed-section-title" style="font-size:28px">News Archive &amp; Reading History</h1><span class="ed-section-rule"></span></div>
        ${followD.length ? `<div class="panel" style="margin-bottom:14px"><strong>Followed Districts:</strong> ${followD.map(d => `<span class="badge badge-navy" style="margin-left:6px">${esc(distLabel(d))}</span>`).join('')}</div>` : ''}
        ${hist.length ? `<div class="panel" style="margin-bottom:14px"><h3 style="margin-top:0;font-family:var(--font-serif)">Continue Reading</h3><div class="news-grid-3">${hist.slice(0, 3).map(h => {
          const p = state.data.posts.find(x => x.id === h.id)
          return p ? `<a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" class="story-card"><div class="thumb-wrap">${mediaEl(p)}</div><span class="kicker">${esc(catLabel(p.catSlug))}</span><h3>${esc(artTitle(p))}</h3></a>` : ''
        }).join('')}</div></div>` : ''}
        ${Object.entries(byDate).sort((a, b) => b[0].localeCompare(a[0])).map(([dt, list]) => `
          <div class="panel" style="margin-bottom:12px">
            <h3 style="margin-top:0;font-family:var(--font-serif)">${esc(dt)} (${list.length})</h3>
            ${list.map(p => `<div class="row spread" style="padding:8px 0;border-bottom:1px solid var(--border)"><a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" style="font-weight:600">${esc(artTitle(p))}</a><small class="muted">${esc(distLabel(p.district))}</small></div>`).join('')}
          </div>`).join('')}
      </main>`
  }

  // TE Radio — Audio News Bulletin Player (Web Speech API)
  function renderRadio() {
    const list = state.data.posts.slice(0, 8)
    return `
      <main id="main-content" class="container main-content" style="padding-top:22px">
        <div class="ed-section-head">
          <h1 class="ed-section-title" style="font-size:28px">TE Radio — Audio News Bulletin</h1>
          <span class="ed-section-rule"></span>
        </div>
        <div class="te-radio-hero">
          <div class="row" style="gap:16px;flex-wrap:wrap">
            <img src="/assets/te-watermark.svg" alt="TE NEWS" style="height:44px">
            <div>
              <span class="badge">AUDIO BULLETIN</span>
              <h2 style="margin:6px 0 2px;font-family:var(--font-serif);color:#fff;font-size:26px" id="radio-now-title">${esc(list[0] ? artTitle(list[0]) : 'Ready to play')}</h2>
              <small style="color:#CBD5E1">Reads today’s top Telangana Echo headlines in Telugu, English, or Hindi using your device’s voice engine.</small>
            </div>
          </div>
          <div class="row wrap" style="margin-top:18px;gap:10px">
            <button type="button" class="btn btn-primary btn-lg" id="radio-play">${I.play} Play Bulletin</button>
            <button type="button" class="btn btn-on-dark" id="radio-stop">Stop</button>
            <select id="radio-lang" style="width:auto;background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.22);margin:0">
              <option value="te-IN" ${state.lang === 'te' ? 'selected' : ''} style="color:#111">తెలుగు (Telugu)</option>
              <option value="en-IN" ${state.lang === 'en' ? 'selected' : ''} style="color:#111">English (India)</option>
              <option value="hi-IN" ${state.lang === 'hi' ? 'selected' : ''} style="color:#111">हिन्दी (Hindi)</option>
            </select>
            <select id="radio-rate" style="width:auto;background:rgba(255,255,255,.1);color:#fff;border-color:rgba(255,255,255,.22);margin:0">
              <option value="0.9" style="color:#111">0.9x</option>
              <option value="1" selected style="color:#111">1.0x</option>
              <option value="1.15" style="color:#111">1.15x</option>
            </select>
          </div>
        </div>
        <div class="panel" style="margin-top:18px">
          <h3 style="margin-top:0;font-family:var(--font-serif)">Today’s Headline Queue</h3>
          ${list.map((p, i) => `
            <div class="row spread" style="padding:11px 0;border-bottom:1px solid var(--border);gap:12px">
              <div><span class="kicker">${i + 1}. ${esc(catLabel(p.catSlug))} • ${esc(distLabel(p.district))}</span><div style="font-weight:700">${esc(artTitle(p))}</div></div>
              <button type="button" class="btn btn-outline btn-sm" data-radio-idx="${i}">${I.volume} Play</button>
            </div>`).join('')}
        </div>
      </main>`
  }

  function openPosterModal(post, defaultFormat = 'ig_square') {
    if (!window.TE_POSTER || !post) return
    const formats = window.TE_POSTER.FORMATS
    const primaryH = state.lang === 'te' ? (post.te?.[0] || post.en?.[0] || '') : state.lang === 'hi' ? (post.hi?.[0] || post.en?.[0] || '') : (post.en?.[0] || post.te?.[0] || '')
    const secondaryH = state.lang === 'te' ? (post.en?.[0] || '') : (post.te?.[0] || '')
    openModal(`
      <h2 style="font-family:var(--font-serif);margin:0 0 12px">${esc(t('sharePoster'))} &amp; ${esc(t('clipping'))}</h2>
      <div class="poster-studio">
        <div style="display:grid;gap:7px">
          <label class="field-label">Format</label>
          <select id="ps-format">${Object.entries(formats).map(([k, v]) => `<option value="${k}" ${k === defaultFormat ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}</select>
          <label class="field-label">Primary Headline</label>
          <textarea id="ps-head" rows="2">${esc(primaryH)}</textarea>
          <label class="field-label">Second Headline (Bilingual Clipping: TE / EN)</label>
          <input id="ps-sec-head" value="${esc(secondaryH)}" placeholder="Optional second-language headline">
          <label class="field-label">Article Description</label>
          <textarea id="ps-body" rows="3">${esc(excerpt(post, 260))}</textarea>
          <label class="field-label">Category / Tag</label>
          <input id="ps-cat" value="${esc(catLabel(post.catSlug))}">
          <label class="field-label">Reporter</label>
          <input id="ps-rep" value="${esc(post.author || 'TE NEWS')}">
          <label class="field-label">Background Color</label>
          <input id="ps-bg" type="color" value="#071B38" style="height:36px;width:100%">
          <label class="row"><input id="ps-qr" type="checkbox" checked style="width:auto"><span>Include Article QR</span></label>
          <div class="row wrap" style="margin-top:8px;gap:6px">
            <button type="button" class="btn btn-primary btn-sm" id="ps-dl-png">PNG</button>
            <button type="button" class="btn btn-outline btn-sm" id="ps-dl-jpg">JPEG</button>
            <button type="button" class="btn btn-navy btn-sm" id="ps-dl-pdf">${I.print} PDF</button>
            <a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(primaryH + ' ' + location.origin + artUrl(post))}">${I.wa} WhatsApp</a>
          </div>
        </div>
        <div class="poster-canvas-wrap">
          <canvas id="ps-canvas"></canvas>
        </div>
      </div>
    `)
    const draw = () => {
      window.TE_POSTER.renderPoster($('ps-canvas'), {
        format: $('ps-format').value,
        headline: $('ps-head').value,
        secondaryHeadline: $('ps-sec-head').value,
        body: $('ps-body').value,
        category: $('ps-cat').value,
        reporter: $('ps-rep').value,
        location: distLabel(post.district),
        date: fmtIstShortDate(post.createdAt),
        img: post.img,
        bgColor: $('ps-bg').value,
        showQr: $('ps-qr').checked,
        url: location.origin + artUrl(post)
      })
    }
    ;['ps-format', 'ps-head', 'ps-sec-head', 'ps-body', 'ps-cat', 'ps-rep', 'ps-bg', 'ps-qr'].forEach(id => $(id).addEventListener('input', draw))
    $('ps-dl-png').onclick = () => window.TE_POSTER.downloadCanvas($('ps-canvas'), `te-${post.slug}-${$('ps-format').value}.png`, 'image/png')
    $('ps-dl-jpg').onclick = () => window.TE_POSTER.downloadCanvas($('ps-canvas'), `te-${post.slug}-${$('ps-format').value}.jpg`, 'image/jpeg')
    $('ps-dl-pdf').onclick = () => window.TE_POSTER.printClippingCanvas($('ps-canvas'), artTitle(post))
    draw()
  }

  function openDistrictPicker() {
    openModal(`
      <h2 style="font-family:var(--font-serif);margin:0 0 12px">${esc(t('districts'))}</h2>
      <div class="district-chips">
        <button type="button" class="district-chip ${state.district === 'All' ? 'active' : ''}" data-pick-dist="All">${esc(t('allTelangana'))}</button>
        ${state.data.districts.map(d => `<button type="button" class="district-chip ${state.district === d.name_en ? 'active' : ''}" data-pick-dist="${esc(d.name_en)}">${esc(state.lang === 'te' ? d.name_te : state.lang === 'hi' ? d.name_hi : d.name_en)}</button>`).join('')}
      </div>
    `)
    document.querySelectorAll('[data-pick-dist]').forEach(btn => {
      btn.onclick = () => {
        state.district = btn.dataset.pickDist
        localStorage.teDistrict = state.district
        $('modal').close()
        fetchWeather()
        render()
      }
    })
  }

  function openDrawer() {
    const dr = $('drawer')
    dr.classList.remove('hidden')
    dr.removeAttribute('inert')
    dr.removeAttribute('aria-hidden')
    dr.innerHTML = `
      <div class="drawer-backdrop" id="drawer-close-bg"></div>
      <div class="drawer-panel">
        <div class="drawer-head">
          <div class="row"><img src="/logo.svg" width="34" height="34" alt="TE"><strong style="font-family:var(--font-serif);font-size:18px">Telangana Echo</strong></div>
          <button type="button" id="drawer-close-btn" style="font-size:24px;width:34px;height:34px">×</button>
        </div>
        <div class="drawer-body">
          <div class="row wrap">
            <button type="button" class="btn btn-outline btn-sm" id="dr-search">${I.search} ${esc(t('search'))}</button>
            <button type="button" class="btn btn-outline btn-sm" id="dr-saved">${I.bookmark} ${state.bookmarks.length}</button>
            <button type="button" class="btn btn-outline btn-sm" id="dr-theme">${state.theme === 'dark' ? I.sun : I.moon}</button>
          </div>
          <strong style="font-size:11px;text-transform:uppercase;color:var(--muted);letter-spacing:.08em">Categories (${state.data.categories.length})</strong>
          <div class="drawer-cat-list">
            ${state.data.categories.map(c => `<button type="button" data-dr-nav="/category/${esc(c.slug)}">${esc(state.lang === 'te' ? c.name_te : state.lang === 'hi' ? c.name_hi : c.name_en)}</button>`).join('')}
          </div>
          <a href="/submit" data-dr-nav="/submit" class="btn btn-primary">${esc(t('submitNews'))}</a>
          <a href="/admin/login" class="btn btn-outline">${esc(t('adminLogin'))}</a>
        </div>
      </div>`
    const close = () => {
      if (dr.contains(document.activeElement)) {
        document.activeElement.blur?.()
        $('btn-open-drawer')?.focus?.({ preventScroll: true })
      }
      dr.classList.add('hidden')
      dr.setAttribute('inert', '')
      dr.removeAttribute('aria-hidden')
    }
    $('drawer-close-bg').onclick = close
    $('drawer-close-btn').onclick = close
    $('dr-search').onclick = () => { close(); openSearchModal() }
    $('dr-theme').onclick = () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; localStorage.teTheme = state.theme; applyThemeAndLang(); close(); render() }
    $('dr-saved').onclick = () => {
      close()
      const saved = state.data.posts.filter(p => state.bookmarks.includes(p.id))
      openModal(`<h2 style="font-family:var(--font-serif);margin:0 0 12px">${esc(t('savedArticles'))}</h2>${saved.length ? saved.map(p => `<a href="${esc(artUrl(p))}" class="story-row" data-nav="${esc(artUrl(p))}" onclick="$('modal').close()"><div class="thumb-wrap">${mediaEl(p)}</div><div><h4>${esc(artTitle(p))}</h4></div></a>`).join('') : '<p class="muted">No saved articles yet.</p>'}`)
    }
    dr.querySelectorAll('[data-dr-nav]').forEach(el => {
      el.onclick = e => { e.preventDefault(); close(); navigate(el.dataset.drNav) }
    })
  }

  // Main Render
  function render() {
    if (!state.data) return
    applyThemeAndLang()
    const r = state.route
    let view = ''
    if (r.page === 'home') view = renderHome()
    else if (r.page === 'category') view = renderCategory(r.param)
    else if (r.page === 'districts') view = renderDistricts()
    else if (r.page === 'live') view = renderLive()
    else if (r.page === 'epaper') view = renderEpaper()
    else if (r.page === 'article') view = renderArticle(r.param)
    else if (r.page === 'submit') view = renderSubmit()
    else if (r.page === 'radio') view = renderRadio()
    else if (r.page === 'hyperlocal') {
      if (window.TE_V4_PAGES) { window.TE_V4_PAGES.loadLocations().then(() => { if (!state._v4LocDone) { state._v4LocDone = true; render() } }); view = window.TE_V4_PAGES.renderHyperlocal(state.data.posts, r.param, state.lang) }
    }
    else if (r.page === 'citizen') {
      if (window.TE_V4_PAGES) { window.TE_V4_PAGES.loadPublicIssues().then(() => { if (!state._v4IssDone) { state._v4IssDone = true; render() } }); view = window.TE_V4_PAGES.renderCitizenHub(state.data.districts) }
    }
    else if (r.page === 'listen') {
      if (window.TE_V4_PAGES) { window.TE_V4_PAGES.loadPrefs().then(() => { if (!state._v4PrefDone) { state._v4PrefDone = true; render() } }); view = window.TE_V4_PAGES.renderListenPro(state.data.posts, r.param, state.lang) }
    }
    else if (r.page === 'account') {
      if (window.TE_V4_PAGES) { window.TE_V4_PAGES.loadPrefs().then(() => { if (!state._v4PrefDone) { state._v4PrefDone = true; render() } }); view = window.TE_V4_PAGES.renderReaderAccount(state.data.districts, state.data.categories, state.data.posts) }
    }
    else if (r.page === 'search') view = renderSearchPage()
    else if (r.page === 'archive') view = renderArchivePage()
    else if (r.page === 'track') view = window.TE_PAGES ? window.TE_PAGES.renderTrackPage() : ''
    else if (r.page === 'author') view = state.authorData && window.TE_PAGES ? window.TE_PAGES.renderAuthorProfile(state.authorData) : '<main class="container" style="padding:40px 0"><div class="skeleton" style="height:220px"></div></main>'
    else if (r.page === 'job') view = state.jobData && window.TE_PAGES ? window.TE_PAGES.renderJobDetail(state.jobData, state.data.districts) : '<main class="container" style="padding:40px 0"><div class="skeleton" style="height:220px"></div></main>'
    else if (r.page === 'static') view = renderStaticPage(r.param)
    else view = renderHome()

    $('app').innerHTML = renderHeader() + view + renderFooter()
    bindEvents()
    if (window.TE_PAGES && ['static', 'track', 'author', 'job'].includes(r.page)) {
      window.TE_PAGES.bindDynamicEvents()
    }
    if (window.TE_V4_PAGES && ['hyperlocal', 'citizen', 'listen', 'account'].includes(r.page)) {
      window.TE_V4_PAGES.bindV4Events(state.data.posts)
    }
  }

  function bindEvents() {
    // Global SPA nav links (schedule render cleanly after click finishes)
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        const dest = el.dataset.nav
        requestAnimationFrame(() => navigate(dest))
      })
    })
    // Language switcher
    document.querySelectorAll('[data-lang]').forEach(btn => {
      btn.onclick = () => {
        state.lang = btn.dataset.lang
        localStorage.teLang = state.lang
        requestAnimationFrame(render)
      }
    })
    // Theme swatches, scroll arrows & drag-to-scroll nav
    document.querySelectorAll('[data-set-theme]').forEach(b => {
      b.onclick = () => {
        state.theme = b.dataset.setTheme
        localStorage.teTheme = state.theme
        render()
        toast(`Theme switched: ${b.title}`)
      }
    })
    $('btn-install-pwa')?.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt()
        deferredInstallPrompt = null
      } else {
        toast('Use your browser menu → "Add to Home Screen" / "Install Telangana Echo".')
      }
    })
    const navStrip = $('primary-nav-links')
    if (navStrip) {
      $('nav-scroll-left')?.addEventListener('click', () => navStrip.scrollBy({ left: -240, behavior: 'smooth' }))
      $('nav-scroll-right')?.addEventListener('click', () => navStrip.scrollBy({ left: 240, behavior: 'smooth' }))
      navStrip.addEventListener('wheel', e => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          navStrip.scrollLeft += e.deltaY
          e.preventDefault()
        }
      }, { passive: false })
      let dragging = false, startX = 0, startL = 0
      navStrip.addEventListener('pointerdown', e => { dragging = true; startX = e.clientX; startL = navStrip.scrollLeft; navStrip.classList.add('is-dragging') })
      navStrip.addEventListener('pointermove', e => { if (dragging) navStrip.scrollLeft = startL - (e.clientX - startX) })
      const stopDrag = () => { dragging = false; navStrip.classList.remove('is-dragging') }
      navStrip.addEventListener('pointerup', stopDrag)
      navStrip.addEventListener('pointercancel', stopDrag)
    }
    // TE Pillars easy left/right scroll (mobile touch + arrows + drag + wheel)
    const pillarsBar = $('te-pillars-bar')
    if (pillarsBar) {
      $('pillars-left')?.addEventListener('click', () => pillarsBar.scrollBy({ left: -220, behavior: 'smooth' }))
      $('pillars-right')?.addEventListener('click', () => pillarsBar.scrollBy({ left: 220, behavior: 'smooth' }))
      pillarsBar.addEventListener('wheel', e => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          pillarsBar.scrollLeft += e.deltaY
          e.preventDefault()
        }
      }, { passive: false })
      let pDrag = false, pX = 0, pL = 0
      pillarsBar.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { pDrag = true; pX = e.clientX; pL = pillarsBar.scrollLeft } })
      pillarsBar.addEventListener('pointermove', e => { if (pDrag) pillarsBar.scrollLeft = pL - (e.clientX - pX) })
      const stopP = () => { pDrag = false }
      pillarsBar.addEventListener('pointerup', stopP)
      pillarsBar.addEventListener('pointercancel', stopP)
    }
    // Real scannable ISO QR code on e-Paper footer (deferred to avoid forced reflow)
    const npQr = $('np-qr-canvas')
    if (npQr && window.TE_POSTER?.drawQrMatrix) {
      requestAnimationFrame(() => window.TE_POSTER.drawQrMatrix(npQr.getContext('2d'), location.href, 4, 4, 48))
    }
    // Quick card Listen & Universal Share Sheet
    document.querySelectorAll('[data-quick-listen]').forEach(btn => {
      btn.onclick = e => {
        e.preventDefault(); e.stopPropagation()
        const post = state.data.posts.find(x => x.id === btn.dataset.quickListen)
        if (post && window.ECHO_VOICE) {
          const code = state.lang === 'te' ? 'te-IN' : state.lang === 'hi' ? 'hi-IN' : 'en-IN'
          window.ECHO_VOICE.playArticle(post, code, state.data.posts.filter(x => x.id !== post.id).slice(0, 5))
          toast('Echo Voice playing…')
        }
      }
    })
    document.querySelectorAll('[data-quick-share]').forEach(btn => {
      btn.onclick = e => {
        e.preventDefault(); e.stopPropagation()
        const post = state.data.posts.find(x => x.id === btn.dataset.quickShare)
        if (!post) return
        const fullUrl = location.origin + artUrl(post)
        const titleTxt = artTitle(post)
        openModal(`
          <h2 style="font-family:var(--font-serif);margin:0 0 6px">Share Story</h2>
          <p class="muted" style="font-size:13px;margin:0 0 12px">${esc(titleTxt)}</p>
          <div class="share-grid">
            <a class="share-chip sc-wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(titleTxt + ' — ' + fullUrl)}">${I.wa} WhatsApp</a>
            <a class="share-chip sc-tg" target="_blank" rel="noopener" href="https://t.me/share/url?url=${encodeURIComponent(fullUrl)}&text=${encodeURIComponent(titleTxt)}">${I.tg} Telegram</a>
            <a class="share-chip sc-fb" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fullUrl)}">${I.fb} Facebook</a>
            <a class="share-chip sc-x" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=${encodeURIComponent(fullUrl)}&text=${encodeURIComponent(titleTxt)}">${I.x} X</a>
            <a class="share-chip sc-em" href="mailto:?subject=${encodeURIComponent(titleTxt)}&body=${encodeURIComponent(excerpt(post, 180) + '\n\n' + fullUrl)}">${I.mail} Email</a>
            <button type="button" class="share-chip sc-ig" id="qs-poster">${I.ig} Poster Card</button>
            <button type="button" class="share-chip sc-pdf" id="qs-clip">${I.paper} Clipping PDF</button>
            <button type="button" class="share-chip sc-cp" id="qs-copy">${I.share} Copy Link</button>
          </div>
          ${navigator.share ? `<button type="button" class="btn btn-navy" id="qs-native" style="width:100%;margin-top:12px">More Apps (System Share)</button>` : ''}
        `)
        $('qs-copy')?.addEventListener('click', () => { navigator.clipboard?.writeText(fullUrl); toast('Article link copied!') })
        $('qs-poster')?.addEventListener('click', () => openPosterModal(post, 'ig_square'))
        $('qs-clip')?.addEventListener('click', () => openPosterModal(post, 'clipping'))
        $('qs-native')?.addEventListener('click', () => navigator.share({ title: titleTxt, text: excerpt(post, 140), url: fullUrl }).catch(() => {}))
      }
    })
    document.querySelectorAll('[data-tts-lang]').forEach(btn => {
      btn.onclick = () => {
        const post = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
        if (post && window.ECHO_VOICE) {
          window.ECHO_VOICE.playArticle(post, btn.dataset.ttsLang, state.data.posts.filter(p => p.id !== post.id).slice(0, 5))
        }
      }
    })
    $('btn-share-ig')?.addEventListener('click', () => {
      const post = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
      if (post) openPosterModal(post, 'ig_square')
    })
    $('btn-share-clip')?.addEventListener('click', () => {
      const post = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
      if (post) openPosterModal(post, 'clipping')
    })

    // Theme, search, notifications, drawer, district picker
    $('btn-theme')?.addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; localStorage.teTheme = state.theme; render() })
    $('btn-search')?.addEventListener('click', openSearchModal)
    $('btn-open-drawer')?.addEventListener('click', openDrawer)
    $('btn-mnav-more')?.addEventListener('click', openDrawer)
    $('btn-district-picker')?.addEventListener('click', openDistrictPicker)
    $('btn-all-districts')?.addEventListener('click', openDistrictPicker)
    $('btn-notif')?.addEventListener('click', () => {
      const all = buildNotifications()
      const drawNotif = filter => {
        const list = filter === 'all' ? all : all.filter(n => n.type === filter)
        $('notif-list').innerHTML = list.length
          ? list.slice(0, 20).map(n => `
              <a href="${esc(n.url)}" data-notif-go="${esc(n.url)}" class="notif-item">
                <div class="thumb-wrap">${mediaEl({ img: n.img, en: [n.title] })}</div>
                <div>
                  <span class="badge ${n.type === 'live' ? 'badge-green' : n.type === 'epaper' ? 'badge-navy' : n.type === 'published' ? 'badge-blue' : ''}" style="font-size:9.5px">${esc(n.badge)}</span>
                  <div style="font-weight:700;font-size:13.5px;line-height:1.3;margin-top:3px">${esc(n.title)}</div>
                  <small class="muted">${esc(n.sub)} • ${esc(fmtIstFull(n.ts))}</small>
                </div>
              </a>`).join('')
          : '<p class="muted">No updates in this filter.</p>'
        document.querySelectorAll('[data-notif-go]').forEach(a => a.onclick = e => {
          e.preventDefault(); $('modal').close(); navigate(a.dataset.notifGo)
        })
      }
      openModal(`
        <div class="row spread wrap" style="margin-bottom:10px">
          <h2 style="font-family:var(--font-serif);margin:0">${esc(t('notifications'))} — Live Feed</h2>
          <button type="button" class="btn btn-outline btn-sm" id="notif-mark-read">Mark all read</button>
        </div>
        <div class="notif-tabs">
          ${[['all', 'All'], ['breaking', 'Breaking'], ['published', 'Published'], ['live', 'Live TV'], ['epaper', 'e-Paper']].map(([k, lbl]) => `<button type="button" class="btn btn-sm ${k === 'all' ? 'btn-navy' : 'btn-outline'}" data-ntab="${k}">${lbl}</button>`).join('')}
        </div>
        <div id="notif-list"></div>
      `)
      document.querySelectorAll('[data-ntab]').forEach(b => b.onclick = () => {
        document.querySelectorAll('[data-ntab]').forEach(x => x.className = 'btn btn-sm btn-outline')
        b.className = 'btn btn-sm btn-navy'
        drawNotif(b.dataset.ntab)
      })
      $('notif-mark-read').onclick = () => {
        localStorage.teNotifSeenAt = String(Date.now())
        state.hasUnreadNotif = false
        render()
        $('modal').close()
        toast('All notifications marked as read.')
      }
      drawNotif('all')
    })

    // Ticker controls
    $('tick-prev')?.addEventListener('click', () => { state.tickerIdx = Math.max(0, state.tickerIdx - 1); render() })
    $('tick-next')?.addEventListener('click', () => { state.tickerIdx += 1; render() })
    $('tick-pause')?.addEventListener('click', () => { state.tickerPaused = !state.tickerPaused; render() })

    // District chips inline
    document.querySelectorAll('[data-district]').forEach(btn => {
      btn.onclick = () => { state.district = btn.dataset.district; localStorage.teDistrict = state.district; fetchWeather(); render() }
    })

    // Poll voting
    document.querySelectorAll('[data-poll]').forEach(btn => {
      btn.onclick = async () => {
        const pollId = btn.dataset.poll, optionId = btn.dataset.opt
        if (state.votes[pollId]) return toast('You already voted in this poll.')
        const r = await fetch('/api/poll/vote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pollId, optionId }) })
        if (r.ok) {
          const updated = await r.json()
          state.votes[pollId] = optionId
          localStorage.teVotes = JSON.stringify(state.votes)
          const idx = state.data.polls.findIndex(x => x.id === pollId)
          if (idx >= 0) state.data.polls[idx] = updated
          toast('Vote recorded. Thank you!')
          render()
        }
      }
    })

    // Newsletter
    $('newsletter-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const email = e.target.email.value.trim()
      const r = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, district: state.district, lang: state.lang }) })
      toast(r.ok ? 'Subscribed to Telangana Echo briefing!' : 'Enter a valid email address.')
      if (r.ok) e.target.reset()
    })

    // Live TV bindings
    document.querySelectorAll('[data-livetab]').forEach(b => b.onclick = () => { state.liveTab = b.dataset.livetab; render() })
    // TE Radio bindings
    const speakItem = idx => {
      if (!('speechSynthesis' in window)) return toast('Audio speech not supported in this browser.')
      const list = state.data.posts.slice(0, 8)
      const p = list[idx]
      if (!p) return
      speechSynthesis.cancel()
      const langCode = $('radio-lang')?.value || 'en-IN'
      const useKey = langCode.startsWith('te') ? 'te' : langCode.startsWith('hi') ? 'hi' : 'en'
      const titleTxt = p[useKey]?.[0] || p.en[0] || p.te[0]
      const bodyTxt = (p[useKey]?.[1] || p.en[1] || p.te[1]).slice(0, 600)
      if ($('radio-now-title')) $('radio-now-title').textContent = titleTxt
      const u = new SpeechSynthesisUtterance(`${titleTxt}. ${bodyTxt}`)
      u.lang = langCode
      u.rate = Number($('radio-rate')?.value || 1)
      u.onend = () => { if (idx + 1 < list.length) speakItem(idx + 1) }
      speechSynthesis.speak(u)
      toast(`Playing bulletin #${idx + 1}…`)
    }
    $('radio-play')?.addEventListener('click', () => speakItem(0))
    $('radio-stop')?.addEventListener('click', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); toast('Radio stopped.') })
    document.querySelectorAll('[data-radio-idx]').forEach(b => b.onclick = () => speakItem(Number(b.dataset.radioIdx)))
    $('btn-live-fs')?.addEventListener('click', () => $('live-stage')?.requestFullscreen?.())
    $('btn-live-pip')?.addEventListener('click', () => $('hls-video')?.requestPictureInPicture?.())
    $('live-chat-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const fd = new FormData(e.target)
      const r = await fetch('/api/live/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: fd.get('name'), message: fd.get('message') }) })
      const j = await r.json()
      toast(r.ok ? j.message : j.error)
      if (r.ok) e.target.reset()
    })

    // Initialize HLS if Live & HLS configured
    const hlsVideo = $('hls-video')
    const hlsUrl = state.data.settings.liveHlsUrl
    if (hlsVideo && hlsUrl && state.data.settings.liveStatus === 'live') {
      if (hlsVideo.canPlayType('application/vnd.apple.mpegurl')) {
        hlsVideo.src = hlsUrl
      } else {
        const sc = document.createElement('script')
        sc.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js'
        sc.onload = () => {
          if (window.Hls?.isSupported()) {
            const hls = new window.Hls()
            hls.loadSource(hlsUrl)
            hls.attachMedia(hlsVideo)
            hls.on(window.Hls.Events.ERROR, (_, data) => {
              if (data.fatal) setTimeout(() => hls.startLoad(), 4000)
            })
          }
        }
        document.head.appendChild(sc)
      }
    }

    // e-Paper bindings
    document.querySelectorAll('[data-eptab]').forEach(b => b.onclick = () => { state.epaperTab = b.dataset.eptab; render() })
    document.querySelectorAll('[data-ep-id]').forEach(b => b.onclick = () => { state.epaperId = b.dataset.epId; state.epaperPage = 1; state.epaperTab = 'reader'; render() })
    document.querySelectorAll('[data-ep-page]').forEach(b => b.onclick = () => { state.epaperPage = Number(b.dataset.epPage); render() })
    $('ep-select')?.addEventListener('change', e => { state.epaperId = e.target.value; state.epaperPage = 1; render() })
    $('ep-prev')?.addEventListener('click', () => { state.epaperPage = Math.max(1, state.epaperPage - 1); render() })
    $('ep-next')?.addEventListener('click', () => { state.epaperPage += 1; render() })
    $('ep-zoom-out')?.addEventListener('click', () => { state.epaperZoom = Math.max(0.6, +(state.epaperZoom - 0.15).toFixed(2)); render() })
    $('ep-zoom-in')?.addEventListener('click', () => { state.epaperZoom = Math.min(2, +(state.epaperZoom + 0.15).toFixed(2)); render() })
    $('ep-fullscreen')?.addEventListener('click', () => $('epaper-viewport')?.requestFullscreen?.())
    document.querySelectorAll('[data-brief-lang]').forEach(btn => {
      btn.onclick = () => {
        const list = state.data.posts.slice(0, 6)
        if (list[0] && window.ECHO_VOICE) {
          window.ECHO_VOICE.playArticle(list[0], btn.dataset.briefLang, list.slice(1))
        }
      }
    })
    $('btn-ep-wa')?.addEventListener('click', () => {
      const txt = `తెలంగాణ ఎకో — Telangana Echo Digital e-Paper (${new Date().toLocaleDateString('en-IN')}): ${location.href}`
      window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank', 'noopener')
    })
    $('btn-ep-print')?.addEventListener('click', () => setTimeout(() => window.print(), 20))
    $('btn-ep-share')?.addEventListener('click', () => {
      if (navigator.share) navigator.share({ title: 'Telangana Echo e-Paper', url: location.href }).catch(() => {})
      else { navigator.clipboard?.writeText(location.href); toast('e-Paper link copied!') }
    })
    $('btn-ep-clip')?.addEventListener('click', () => {
      const issue = state.data.ePapers.find(e => e.id === state.epaperId) || state.data.ePapers[0]
      const stories = (issue?.articleIds || []).map(id => state.data.posts.find(p => p.id === id)).filter(Boolean)
      const lead = stories[(state.epaperPage - 1) * 4] || state.data.posts[0]
      openPosterModal(lead, 'clipping')
    })

    // Article reader tools
    $('btn-font-dec')?.addEventListener('click', () => { state.font = Math.max(14, state.font - 2); localStorage.teFont = state.font; applyThemeAndLang() })
    $('btn-font-inc')?.addEventListener('click', () => { state.font = Math.min(26, state.font + 2); localStorage.teFont = state.font; applyThemeAndLang() })
    $('btn-print-art')?.addEventListener('click', () => setTimeout(() => window.print(), 20))
    $('btn-copy-link')?.addEventListener('click', () => { navigator.clipboard?.writeText(location.href); toast('Article link copied!') })
    $('btn-save-art')?.addEventListener('click', e => {
      const id = e.currentTarget.dataset.id
      state.bookmarks = state.bookmarks.includes(id) ? state.bookmarks.filter(x => x !== id) : [...state.bookmarks, id]
      localStorage.teBookmarks = JSON.stringify(state.bookmarks)
      toast(state.bookmarks.includes(id) ? 'Saved to bookmarks!' : 'Removed from bookmarks.')
      render()
    })
    $('btn-tts')?.addEventListener('click', () => {
      const post = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
      if (!post) return
      const langCode = state.lang === 'te' ? 'te-IN' : state.lang === 'hi' ? 'hi-IN' : 'en-IN'
      if (window.ECHO_VOICE) {
        const rest = state.data.posts.filter(p => p.id !== post.id).slice(0, 6)
        window.ECHO_VOICE.playArticle(post, langCode, rest)
        toast('Echo Voice playing…')
      }
    })
    // Record reading history when viewing an article
    if (state.route.page === 'article') {
      const hp = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
      if (hp) {
        const hist = JSON.parse(localStorage.teReadHistory || '[]').filter(x => x.id !== hp.id)
        hist.unshift({ id: hp.id, at: Date.now() })
        localStorage.teReadHistory = JSON.stringify(hist.slice(0, 15))
      }
    }
    // Search page interactive binding
    if ($('pg-search-q')) {
      const drawPgSearch = () => {
        const q = ($('pg-search-q').value || '').toLowerCase().trim()
        const hits = state.data.posts.filter(p => !q || `${artTitle(p)} ${artBody(p)} ${p.district} ${p.catSlug}`.toLowerCase().includes(q))
        $('pg-search-out').innerHTML = hits.length
          ? hits.map(p => `<a href="${esc(artUrl(p))}" data-nav="${esc(artUrl(p))}" class="story-card"><div class="thumb-wrap">${mediaEl(p)}</div><span class="kicker">${esc(catLabel(p.catSlug))}</span><h3>${esc(artTitle(p))}</h3><small class="muted">${esc(distLabel(p.district))}</small></a>`).join('')
          : `<p class="muted">${esc(t('noResults'))}</p>`
        $('pg-search-out').querySelectorAll('[data-nav]').forEach(el => el.onclick = e => { e.preventDefault(); navigate(el.dataset.nav) })
      }
      $('pg-search-q').oninput = drawPgSearch
      $('pg-search-voice')?.addEventListener('click', () => window.ECHO_VOICE?.startVoiceSearch(q => { $('pg-search-q').value = q; drawPgSearch() }))
      drawPgSearch()
    }
    // Article-specific grounded Echo AI helper (strictly derived from article text)
    $('btn-ai-reader')?.addEventListener('click', () => {
      const post = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
      if (!post) return
      const text = artBody(post)
      const sents = text.split(/(?<=[.!?।])\s+/).map(s => s.trim()).filter(s => s.length > 25)
      const keyPts = sents.slice(0, 5)
      const related = state.data.posts.filter(x => x.id !== post.id && (x.catSlug === post.catSlug || x.district === post.district)).slice(0, 3)
      openModal(`
        <h2 style="font-family:var(--font-serif);margin:0 0 6px;color:#7138C8">Echo AI — Article Assistant</h2>
        <p class="muted" style="font-size:12.5px;margin:0 0 12px">Grounded strictly in this published article — no external facts invented.</p>
        <div class="panel" style="background:var(--surface-2);margin-bottom:10px">
          <strong>Key Points (${keyPts.length})</strong>
          <ul style="margin:6px 0 0;padding-left:18px;font-size:13.5px">${keyPts.map(k => `<li style="margin-bottom:5px">${esc(k)}</li>`).join('') || '<li>Read the full article for complete details.</li>'}</ul>
        </div>
        <div class="row wrap" style="gap:6px;margin-bottom:12px">
          <button type="button" class="btn btn-primary btn-sm" id="air-listen">Read Summary Aloud</button>
          <button type="button" class="btn btn-outline btn-sm" id="air-te">Read in తెలుగు</button>
          <button type="button" class="btn btn-outline btn-sm" id="air-hi">Read in हिन्दी</button>
        </div>
        ${related.length ? `<strong>Related Stories</strong><div style="margin-top:6px;display:grid;gap:6px">${related.map(r => `<a href="${esc(artUrl(r))}" data-nav="${esc(artUrl(r))}" onclick="$('modal').close()" style="color:#1D4ED8;font-size:13.5px;font-weight:600">→ ${esc(artTitle(r))}</a>`).join('')}</div>` : ''}
      `)
      $('air-listen')?.addEventListener('click', () => window.ECHO_VOICE?.playArticle(post, state.lang === 'te' ? 'te-IN' : state.lang === 'hi' ? 'hi-IN' : 'en-IN', [], 'summary'))
      $('air-te')?.addEventListener('click', () => window.ECHO_VOICE?.playArticle(post, 'te-IN', [], 'summary'))
      $('air-hi')?.addEventListener('click', () => window.ECHO_VOICE?.playArticle(post, 'hi-IN', [], 'summary'))
    })
    $('btn-quote-share')?.addEventListener('click', () => {
      const sel = String(window.getSelection?.() || '').trim()
      if (!sel) return toast('Highlight any sentence in the article first, then click Quote.')
      const msg = `"${sel}" — Telangana Echo (${location.href})`
      if (navigator.share) navigator.share({ title: document.title, text: msg }).catch(() => {})
      else { navigator.clipboard?.writeText(msg); toast('Selected quote copied for sharing!') }
    })
    $('btn-distract')?.addEventListener('click', () => {
      document.body.classList.toggle('distraction-free')
      toast(document.body.classList.contains('distraction-free') ? 'Distraction-free mode ON.' : 'Distraction-free mode OFF.')
    })
    $('btn-hc-toggle')?.addEventListener('click', () => {
      document.body.classList.toggle('high-contrast')
      toast(document.body.classList.contains('high-contrast') ? 'High-contrast mode ON.' : 'High-contrast mode OFF.')
    })
    $('btn-follow-dist')?.addEventListener('click', e => {
      const d = e.currentTarget.dataset.dist
      const arr = JSON.parse(localStorage.teFollowDist || '[]')
      const next = arr.includes(d) ? arr.filter(x => x !== d) : [...arr, d]
      localStorage.teFollowDist = JSON.stringify(next)
      toast(next.includes(d) ? `Following ${d} district news.` : `Unfollowed ${d}.`)
      render()
    })
    $('btn-poster-art')?.addEventListener('click', () => {
      const post = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
      if (post) openPosterModal(post, 'ig_square')
    })
    $('btn-clip-art')?.addEventListener('click', () => {
      const post = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
      if (post) openPosterModal(post, 'clipping')
    })
    $('btn-err-art')?.addEventListener('click', e => {
      const aid = e.currentTarget.dataset.id
      openModal(`
        <h2 style="font-family:var(--font-serif);margin:0 0 8px">${esc(t('reportError'))}</h2>
        <p class="muted" style="font-size:13px">Help us maintain accuracy. Our editorial desk reviews every correction request.</p>
        <form id="err-form" style="display:grid;gap:8px">
          <select name="reason"><option>Factual error</option><option>Name/title correction</option><option>Date/number error</option><option>Translation issue</option><option>Other</option></select>
          <textarea name="details" placeholder="Explain what needs correction..." required></textarea>
          <input name="email" placeholder="Your email (optional)">
          <button type="submit" class="btn btn-primary">Send Correction Request</button>
        </form>`)
      $('err-form').onsubmit = async ev => {
        ev.preventDefault()
        const fd = new FormData(ev.target)
        const r = await fetch('/api/error-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ articleId: aid, reason: fd.get('reason'), details: fd.get('details'), email: fd.get('email') }) })
        $('modal').close()
        toast(r.ok ? 'Thank you — correction request sent to editors.' : 'Could not submit report.')
      }
    })
    document.querySelectorAll('[data-react]').forEach(btn => {
      btn.onclick = async () => {
        const r = await fetch('/api/react', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: btn.dataset.id, type: btn.dataset.react }) })
        if (r.ok) {
          const j = await r.json()
          const post = state.data.posts.find(p => p.id === btn.dataset.id)
          if (post) { post.reactions = j.reactions; post.likes = j.likes }
          render()
        }
      }
    })
    $('comment-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const fd = new FormData(e.target)
      const r = await fetch('/api/comments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ articleId: e.target.dataset.id, name: fd.get('name'), contact: fd.get('contact'), body: fd.get('body') }) })
      const j = await r.json()
      toast(r.ok ? j.message : j.error)
      if (r.ok) e.target.reset()
    })

    // Citizen Desk bindings
    const uploadedMedia = []
    $('cit-anon')?.addEventListener('change', e => {
      $('cit-identity').style.display = e.target.checked ? 'none' : 'grid'
    })
    $('cit-file')?.addEventListener('change', e => {
      const f = e.target.files[0]
      if (!f) return
      const reader = new FileReader()
      reader.onload = async () => {
        const r = await fetch('/api/upload-public', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ dataUrl: reader.result }) })
        const j = await r.json()
        if (r.ok && j.url) {
          uploadedMedia.push(j.url)
          $('cit-uploaded').textContent = `Uploaded ${uploadedMedia.length} attachment(s).`
        } else toast(j.error || 'Upload failed')
      }
      reader.readAsDataURL(f)
    })
    $('citizen-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const fd = new FormData(e.target)
      const r = await fetch('/api/citizen/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: fd.get('type'), district: fd.get('district'), mandal: fd.get('mandal'),
          category: fd.get('category'), title: fd.get('title'), description: fd.get('description'),
          name: fd.get('name'), contact: fd.get('contact'), anonymous: !!fd.get('anonymous'),
          media: uploadedMedia
        })
      })
      const j = await r.json()
      if (r.ok) {
        $('cit-result').innerHTML = `<div class="panel" style="border-color:var(--success);background:rgba(5,150,105,.08)"><strong>Submitted! Tracking ID: ${esc(j.tracking_id)}</strong><p style="margin:4px 0 0;font-size:13px">Save this ID to track editorial review status.</p></div>`
        e.target.reset()
      } else toast(j.error || 'Submission failed')
    })
    $('track-form')?.addEventListener('submit', async e => {
      e.preventDefault()
      const id = e.target.id.value.trim()
      const r = await fetch(`/api/citizen/track?id=${encodeURIComponent(id)}`)
      const j = await r.json()
      $('track-result').innerHTML = r.ok
        ? `<div class="panel" style="background:var(--surface-2)"><span class="badge badge-navy">${esc(j.status)}</span><h4 style="margin:6px 0">${esc(j.title)}</h4><small class="muted">${esc(j.district)} • ${esc(fmtIstFull(j.created_at))}</small><p style="font-size:13px;margin:6px 0 0">${esc(j.note)}</p></div>`
        : `<p class="text-red" style="font-size:13px">${esc(j.error || 'Not found')}</p>`
    })
  }

  window._teTrackAd = (id, type) => fetch('/api/ad/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, type }) }).catch(() => {})

  async function fetchWeather() {
    const dist = state.district === 'All' ? 'Hyderabad' : state.district
    try {
      const r = await fetch(`/api/weather?district=${encodeURIComponent(dist)}`)
      if (r.ok) {
        state.weather = await r.json()
        if (state.route.page === 'home') render()
      }
    } catch {}
  }

  // Real-time Server-Sent Events with clean close & exponential backoff
  let activeSse = null
  let sseRetries = 0
  let sseReconnectTimer = null
  let sseClosing = false
  function closeSSE() {
    sseClosing = true
    if (sseReconnectTimer) { clearTimeout(sseReconnectTimer); clearInterval(sseReconnectTimer); sseReconnectTimer = null }
    if (activeSse) { try { activeSse.close() } catch {} activeSse = null }
  }
  window.addEventListener('pagehide', closeSSE)
  window.addEventListener('beforeunload', closeSSE)

  let lastSyncSeq = -1
  let syncInFlight = false
  function connectSSE() {
    if (sseClosing || sseReconnectTimer) return
    const poll = async () => {
      if (sseClosing || document.hidden || syncInFlight) return
      syncInFlight = true
      try {
        const url = lastSyncSeq < 0 ? '/api/sync' : `/api/sync?since=${lastSyncSeq}`
        const r = await fetch(url, { cache: 'no-store' })
        if (!r.ok) return
        const j = await r.json()
        if (lastSyncSeq < 0) { lastSyncSeq = j.seq || 0; return }
        if (typeof j.seq === 'number') lastSyncSeq = j.seq
        const evs = Array.isArray(j.events) ? j.events : []
        for (const ev of evs) {
          const d = ev.payload || {}
          if (ev.event === 'breaking') {
            state.hasUnreadNotif = true
            toast('Breaking: ' + (d[state.lang] || d.en || d.te || 'New update'))
            fetch('/api/bootstrap?vid=' + encodeURIComponent(vid)).then(x => x.json()).then(b => { state.data = b; render() }).catch(() => {})
          } else if (ev.event === 'live_status' && state.data) {
            state.data.settings.liveStatus = d.status
            state.data.settings.liveTitle = d.title
            state.data.settings.liveLowerThird = d.lowerThird
            render()
          } else if (ev.event === 'live_chat' && state.data?.liveChat) {
            state.data.liveChat.push(d)
            const box = $('live-chat-box')
            if (box) box.insertAdjacentHTML('beforeend', `<div class="live-chat-msg"><strong>${esc(d.name)}:</strong> ${esc(d.message)}</div>`)
          } else if (ev.event === 'newsroom_update' && (d.status === 'published' || d.type === 'category' || d.type === 'bulk')) {
            fetch('/api/bootstrap?vid=' + encodeURIComponent(vid)).then(x => x.json()).then(b => { state.data = b; render() }).catch(() => {})
          }
        }
      } catch {
        // Quiet retry on next tick — never spams ERR_CONNECTION_RESET
      } finally {
        syncInFlight = false
      }
    }
    poll()
    sseReconnectTimer = setInterval(poll, 4500)
  }

  // Global modal & scroll listeners
  $('modal-close-btn').onclick = () => $('modal').close()
  $('live-float-close').onclick = () => $('live-float').classList.add('hidden')
  $('live-float-open').onclick = () => { $('live-float').classList.add('hidden'); navigate('/live') }
  $('btn-back-top')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }))
  window.addEventListener('popstate', () => { state.route = parsePath(location.pathname); render() })
  window.addEventListener('scroll', () => {
    const bar = $('reading-progress')
    const topBtn = $('btn-back-top')
    if (topBtn) topBtn.classList.toggle('hidden', window.scrollY < 320)
    if (!bar) return
    if (state.route.page !== 'article') { bar.style.width = '0%'; return }
    const h = document.documentElement.scrollHeight - window.innerHeight
    bar.style.width = h > 0 ? Math.min(100, (window.scrollY / h) * 100) + '%' : '0%'
  }, { passive: true })

  // Service worker (always check for latest build on reload)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      .then(reg => reg.update().catch(() => {}))
      .catch(() => {})
  }

  // Ticker auto-advance + live IST clock
  setInterval(() => {
    if (!state.tickerPaused && state.route.page === 'home' && state.data?.posts?.length && !$('modal')?.open) {
      state.tickerIdx += 1
      const tickBtn = document.querySelector('.ticker-item-btn')
      const pool = state.data.posts.filter(p => p.breaking)
      const list = pool.length ? pool : state.data.posts.slice(0, 6)
      const item = list[state.tickerIdx % list.length]
      if (tickBtn && item) {
        tickBtn.textContent = artTitle(item)
        tickBtn.setAttribute('href', artUrl(item))
        tickBtn.dataset.nav = artUrl(item)
      }
    }
    const clk = $('ist-clock')
    if (clk) {
      clk.textContent = new Date().toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true
      }) + ' IST'
    }
  }, 7000)

  async function init() {
    state.route = parsePath(location.pathname)
    try {
      const r = await fetch(`/api/bootstrap?vid=${encodeURIComponent(vid)}`)
      if (!r.ok) throw new Error('Failed to load newsroom data')
      state.data = await r.json()
      if (window.TE_PAGES) {
        window.TE_PAGES.loadOrg().then(org => {
          state.orgData = org
          if (['static', 'track'].includes(state.route.page)) render()
        }).catch(() => {})
      }
      if (state.route.page === 'author') {
        fetch(`/api/author/${encodeURIComponent(state.route.param)}`).then(res => res.json()).then(d => { state.authorData = d; render() }).catch(() => {})
      } else if (state.route.page === 'job') {
        fetch(`/api/jobs/${encodeURIComponent(state.route.param)}`).then(res => res.json()).then(d => { state.jobData = d; render() }).catch(() => {})
      }
      if (state.route.page === 'article') {
        const post = state.data.posts.find(p => p.slug === state.route.param || p.id === state.route.param)
        if (post) loadComments(post.id)
      }
      render()
      fetchWeather()
      connectSSE()
    } catch {
      $('app').innerHTML = `<div class="container" style="padding:60px 0"><div class="empty-state"><h2>Unable to connect to Telangana Echo server</h2><p>Please check that the server is running and reload the page.</p><button class="btn btn-primary" onclick="location.reload()">Retry</button></div></div>`
    }
  }
  init()
})()
