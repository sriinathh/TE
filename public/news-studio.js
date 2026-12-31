// =====================================================================
// TELANGANA ECHO — NEWS DESIGN STUDIO (v1.0)
// 15 Premium Newspaper Templates · 8 Colour Themes · Dual-News Mode
// Auto-Height Canvas Engine (zero clipped Telugu/EN/HI text!)
// Uses uploaded photos, existing article images, official logo & real QR.
// Zero AI photo generation.
// =====================================================================
(function () {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

  const TEMPLATES = [
    { id: 't01-classic-te',    name: '01 Classic Telugu Newspaper',   short: 'Echo Classic',   layout: 'single',    cols: 2, defaultTheme: 'crimson-white',  defaultFont: 'Noto Serif Telugu', badge: 'NEWS',             aspect: 'auto' },
    { id: 't02-premium-color', name: '02 Premium Colour Newspaper',   short: 'Echo Prime',     layout: 'single',    cols: 2, defaultTheme: 'navy-white',     defaultFont: 'Noto Serif Telugu', badge: 'SPECIAL REPORT',   aspect: 'auto' },
    { id: 't03-bw-traditional',name: '03 Traditional Black & White',  short: 'Echo Archive',   layout: 'single',    cols: 3, defaultTheme: 'bw-classic',     defaultFont: 'Noto Serif Telugu', badge: 'PRESS EDITION',    aspect: 'auto' },
    { id: 't04-duo-side',      name: '04 Two News Side by Side',      short: 'Echo Duo',       layout: 'duo',       cols: 1, defaultTheme: 'crimson-white',  defaultFont: 'Noto Sans Telugu',  badge: 'DUAL EDITION',     aspect: 'auto' },
    { id: 't05-lead-two-small',name: '05 One Main + Two Small',       short: 'Echo Tri-Pack',  layout: 'lead2',     cols: 2, defaultTheme: 'royal-gold',     defaultFont: 'Noto Serif Telugu', badge: 'FRONT PAGE',       aspect: 'auto' },
    { id: 't06-breaking',      name: '06 Breaking News Special',      short: 'Echo Breaking',  layout: 'breaking',  cols: 1, defaultTheme: 'red-black',      defaultFont: 'Ramabhadra',        badge: 'BREAKING NEWS',    aspect: 'auto' },
    { id: 't07-district',      name: '07 District News Edition',      short: 'Echo District',  layout: 'single',    cols: 2, defaultTheme: 'maroon-cream',   defaultFont: 'Noto Serif Telugu', badge: 'DISTRICT DESK',    aspect: 'auto' },
    { id: 't08-political',     name: '08 Political News Edition',     short: 'Echo Politics',  layout: 'single',    cols: 2, defaultTheme: 'navy-white',     defaultFont: 'Noto Serif Telugu', badge: 'POLITICS',         aspect: 'auto' },
    { id: 't09-ground-report', name: '09 Public Problem Ground',      short: 'Echo Ground',    layout: 'single',    cols: 2, defaultTheme: 'crimson-white',  defaultFont: 'Mandali',           badge: 'GROUND REPORT',    aspect: 'auto' },
    { id: 't10-full-photo',    name: '10 Full Photograph Headline',   short: 'Echo Photo',     layout: 'fullphoto', cols: 1, defaultTheme: 'red-black',      defaultFont: 'Noto Sans Telugu',  badge: 'PHOTO STORY',      aspect: 'ig_portrait' },
    { id: 't11-investigation', name: '11 Investigation Report',       short: 'Echo Probe',     layout: 'single',    cols: 2, defaultTheme: 'maroon-cream',   defaultFont: 'Noto Serif Telugu', badge: 'INVESTIGATION',    aspect: 'auto' },
    { id: 't12-modern-digital',name: '12 Modern Digital Newspaper',   short: 'Echo Digital',   layout: 'single',    cols: 2, defaultTheme: 'brand-custom',   defaultFont: 'Noto Sans Telugu',  badge: 'DIGITAL EDITION',  aspect: 'auto' },
    { id: 't13-whatsapp',      name: '13 WhatsApp Shareable',         short: 'Echo Status',    layout: 'single',    cols: 1, defaultTheme: 'crimson-white',  defaultFont: 'Noto Sans Telugu',  badge: 'TELANGANA ECHO',   aspect: 'wa_status' },
    { id: 't14-instagram',     name: '14 Instagram Portrait News',    short: 'Echo Social',    layout: 'single',    cols: 1, defaultTheme: 'royal-gold',     defaultFont: 'Noto Sans Telugu',  badge: 'TRENDING NEWS',    aspect: 'ig_portrait' },
    { id: 't15-a4-page',       name: '15 Full A4 Newspaper Page',     short: 'Echo Daily',     layout: 'duo',       cols: 2, defaultTheme: 'ivory-classic',  defaultFont: 'Noto Serif Telugu', badge: 'DAILY A4 PAGE',    aspect: 'a4' }
  ]

  const THEMES = {
    'crimson-white': { name: 'Crimson Red & White',      masthead: '#B91C1C', headline: '#111827', sub: '#374151', bg: '#FFFFFF', badgeBg: '#B91C1C', badgeText: '#FFFFFF', date: '#4B5563', border: '#111827', divider: '#D1D5DB', footerBg: '#111827', footerText: '#F9FAFB', highlightBg: '#FEF2F2', highlightBorder: '#B91C1C', body: '#1F2937' },
    'navy-white':    { name: 'Midnight Navy & White',    masthead: '#071B38', headline: '#071B38', sub: '#334155', bg: '#FFFFFF', badgeBg: '#DC2626', badgeText: '#FFFFFF', date: '#475569', border: '#071B38', divider: '#CBD5E1', footerBg: '#071B38', footerText: '#FFFFFF', highlightBg: '#EFF6FF', highlightBorder: '#071B38', body: '#1E293B' },
    'bw-classic':    { name: 'Black & White Traditional',masthead: '#000000', headline: '#000000', sub: '#262626', bg: '#FAFAFA', badgeBg: '#000000', badgeText: '#FFFFFF', date: '#404040', border: '#000000', divider: '#737373', footerBg: '#000000', footerText: '#FFFFFF', highlightBg: '#F3F4F6', highlightBorder: '#000000', body: '#171717' },
    'royal-gold':    { name: 'Royal Blue & Gold',        masthead: '#0C2D6B', headline: '#0C2D6B', sub: '#334155', bg: '#FFFDF7', badgeBg: '#B45309', badgeText: '#FFFFFF', date: '#475569', border: '#0C2D6B', divider: '#D97706', footerBg: '#0C2D6B', footerText: '#FEF3C7', highlightBg: '#FFFBEB', highlightBorder: '#D97706', body: '#1E293B' },
    'maroon-cream':  { name: 'Maroon & Cream',           masthead: '#6B1221', headline: '#3F0C14', sub: '#4A2C2A', bg: '#FBF7F0', badgeBg: '#6B1221', badgeText: '#FBF7F0', date: '#5C4033', border: '#6B1221', divider: '#C4A484', footerBg: '#4A0E17', footerText: '#FBF7F0', highlightBg: '#F5EAE0', highlightBorder: '#6B1221', body: '#2B1B17' },
    'red-black':     { name: 'Red & Black Breaking',     masthead: '#E50914', headline: '#FFFFFF', sub: '#E5E7EB', bg: '#111111', badgeBg: '#E50914', badgeText: '#FFFFFF', date: '#D1D5DB', border: '#E50914', divider: '#374151', footerBg: '#000000', footerText: '#F9FAFB', highlightBg: '#1F1212', highlightBorder: '#E50914', body: '#F3F4F6' },
    'ivory-classic': { name: 'Classic Ivory Newspaper',  masthead: '#1C1917', headline: '#1C1917', sub: '#44403C', bg: '#F7F2E7', badgeBg: '#991B1B', badgeText: '#FFFFFF', date: '#57534E', border: '#292524', divider: '#A8A29E', footerBg: '#1C1917', footerText: '#F7F2E7', highlightBg: '#EFE7D6', highlightBorder: '#991B1B', body: '#292524' },
    'brand-custom':  { name: 'Telangana Echo Branding',  masthead: '#071B38', headline: '#0F172A', sub: '#475569', bg: '#FFFFFF', badgeBg: '#E50914', badgeText: '#FFFFFF', date: '#64748B', border: '#E50914', divider: '#CBD5E1', footerBg: '#071B38', footerText: '#FFFFFF', highlightBg: '#FEF2F2', highlightBorder: '#E50914', body: '#1E293B' }
  }

  const PRESETS = {
    auto:        { label: 'Auto Height (1200px wide, zero clip)', w: 1200, h: 0 },
    sq_1080:     { label: 'Square Post (1080×1080)',              w: 1080, h: 1080 },
    ig_portrait: { label: 'Instagram Portrait (1080×1350)',       w: 1080, h: 1350 },
    wa_status:   { label: 'WhatsApp Status (1080×1920)',          w: 1080, h: 1920 },
    fb_share:    { label: 'Facebook Sharing (1200×630)',          w: 1200, h: 630 },
    tv_1080:     { label: 'TV Graphics (1920×1080)',              w: 1920, h: 1080 },
    a4:          { label: 'A4 Print 300 DPI (2480×3508)',         w: 2480, h: 3508 },
    a3:          { label: 'A3 Print 300 DPI (3508×4961)',         w: 3508, h: 4961 }
  }

  const FONTS = [
    'Noto Serif Telugu',
    'Noto Sans Telugu',
    'Mandali',
    'Ramabhadra',
    'Playfair Display',
    'Plus Jakarta Sans'
  ]

  function formatIstNow(dateVal) {
    const d = dateVal ? new Date(dateVal) : new Date()
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    const dateStr = d.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'long', year: 'numeric' })
    const timeStr = d.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: true })
    return { dateStr, dayStr: days[d.getDay()], timeStr: timeStr + ' IST' }
  }

  function loadImageSafe(src) {
    return new Promise(resolve => {
      if (!src || /^[0-3]$/.test(String(src))) return resolve(null)
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => resolve(null)
      img.src = src
    })
  }

  // Exact word wrapper supporting Telugu, Hindi, English & explicit newlines
  function wrapText(ctx, text, maxWidth) {
    const lines = []
    const paras = String(text || '').replace(/\r/g, '').split('\n')
    for (const para of paras) {
      const trimmed = para.trim()
      if (!trimmed) { lines.push(''); continue }
      const words = trimmed.split(/\s+/)
      let current = ''
      for (const word of words) {
        const test = current ? `${current} ${word}` : word
        if (ctx.measureText(test).width <= maxWidth) {
          current = test
        } else {
          if (current) lines.push(current)
          if (ctx.measureText(word).width > maxWidth) {
            let chunk = ''
            for (const ch of Array.from(word)) {
              if (ctx.measureText(chunk + ch).width > maxWidth && chunk) {
                lines.push(chunk)
                chunk = ch
              } else chunk += ch
            }
            current = chunk
          } else {
            current = word
          }
        }
      }
      if (current) lines.push(current)
    }
    return lines
  }

  function drawCoverPhoto(ctx, img, x, y, w, h, opts = {}) {
    if (!img) return
    const zoom = Math.max(1, Number(opts.zoom || 1))
    const fx = Math.min(1, Math.max(0, Number(opts.fx ?? 0.5)))
    const fy = Math.min(1, Math.max(0, Number(opts.fy ?? 0.5)))
    const br = Number(opts.brightness ?? 100)
    const ct = Number(opts.contrast ?? 100)

    const imgRatio = img.width / img.height
    const boxRatio = w / h
    let sw, sh
    if (imgRatio > boxRatio) {
      sh = img.height / zoom
      sw = sh * boxRatio
    } else {
      sw = img.width / zoom
      sh = sw / boxRatio
    }
    const sx = Math.max(0, Math.min(img.width - sw, (img.width - sw) * fx))
    const sy = Math.max(0, Math.min(img.height - sh, (img.height - sh) * fy))

    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, w, h)
    ctx.clip()
    ctx.filter = `brightness(${br}%) contrast(${ct}%)`
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h)
    ctx.filter = 'none'
    if (opts.watermark && opts.logoImg) {
      const wmW = Math.min(w * 0.2, 110)
      const wmH = (opts.logoImg.height / Math.max(1, opts.logoImg.width)) * wmW
      ctx.globalAlpha = 0.72
      ctx.drawImage(opts.logoImg, x + w - wmW - 14, y + h - wmH - 14, wmW, wmH)
      ctx.globalAlpha = 1
    }
    ctx.restore()
  }

  function drawQr(ctx, url, x, y, size) {
    ctx.save()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(x - 4, y - 4, size + 8, size + 8)
    ctx.strokeStyle = '#E5E7EB'
    ctx.lineWidth = 1
    ctx.strokeRect(x - 4, y - 4, size + 8, size + 8)
    if (window.TE_POSTER?.drawQrMatrix) {
      window.TE_POSTER.drawQrMatrix(ctx, url || location.origin, x, y, size)
    } else {
      ctx.fillStyle = '#111827'
      ctx.fillRect(x, y, size, size)
    }
    ctx.restore()
  }

  function defaultConfig(article = null, lang = 'te') {
    const ist = formatIstNow(article?.createdAt)
    const pick = (a, field) => {
      if (!a) return ''
      const arr = lang === 'te' ? a.te : lang === 'hi' ? a.hi : a.en
      const fb = a.en || a.te || a.hi || ['', '']
      if (field === 'title') return (arr && arr[0]) || fb[0] || ''
      if (field === 'body') return (arr && arr[1]) || fb[1] || ''
      return ''
    }
    const baseUrl = location.origin
    return {
      templateId: 't01-classic-te',
      themeId: 'crimson-white',
      colors: { ...THEMES['crimson-white'] },
      preset: 'auto',
      duoSplit: 0.5, // 0.5 | 0.6 | 0.7 | 'stacked'
      lang,
      font: 'Noto Serif Telugu',
      headlineSize: 52,
      bodySize: 22,
      lineHeight: 1.55,
      cols: 2,
      margin: 46,
      borderWidth: 3,
      align: 'left',
      showQr: true,
      showFooterSocial: true,
      showFooterEmail: true,
      showFooterDate: true,
      watermark: true,
      logoUrl: '/logo.svg',
      // Header metadata
      masthead: 'TELANGANA ECHO',
      mastheadTe: 'తెలంగాణ ఎకో',
      taglineTe: 'తెలంగాణ ప్రజల ప్రతిధ్వని',
      edition: 'Daily Edition',
      dateStr: ist.dateStr,
      dayStr: ist.dayStr,
      timeStr: ist.timeStr,
      district: article?.district || 'Hyderabad',
      mandal: article?.mandal || '',
      village: article?.village || '',
      editor: 'Srinath Potharaju',
      reporter: article?.author || 'Telangana Echo Desk',
      pageNo: 'Page 1',
      website: 'telanganaecho.in',
      email: 'news@telanganaecho.in',
      badge: (article?.breaking ? 'BREAKING NEWS' : (article?.catSlug || 'TELANGANA NEWS').replace(/-/g, ' ').toUpperCase()),
      // Primary article
      articleId: article?.id || '',
      headline: pick(article, 'title') || 'తెలంగాణలో ప్రజల సమస్యలపై ప్రత్యేక కథనం',
      subheadline: article?.teSub || article?.enSub || '',
      body: pick(article, 'body') || 'మీ పూర్తి వార్తను ఇక్కడ రాయండి లేదా ఏదైనా ప్రచురించబడిన కథనాన్ని ఎంచుకోండి. తెలంగాణ ఎకో న్యూస్ డిజైన్ స్టూడియో ఆటోమేటిక్‌గా మీ పేపర్ క్లిప్పింగ్ ఎత్తును సర్దుబాటు చేస్తుంది.',
      highlight: '',
      imgUrl: (article?.img && !/^[0-3]$/.test(String(article.img))) ? article.img : '',
      imgCaption: article?.imgCredit || '',
      imgCredit: article?.imgCredit || 'Telangana Echo Photo',
      imgZoom: 1,
      imgFx: 0.5,
      imgFy: 0.5,
      imgBright: 100,
      imgContrast: 100,
      qrUrl: article?.slug ? `${baseUrl}/news/${article.slug}` : `${baseUrl}/`,
      // Secondary article (for Duo / Lead+2 templates)
      headline2: '',
      body2: '',
      reporter2: 'District Reporter',
      location2: 'Warangal',
      imgUrl2: '',
      qrUrl2: `${baseUrl}/`,
      // Third article snippet (for 1 Main + 2 Small)
      headline3: '',
      body3: ''
    }
  }

  // Wait for Google Fonts (including Telugu faces) before drawing final canvas
  async function ensureFonts(fontFamily) {
    try {
      await Promise.all([
        document.fonts.load(`700 48px "${fontFamily}"`),
        document.fonts.load(`400 22px "${fontFamily}"`),
        document.fonts.load(`800 54px "Noto Serif Telugu"`),
        document.fonts.load(`600 22px "Noto Sans Telugu"`)
      ])
      await document.fonts.ready
    } catch {}
  }

  async function renderNewspaper(canvas, cfg) {
    if (!canvas) return
    const tpl = TEMPLATES.find(t => t.id === cfg.templateId) || TEMPLATES[0]
    const theme = { ...(THEMES[cfg.themeId] || THEMES['crimson-white']), ...(cfg.colors || {}) }
    const preset = PRESETS[cfg.preset] || PRESETS.auto
    const W = preset.w || 1200
    const scale = W / 1200
    const margin = Math.round((Number(cfg.margin || 46)) * scale)
    const innerW = W - margin * 2
    const font = cfg.font || tpl.defaultFont || 'Noto Serif Telugu'

    await ensureFonts(font)
    const [logoImg, img1, img2] = await Promise.all([
      loadImageSafe(cfg.logoUrl || '/logo.svg'),
      loadImageSafe(cfg.imgUrl),
      loadImageSafe(cfg.imgUrl2)
    ])

    // Use a scratch context to accurately compute auto height
    const mCanvas = document.createElement('canvas')
    mCanvas.width = W
    mCanvas.height = 100
    const mc = mCanvas.getContext('2d')

    const headPx = Math.round((Number(cfg.headlineSize || 52)) * scale)
    const subPx = Math.round(headPx * 0.48)
    const bodyPx = Math.round((Number(cfg.bodySize || 22)) * scale)
    const lh = Number(cfg.lineHeight || 1.55)
    const bodyStep = Math.round(bodyPx * lh)
    const headStep = Math.round(headPx * 1.24)
    const subStep = Math.round(subPx * 1.38)
    const headerH = Math.round(212 * scale)
    const footerH = Math.round(132 * scale)

    let contentH = 0
    const locLine = [cfg.village, cfg.mandal, cfg.district].filter(Boolean).join(', ')

    // Measure primary article lines
    mc.font = `800 ${headPx}px "${font}", "Noto Serif Telugu", sans-serif`
    const headLines = wrapText(mc, cfg.headline, innerW)
    mc.font = `600 ${subPx}px "${font}", "Noto Sans Telugu", sans-serif`
    const subLines = cfg.subheadline ? wrapText(mc, cfg.subheadline, innerW) : []
    mc.font = `400 ${bodyPx}px "${font}", "Noto Sans Telugu", sans-serif`
    const cols = tpl.layout === 'duo' ? 1 : Math.max(1, Math.min(3, Number(cfg.cols || tpl.cols || 2)))
    const colGap = Math.round(28 * scale)
    const colW = (innerW - colGap * (cols - 1)) / cols
    const bodyLinesSingle = wrapText(mc, cfg.body, colW)
    const perCol = Math.ceil(bodyLinesSingle.length / cols)
    const hlLines = cfg.highlight ? wrapText(mc, cfg.highlight, innerW - Math.round(48 * scale)) : []

    if (tpl.layout === 'duo') {
      const split = typeof cfg.duoSplit === 'number' ? cfg.duoSplit : 0.5
      const leftW = Math.round((innerW - colGap) * split)
      const rightW = innerW - colGap - leftW
      const dHeadPx = Math.round(headPx * 0.72)
      mc.font = `800 ${dHeadPx}px "${font}", "Noto Serif Telugu", sans-serif`
      const lh1 = wrapText(mc, cfg.headline, leftW)
      const lh2 = wrapText(mc, cfg.headline2 || 'రెండవ వార్త శీర్షిక', rightW)
      mc.font = `400 ${Math.round(bodyPx * 0.92)}px "${font}", "Noto Sans Telugu", sans-serif`
      const b1 = wrapText(mc, cfg.body, leftW)
      const b2 = wrapText(mc, cfg.body2 || 'రెండవ వార్త వివరాలు ఇక్కడ ప్రచురించబడతాయి.', rightW)
      const photoH1 = img1 ? Math.round(leftW * 0.6) : 0
      const photoH2 = img2 ? Math.round(rightW * 0.6) : 0
      const leftH = lh1.length * dHeadPx * 1.24 + photoH1 + 48 * scale + b1.length * bodyStep * 0.92 + 95 * scale
      const rightH = lh2.length * dHeadPx * 1.24 + photoH2 + 48 * scale + b2.length * bodyStep * 0.92 + 95 * scale
      contentH = Math.max(leftH, rightH) + 40 * scale
    } else if (tpl.layout === 'fullphoto') {
      contentH = Math.round(W * 0.72) + bodyLinesSingle.length * bodyStep + 90 * scale
    } else {
      const photoH = img1 ? Math.round(Math.min(innerW * 0.56, 620 * scale)) : 0
      contentH =
        Math.round(44 * scale) + // badge + byline
        headLines.length * headStep +
        (subLines.length ? subLines.length * subStep + 14 * scale : 0) +
        (photoH ? photoH + Math.round(46 * scale) : 14 * scale) +
        (hlLines.length ? hlLines.length * bodyStep + Math.round(40 * scale) : 0) +
        perCol * bodyStep +
        Math.round(64 * scale)
    }

    const totalH = preset.h > 0 ? preset.h : Math.max(Math.round(920 * scale), Math.round(headerH + contentH + footerH + margin * 2))
    canvas.width = W
    canvas.height = totalH
    const ctx = canvas.getContext('2d')

    // Background
    ctx.fillStyle = theme.bg
    ctx.fillRect(0, 0, W, totalH)

    // Outer broadsheet frame
    const bw = Math.round(Number(cfg.borderWidth || 3) * scale)
    if (bw > 0) {
      ctx.strokeStyle = theme.border
      ctx.lineWidth = bw
      ctx.strokeRect(margin * 0.45, margin * 0.45, W - margin * 0.9, totalH - margin * 0.9)
    }

    // ---- 1. HEADER / MASTHEAD ----
    let y = margin
    // Top meta strip
    ctx.fillStyle = theme.date
    ctx.font = `700 ${Math.round(15 * scale)}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`
    ctx.textAlign = 'left'
    ctx.fillText(`${cfg.dayStr}, ${cfg.dateStr}  •  ${cfg.timeStr}`, margin, y + Math.round(18 * scale))
    ctx.textAlign = 'center'
    ctx.fillText(`${cfg.edition || 'Daily Edition'}  |  ${cfg.pageNo || 'Page 1'}`, W / 2, y + Math.round(18 * scale))
    ctx.textAlign = 'right'
    ctx.fillText(locLine || 'Telangana', margin + innerW, y + Math.round(18 * scale))
    y += Math.round(28 * scale)

    // Double top rule
    ctx.fillStyle = theme.border
    ctx.fillRect(margin, y, innerW, Math.max(2, Math.round(3 * scale)))
    ctx.fillRect(margin, y + Math.round(6 * scale), innerW, Math.max(1, Math.round(1 * scale)))
    y += Math.round(18 * scale)

    // Official Logo (left)
    if (logoImg) {
      const lH = Math.round(78 * scale)
      const lW = Math.round((logoImg.width / Math.max(1, logoImg.height)) * lH)
      ctx.drawImage(logoImg, margin, y + Math.round(10 * scale), Math.min(lW, 180 * scale), lH)
    }

    // Masthead (centre)
    ctx.textAlign = 'center'
    ctx.fillStyle = theme.masthead
    ctx.font = `800 ${Math.round(62 * scale)}px "Noto Serif Telugu", "Playfair Display", serif`
    ctx.fillText(cfg.mastheadTe || 'తెలంగాణ ఎకో', W / 2, y + Math.round(58 * scale))
    ctx.font = `800 ${Math.round(20 * scale)}px "Plus Jakarta Sans", sans-serif`
    ctx.fillStyle = theme.date
    ctx.fillText((cfg.masthead || 'TELANGANA ECHO') + '   •   ' + (cfg.taglineTe || 'తెలంగాణ ప్రజల ప్రతిధ్వని'), W / 2, y + Math.round(88 * scale))

    // Header QR (right)
    if (cfg.showQr) {
      drawQr(ctx, cfg.qrUrl, margin + innerW - Math.round(86 * scale), y + Math.round(6 * scale), Math.round(82 * scale))
    }
    y += Math.round(108 * scale)

    // Edition / Editor / Reporter bar
    ctx.fillStyle = theme.border
    ctx.fillRect(margin, y, innerW, Math.max(2, Math.round(2 * scale)))
    ctx.font = `700 ${Math.round(14.5 * scale)}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`
    ctx.fillStyle = theme.date
    ctx.textAlign = 'left'
    ctx.fillText(`Editor: ${cfg.editor || 'Editorial Desk'}`, margin, y + Math.round(22 * scale))
    ctx.textAlign = 'center'
    ctx.fillText(`Reporter: ${cfg.reporter || 'Staff Reporter'}`, W / 2, y + Math.round(22 * scale))
    ctx.textAlign = 'right'
    ctx.fillText(`www.${cfg.website || 'telanganaecho.in'}`, margin + innerW, y + Math.round(22 * scale))
    y += Math.round(32 * scale)
    ctx.fillStyle = theme.divider
    ctx.fillRect(margin, y, innerW, Math.max(1, Math.round(2 * scale)))
    y += Math.round(22 * scale)

    // ---- 2. BODY CONTENT BY TEMPLATE LAYOUT ----
    ctx.textAlign = 'left'
    if (tpl.layout === 'duo') {
      const split = typeof cfg.duoSplit === 'number' ? cfg.duoSplit : 0.5
      const leftW = Math.round((innerW - colGap) * split)
      const rightW = innerW - colGap - leftW
      const dHeadPx = Math.round(headPx * 0.72)
      const dBodyPx = Math.round(bodyPx * 0.92)
      const dBodyStep = Math.round(dBodyPx * lh)

      const drawDuoSide = (x, width, hTitle, hBody, hImg, hRep, hLoc, hQr, badgeTxt) => {
        let sy = y
        // Badge
        ctx.font = `800 ${Math.round(14 * scale)}px "Plus Jakarta Sans", sans-serif`
        const bw = ctx.measureText(badgeTxt).width + 20 * scale
        ctx.fillStyle = theme.badgeBg
        ctx.fillRect(x, sy, bw, Math.round(28 * scale))
        ctx.fillStyle = theme.badgeText
        ctx.fillText(badgeTxt, x + 10 * scale, sy + Math.round(19 * scale))
        sy += Math.round(38 * scale)

        // Headline
        ctx.fillStyle = theme.headline
        ctx.font = `800 ${dHeadPx}px "${font}", "Noto Serif Telugu", sans-serif`
        const lines = wrapText(ctx, hTitle, width)
        for (const ln of lines) {
          ctx.fillText(ln, x, sy + dHeadPx * 0.9)
          sy += Math.round(dHeadPx * 1.24)
        }
        sy += Math.round(8 * scale)
        // Meta
        ctx.fillStyle = theme.date
        ctx.font = `700 ${Math.round(14 * scale)}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`
        ctx.fillText(`${hLoc}  •  ${cfg.dateStr}  •  ${hRep}`, x, sy + Math.round(14 * scale))
        sy += Math.round(28 * scale)

        if (hImg) {
          const ph = Math.round(width * 0.6)
          drawCoverPhoto(ctx, hImg, x, sy, width, ph, { zoom: cfg.imgZoom, fx: cfg.imgFx, fy: cfg.imgFy, brightness: cfg.imgBright, contrast: cfg.imgContrast, watermark: cfg.watermark, logoImg })
          sy += ph + Math.round(18 * scale)
        }
        // Body
        ctx.fillStyle = theme.body
        ctx.font = `400 ${dBodyPx}px "${font}", "Noto Sans Telugu", sans-serif`
        const bl = wrapText(ctx, hBody, width)
        for (const ln of bl) {
          ctx.fillText(ln, x, sy + dBodyPx * 0.9)
          sy += dBodyStep
        }
        if (cfg.showQr) {
          sy += Math.round(14 * scale)
          drawQr(ctx, hQr, x, sy, Math.round(68 * scale))
          ctx.fillStyle = theme.date
          ctx.font = `600 ${Math.round(12 * scale)}px "Plus Jakarta Sans", sans-serif`
          ctx.fillText('Scan to read full report', x + Math.round(80 * scale), sy + Math.round(38 * scale))
        }
      }

      drawDuoSide(margin, leftW, cfg.headline, cfg.body, img1, cfg.reporter, locLine || cfg.district, cfg.qrUrl, cfg.badge || 'STORY 1')
      // Vertical divider
      const divX = margin + leftW + Math.round(colGap / 2)
      ctx.fillStyle = theme.divider
      ctx.fillRect(divX, y, Math.max(1, Math.round(2 * scale)), totalH - y - footerH - margin)
      drawDuoSide(margin + leftW + colGap, rightW, cfg.headline2 || 'రెండవ వార్త శీర్షిక', cfg.body2 || 'రెండవ వార్త వివరాలు.', img2, cfg.reporter2 || 'District Reporter', cfg.location2 || 'Warangal', cfg.qrUrl2 || cfg.qrUrl, 'STORY 2')
    } else if (tpl.layout === 'fullphoto') {
      const ph = Math.round(W * 0.68)
      if (img1) {
        drawCoverPhoto(ctx, img1, margin, y, innerW, ph, { zoom: cfg.imgZoom, fx: cfg.imgFx, fy: cfg.imgFy, brightness: cfg.imgBright, contrast: cfg.imgContrast, watermark: cfg.watermark, logoImg })
      } else {
        ctx.fillStyle = '#1E293B'
        ctx.fillRect(margin, y, innerW, ph)
      }
      // Dark scrim + headline
      const grad = ctx.createLinearGradient(0, y + ph * 0.35, 0, y + ph)
      grad.addColorStop(0, 'rgba(0,0,0,0)')
      grad.addColorStop(1, 'rgba(0,0,0,0.88)')
      ctx.fillStyle = grad
      ctx.fillRect(margin, y + ph * 0.35, innerW, ph * 0.65)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = `800 ${headPx}px "${font}", "Noto Serif Telugu", sans-serif`
      let ty = y + ph - headLines.length * headStep - Math.round(20 * scale)
      for (const ln of headLines) {
        ctx.fillText(ln, margin + Math.round(24 * scale), ty + headPx * 0.9)
        ty += headStep
      }
      y += ph + Math.round(26 * scale)
      ctx.fillStyle = theme.body
      ctx.font = `400 ${bodyPx}px "${font}", "Noto Sans Telugu", sans-serif`
      for (const ln of bodyLinesSingle) {
        if (y + bodyStep > totalH - footerH - margin) break
        ctx.fillText(ln, margin, y + bodyPx * 0.9)
        y += bodyStep
      }
    } else {
      // Single-article classic broadsheet (1, 2 or 3 columns)
      // Category badge
      const badgeTxt = (cfg.badge || 'NEWS').toUpperCase()
      ctx.font = `800 ${Math.round(15 * scale)}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`
      const badgeW = ctx.measureText(badgeTxt).width + Math.round(26 * scale)
      ctx.fillStyle = theme.badgeBg
      ctx.fillRect(margin, y, badgeW, Math.round(30 * scale))
      ctx.fillStyle = theme.badgeText
      ctx.fillText(badgeTxt, margin + Math.round(13 * scale), y + Math.round(20 * scale))
      ctx.fillStyle = theme.date
      ctx.font = `700 ${Math.round(15 * scale)}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`
      ctx.fillText(`  ${locLine || cfg.district}  •  ${cfg.reporter || 'Telangana Echo Desk'}`, margin + badgeW + 6 * scale, y + Math.round(21 * scale))
      y += Math.round(44 * scale)

      // Headline
      ctx.fillStyle = theme.headline
      ctx.textAlign = cfg.align === 'center' ? 'center' : 'left'
      const hx = cfg.align === 'center' ? W / 2 : margin
      ctx.font = `800 ${headPx}px "${font}", "Noto Serif Telugu", sans-serif`
      for (const ln of headLines) {
        ctx.fillText(ln, hx, y + headPx * 0.88)
        y += headStep
      }
      if (subLines.length) {
        y += Math.round(8 * scale)
        ctx.fillStyle = theme.sub
        ctx.font = `600 ${subPx}px "${font}", "Noto Sans Telugu", sans-serif`
        for (const ln of subLines) {
          ctx.fillText(ln, hx, y + subPx * 0.88)
          y += subStep
        }
      }
      ctx.textAlign = 'left'
      y += Math.round(18 * scale)

      // Photo (or clean text-only rule if none)
      if (img1) {
        const photoH = Math.round(Math.min(innerW * 0.56, 620 * scale))
        drawCoverPhoto(ctx, img1, margin, y, innerW, photoH, { zoom: cfg.imgZoom, fx: cfg.imgFx, fy: cfg.imgFy, brightness: cfg.imgBright, contrast: cfg.imgContrast, watermark: cfg.watermark, logoImg })
        y += photoH + Math.round(22 * scale)
        if (cfg.imgCaption || cfg.imgCredit) {
          ctx.fillStyle = theme.date
          ctx.font = `600 ${Math.round(14 * scale)}px "Plus Jakarta Sans", "Noto Sans Telugu", sans-serif`
          ctx.fillText([cfg.imgCaption, cfg.imgCredit ? `Photo: ${cfg.imgCredit}` : ''].filter(Boolean).join('  |  '), margin, y)
          y += Math.round(22 * scale)
        }
      } else {
        ctx.fillStyle = theme.divider
        ctx.fillRect(margin, y, innerW, Math.max(1, Math.round(2 * scale)))
        y += Math.round(18 * scale)
      }

      // Highlight quote box
      if (hlLines.length) {
        const boxH = hlLines.length * bodyStep + Math.round(28 * scale)
        ctx.fillStyle = theme.highlightBg
        ctx.fillRect(margin, y, innerW, boxH)
        ctx.fillStyle = theme.highlightBorder
        ctx.fillRect(margin, y, Math.round(6 * scale), boxH)
        ctx.fillStyle = theme.headline
        ctx.font = `700 ${bodyPx}px "${font}", "Noto Serif Telugu", sans-serif`
        let qy = y + Math.round(18 * scale)
        for (const ln of hlLines) {
          ctx.fillText(ln, margin + Math.round(24 * scale), qy + bodyPx * 0.85)
          qy += bodyStep
        }
        y += boxH + Math.round(22 * scale)
      }

      // Multi-column body text
      ctx.fillStyle = theme.body
      ctx.font = `400 ${bodyPx}px "${font}", "Noto Sans Telugu", sans-serif`
      for (let c = 0; c < cols; c++) {
        const cx = margin + c * (colW + colGap)
        const slice = bodyLinesSingle.slice(c * perCol, (c + 1) * perCol)
        let cy = y
        for (const ln of slice) {
          if (cy + bodyStep > totalH - footerH - margin * 0.5) break
          ctx.fillText(ln, cx, cy + bodyPx * 0.88)
          cy += bodyStep
        }
        if (c < cols - 1) {
          ctx.fillStyle = theme.divider
          ctx.fillRect(cx + colW + Math.round(colGap / 2), y, Math.max(1, Math.round(1.5 * scale)), Math.max(40, perCol * bodyStep))
          ctx.fillStyle = theme.body
        }
      }
    }

    // ---- 3. BRANDED FOOTER ----
    const fy = totalH - footerH
    ctx.fillStyle = theme.footerBg
    ctx.fillRect(0, fy, W, footerH)
    ctx.fillStyle = theme.badgeBg
    ctx.fillRect(0, fy, W, Math.round(5 * scale))

    ctx.fillStyle = theme.footerText
    ctx.textAlign = 'left'
    ctx.font = `800 ${Math.round(24 * scale)}px "Noto Serif Telugu", "Plus Jakarta Sans", sans-serif`
    ctx.fillText(`${cfg.mastheadTe || 'తెలంగాణ ఎకో'}  •  ${cfg.masthead || 'TELANGANA ECHO'}`, margin, fy + Math.round(48 * scale))
    ctx.font = `600 ${Math.round(16 * scale)}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText('Your Voice. Our Echo.', margin, fy + Math.round(76 * scale))
    const contactLine = [
      `www.${cfg.website || 'telanganaecho.in'}`,
      cfg.showFooterEmail !== false ? (cfg.email || 'news@telanganaecho.in') : '',
      cfg.showFooterDate !== false ? cfg.dateStr : ''
    ].filter(Boolean).join('   •   ')
    ctx.font = `500 ${Math.round(14 * scale)}px "Plus Jakarta Sans", sans-serif`
    ctx.fillText(contactLine, margin, fy + Math.round(104 * scale))

    if (cfg.showFooterSocial !== false) {
      ctx.textAlign = 'right'
      ctx.font = `700 ${Math.round(14 * scale)}px "Plus Jakarta Sans", sans-serif`
      ctx.fillText('YouTube  •  Instagram  •  Facebook  •  WhatsApp  •  X', W - margin - (cfg.showQr ? Math.round(104 * scale) : 0), fy + Math.round(72 * scale))
    }
    if (cfg.showQr) {
      drawQr(ctx, cfg.qrUrl, W - margin - Math.round(82 * scale), fy + Math.round(24 * scale), Math.round(78 * scale))
    }
  }

  function downloadCanvasAs(canvas, filename, mime = 'image/png', quality = 0.94) {
    canvas.toBlob(blob => {
      if (!blob) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = filename
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1500)
    }, mime, quality)
  }

  // ---- Interactive 3-Panel Studio Mounted inside Admin / Reporter ----
  function mountStudio(container, { articles = [], api, flash, initialArticleId = '' } = {}) {
    if (!container) return
    const firstArt = articles.find(a => a.id === initialArticleId) || articles[0] || null
    let cfg = defaultConfig(firstArt, firstArt?.te?.[0] ? 'te' : 'en')
    let history = [JSON.stringify(cfg)]
    let histIdx = 0
    let customTemplates = []
    let lastSavedClipUrl = ''

    const pushHist = () => {
      const snap = JSON.stringify(cfg)
      if (history[histIdx] === snap) return
      history = history.slice(0, histIdx + 1)
      history.push(snap)
      if (history.length > 30) history.shift()
      histIdx = history.length - 1
    }

    const renderUi = () => {
      container.innerHTML = `
        <div class="panel" style="margin-bottom:12px">
          <div class="row spread wrap" style="gap:10px">
            <div>
              <h2 style="margin:0;font-family:var(--font-serif);font-size:22px">Telangana Echo — News Design Studio</h2>
              <p class="muted" style="margin:2px 0 0;font-size:12.5px">15 premium newspaper templates • Auto-height Telugu typography • Scannable QR codes • Zero AI-generated photos</p>
            </div>
            <div class="row wrap" style="gap:6px">
              <button type="button" class="btn btn-outline btn-sm" id="ns-undo">Undo</button>
              <button type="button" class="btn btn-outline btn-sm" id="ns-redo">Redo</button>
              <button type="button" class="btn btn-outline btn-sm" id="ns-reset">Reset</button>
              <button type="button" class="btn btn-outline btn-sm" id="ns-save-tpl">Save Template</button>
              <button type="button" class="btn btn-primary btn-sm" id="ns-publish-clip">Save &amp; Share Link</button>
            </div>
          </div>
          <div id="ns-share-bar" class="hidden" style="margin-top:10px;padding:10px 12px;background:#EFF6FF;border:1px solid #BFDBFE;border-radius:10px;font-size:13px"></div>
        </div>

        <div style="display:grid;grid-template-columns:minmax(250px,290px) minmax(0,1fr) minmax(250px,290px);gap:14px;align-items:start" id="ns-grid">
          <!-- LEFT PANEL -->
          <div class="panel" style="display:grid;gap:10px;max-height:84vh;overflow-y:auto">
            <label style="font-size:12px;font-weight:700">Primary Article
              <select id="ns-art1">${articles.map(a => `<option value="${esc(a.id)}" ${a.id === cfg.articleId ? 'selected' : ''}>${esc((a.te?.[0] || a.en?.[0] || 'Untitled').slice(0, 52))}</option>`).join('')}</select>
            </label>
            <label style="font-size:12px;font-weight:700">Language
              <select id="ns-lang"><option value="te" ${cfg.lang==='te'?'selected':''}>తెలుగు (Telugu)</option><option value="en" ${cfg.lang==='en'?'selected':''}>English</option><option value="hi" ${cfg.lang==='hi'?'selected':''}>हिन्दी (Hindi)</option></select>
            </label>
            <label style="font-size:12px;font-weight:700">Template (15 Premium Designs)
              <select id="ns-tpl">${TEMPLATES.map(t => `<option value="${t.id}" ${t.id===cfg.templateId?'selected':''}>${esc(t.name)}</option>`).join('')}</select>
            </label>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">
              ${TEMPLATES.slice(0, 15).map(t => {
                const th = THEMES[t.defaultTheme] || THEMES['crimson-white']
                const active = t.id === cfg.templateId
                return `<button type="button" data-ns-tpl="${t.id}" title="${esc(t.name)}" style="border:${active?'2px solid #DC2626':'1px solid #CBD5E1'};border-radius:8px;padding:4px;background:${th.bg};cursor:pointer;font-size:9px;text-align:center;color:${th.masthead};font-weight:800">
                  <div style="height:6px;background:${th.masthead};border-radius:2px;margin-bottom:3px"></div>
                  <div style="display:flex;gap:2px;height:14px;margin-bottom:2px">
                    <div style="flex:1;background:${th.divider};opacity:.6;border-radius:1px"></div>
                    ${t.layout==='duo' ? `<div style="flex:1;background:${th.badgeBg};opacity:.6;border-radius:1px"></div>` : ''}
                  </div>
                  <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.short.replace('Echo ', ''))}</div>
                </button>`
              }).join('')}
            </div>

            <label style="font-size:12px;font-weight:700">Second Article (for Duo / A4)
              <select id="ns-art2"><option value="">— None / Manual —</option>${articles.map(a => `<option value="${esc(a.id)}">${esc((a.te?.[0] || a.en?.[0] || 'Untitled').slice(0, 48))}</option>`).join('')}</select>
            </label>
            <label style="font-size:12px;font-weight:700">Duo Split Ratio
              <select id="ns-split"><option value="0.5">50% / 50%</option><option value="0.6">60% / 40%</option><option value="0.7">70% / 30%</option></select>
            </label>
            <label style="font-size:12px;font-weight:700">Colour Theme (8 Themes)
              <select id="ns-theme">${Object.entries(THEMES).map(([k, v]) => `<option value="${k}" ${k===cfg.themeId?'selected':''}>${esc(v.name)}</option>`).join('')}</select>
            </label>
            <label style="font-size:12px;font-weight:700">Export Size
              <select id="ns-preset">${Object.entries(PRESETS).map(([k, v]) => `<option value="${k}" ${k===cfg.preset?'selected':''}>${esc(v.label)}</option>`).join('')}</select>
            </label>
            <label style="font-size:12px;font-weight:700">Upload Primary Photo (Manual)
              <input type="file" id="ns-photo1" accept="image/*" capture="environment">
            </label>
            <label style="font-size:12px;font-weight:700">Upload Second Photo (Duo)
              <input type="file" id="ns-photo2" accept="image/*">
            </label>
            <label style="font-size:12px;font-weight:700">Custom Logo
              <input type="file" id="ns-logo" accept="image/*">
            </label>
            ${customTemplates.length ? `<div style="font-size:11.5px"><strong>Saved Templates:</strong>${customTemplates.map(ct => `<button type="button" class="btn btn-outline btn-sm" style="margin:3px 3px 0 0;font-size:10.5px" data-ns-ctpl="${esc(ct.id)}">${esc(ct.name)}</button>`).join('')}</div>` : ''}
          </div>

          <!-- CENTRE PREVIEW PANEL -->
          <div class="panel" style="display:grid;gap:10px">
            <div class="row spread wrap" style="gap:8px">
              <div class="row wrap" style="gap:6px">
                <button type="button" class="btn btn-navy btn-sm" id="ns-dl-png">Download PNG</button>
                <button type="button" class="btn btn-outline btn-sm" id="ns-dl-jpg">JPG</button>
                <button type="button" class="btn btn-outline btn-sm" id="ns-dl-webp">WebP</button>
                <button type="button" class="btn btn-outline btn-sm" id="ns-print">Print / PDF</button>
                <button type="button" class="btn btn-outline btn-sm" id="ns-copy-img">Copy Image</button>
              </div>
              <div class="row" style="gap:6px;font-size:12px">
                <span>Zoom</span>
                <input type="range" id="ns-zoom" min="30" max="100" value="100" style="width:90px">
              </div>
            </div>
            <div style="background:#CBD5E1;border-radius:12px;padding:16px;overflow:auto;max-height:76vh;text-align:center">
              <canvas id="ns-canvas" style="max-width:100%;height:auto;box-shadow:0 12px 36px rgba(15,23,42,.24);background:#fff"></canvas>
            </div>
          </div>

          <!-- RIGHT PROPERTIES PANEL -->
          <div class="panel" style="display:grid;gap:8px;max-height:84vh;overflow-y:auto;font-size:12px">
            <strong>Content &amp; Header</strong>
            <input id="ns-badge" placeholder="Category Badge" value="${esc(cfg.badge)}">
            <input id="ns-headline" placeholder="Main Headline" value="${esc(cfg.headline)}">
            <input id="ns-sub" placeholder="Secondary Headline" value="${esc(cfg.subheadline)}">
            <textarea id="ns-body" rows="5" placeholder="Article body...">${esc(cfg.body)}</textarea>
            <input id="ns-highlight" placeholder="Highlighted quote / box (optional)" value="${esc(cfg.highlight)}">
            <div class="adm-grid-2">
              <input id="ns-district" placeholder="District" value="${esc(cfg.district)}">
              <input id="ns-mandal" placeholder="Mandal" value="${esc(cfg.mandal)}">
              <input id="ns-village" placeholder="Village" value="${esc(cfg.village)}">
              <input id="ns-reporter" placeholder="Reporter" value="${esc(cfg.reporter)}">
              <input id="ns-editor" placeholder="Editor" value="${esc(cfg.editor)}">
              <input id="ns-page" placeholder="Page No." value="${esc(cfg.pageNo)}">
            </div>
            <input id="ns-caption" placeholder="Photo Caption" value="${esc(cfg.imgCaption)}">
            <strong>Typography &amp; Layout</strong>
            <select id="ns-font">${FONTS.map(f => `<option value="${f}" ${f===cfg.font?'selected':''}>${f}</option>`).join('')}</select>
            <div class="adm-grid-2">
              <label>Head Size <input id="ns-hsize" type="number" min="28" max="88" value="${cfg.headlineSize}"></label>
              <label>Body Size <input id="ns-bsize" type="number" min="14" max="38" value="${cfg.bodySize}"></label>
              <label>Line Height <input id="ns-lh" type="number" step="0.05" min="1.2" max="2.2" value="${cfg.lineHeight}"></label>
              <label>Columns <select id="ns-cols"><option value="1" ${cfg.cols==1?'selected':''}>1 Col</option><option value="2" ${cfg.cols==2?'selected':''}>2 Col</option><option value="3" ${cfg.cols==3?'selected':''}>3 Col</option></select></label>
            </div>
            <strong>Photo Adjustments</strong>
            <div class="adm-grid-2">
              <label>Zoom <input id="ns-izoom" type="range" min="1" max="2.5" step="0.05" value="${cfg.imgZoom}"></label>
              <label>Brightness <input id="ns-ibright" type="range" min="50" max="150" value="${cfg.imgBright}"></label>
              <label>Contrast <input id="ns-icontrast" type="range" min="50" max="150" value="${cfg.imgContrast}"></label>
              <label>Focus Y <input id="ns-ify" type="range" min="0" max="1" step="0.05" value="${cfg.imgFy}"></label>
            </div>
            <strong>Toggles</strong>
            <label class="row" style="gap:6px"><input id="ns-show-qr" type="checkbox" ${cfg.showQr?'checked':''} style="width:auto"> Scannable QR Code</label>
            <label class="row" style="gap:6px"><input id="ns-wm" type="checkbox" ${cfg.watermark?'checked':''} style="width:auto"> Photo Logo Watermark</label>
            <label class="row" style="gap:6px"><input id="ns-fsoc" type="checkbox" ${cfg.showFooterSocial?'checked':''} style="width:auto"> Footer Social Icons</label>
            <strong>Custom Colours</strong>
            <div class="row wrap" style="gap:6px">
              <label>Masthead <input id="ns-c-mast" type="color" value="${cfg.colors.masthead}"></label>
              <label>Head <input id="ns-c-head" type="color" value="${cfg.colors.headline}"></label>
              <label>BG <input id="ns-c-bg" type="color" value="${cfg.colors.bg}"></label>
              <label>Badge <input id="ns-c-badge" type="color" value="${cfg.colors.badgeBg}"></label>
            </div>
          </div>
        </div>`

      const canvas = container.querySelector('#ns-canvas')
      const draw = () => renderNewspaper(canvas, cfg)
      draw()

      const bindVal = (id, fn) => {
        const el = container.querySelector('#' + id)
        if (!el) return
        el.oninput = el.onchange = () => { fn(el); draw() }
      }

      const loadArticle = (a, slot = 1) => {
        if (!a) return
        const l = cfg.lang
        const arr = l === 'te' ? a.te : l === 'hi' ? a.hi : a.en
        const fb = a.en || a.te || a.hi || ['', '']
        const title = (arr && arr[0]) || fb[0] || ''
        const body = (arr && arr[1]) || fb[1] || ''
        const img = (a.img && !/^[0-3]$/.test(String(a.img))) ? a.img : ''
        if (slot === 1) {
          cfg.articleId = a.id
          cfg.headline = title
          cfg.body = body
          cfg.district = a.district || 'Hyderabad'
          cfg.reporter = a.author || 'Telangana Echo Desk'
          cfg.imgUrl = img
          cfg.qrUrl = a.slug ? `${location.origin}/news/${a.slug}` : `${location.origin}/`
          cfg.badge = (a.breaking ? 'BREAKING NEWS' : (a.catSlug || 'TELANGANA NEWS').replace(/-/g, ' ').toUpperCase())
          const ist = formatIstNow(a.createdAt)
          cfg.dateStr = ist.dateStr; cfg.dayStr = ist.dayStr; cfg.timeStr = ist.timeStr
        } else {
          cfg.headline2 = title
          cfg.body2 = body
          cfg.location2 = a.district || 'Warangal'
          cfg.reporter2 = a.author || 'District Reporter'
          cfg.imgUrl2 = img
          cfg.qrUrl2 = a.slug ? `${location.origin}/news/${a.slug}` : `${location.origin}/`
        }
        pushHist(); renderUi()
      }

      container.querySelector('#ns-art1')?.addEventListener('change', e => loadArticle(articles.find(a => a.id === e.target.value), 1))
      container.querySelector('#ns-art2')?.addEventListener('change', e => loadArticle(articles.find(a => a.id === e.target.value), 2))
      container.querySelector('#ns-lang')?.addEventListener('change', e => {
        cfg.lang = e.target.value
        const a = articles.find(x => x.id === cfg.articleId)
        if (a) loadArticle(a, 1)
        else { pushHist(); draw() }
      })
      container.querySelector('#ns-tpl')?.addEventListener('change', e => {
        const t = TEMPLATES.find(x => x.id === e.target.value)
        if (!t) return
        cfg.templateId = t.id; cfg.cols = t.cols; cfg.font = t.defaultFont; cfg.themeId = t.defaultTheme
        cfg.colors = { ...THEMES[t.defaultTheme] }
        pushHist(); renderUi()
      })
      container.querySelectorAll('[data-ns-tpl]').forEach(b => b.onclick = () => {
        const t = TEMPLATES.find(x => x.id === b.dataset.nsTpl)
        if (!t) return
        cfg.templateId = t.id; cfg.cols = t.cols; cfg.font = t.defaultFont; cfg.themeId = t.defaultTheme
        cfg.colors = { ...THEMES[t.defaultTheme] }
        pushHist(); renderUi()
      })
      container.querySelectorAll('[data-ns-ctpl]').forEach(b => b.onclick = () => {
        const ct = customTemplates.find(x => x.id === b.dataset.nsCtpl)
        if (!ct) return
        cfg = { ...cfg, ...(ct.config || {}), templateId: ct.base_template_id || cfg.templateId, themeId: ct.theme_id || cfg.themeId }
        pushHist(); renderUi()
      })

      bindVal('ns-split', el => { cfg.duoSplit = Number(el.value) })
      bindVal('ns-theme', el => { cfg.themeId = el.value; cfg.colors = { ...THEMES[el.value] } })
      bindVal('ns-preset', el => { cfg.preset = el.value })
      bindVal('ns-badge', el => { cfg.badge = el.value })
      bindVal('ns-headline', el => { cfg.headline = el.value })
      bindVal('ns-sub', el => { cfg.subheadline = el.value })
      bindVal('ns-body', el => { cfg.body = el.value })
      bindVal('ns-highlight', el => { cfg.highlight = el.value })
      bindVal('ns-district', el => { cfg.district = el.value })
      bindVal('ns-mandal', el => { cfg.mandal = el.value })
      bindVal('ns-village', el => { cfg.village = el.value })
      bindVal('ns-reporter', el => { cfg.reporter = el.value })
      bindVal('ns-editor', el => { cfg.editor = el.value })
      bindVal('ns-page', el => { cfg.pageNo = el.value })
      bindVal('ns-caption', el => { cfg.imgCaption = el.value })
      bindVal('ns-font', el => { cfg.font = el.value })
      bindVal('ns-hsize', el => { cfg.headlineSize = Number(el.value) })
      bindVal('ns-bsize', el => { cfg.bodySize = Number(el.value) })
      bindVal('ns-lh', el => { cfg.lineHeight = Number(el.value) })
      bindVal('ns-cols', el => { cfg.cols = Number(el.value) })
      bindVal('ns-izoom', el => { cfg.imgZoom = Number(el.value) })
      bindVal('ns-ibright', el => { cfg.imgBright = Number(el.value) })
      bindVal('ns-icontrast', el => { cfg.imgContrast = Number(el.value) })
      bindVal('ns-ify', el => { cfg.imgFy = Number(el.value) })
      bindVal('ns-show-qr', el => { cfg.showQr = el.checked })
      bindVal('ns-wm', el => { cfg.watermark = el.checked })
      bindVal('ns-fsoc', el => { cfg.showFooterSocial = el.checked })
      bindVal('ns-c-mast', el => { cfg.colors.masthead = el.value })
      bindVal('ns-c-head', el => { cfg.colors.headline = el.value })
      bindVal('ns-c-bg', el => { cfg.colors.bg = el.value })
      bindVal('ns-c-badge', el => { cfg.colors.badgeBg = el.value })
      bindVal('ns-zoom', el => { canvas.style.width = `${el.value}%` })

      const handlePhoto = (inputId, targetKey) => {
        container.querySelector('#' + inputId)?.addEventListener('change', e => {
          const f = e.target.files?.[0]; if (!f) return
          const r = new FileReader()
          r.onload = () => { cfg[targetKey] = r.result; pushHist(); draw() }
          r.readAsDataURL(f)
        })
      }
      handlePhoto('ns-photo1', 'imgUrl')
      handlePhoto('ns-photo2', 'imgUrl2')
      handlePhoto('ns-logo', 'logoUrl')

      // Undo / Redo / Reset
      container.querySelector('#ns-undo')?.addEventListener('click', () => {
        if (histIdx > 0) { histIdx--; cfg = JSON.parse(history[histIdx]); renderUi() }
      })
      container.querySelector('#ns-redo')?.addEventListener('click', () => {
        if (histIdx < history.length - 1) { histIdx++; cfg = JSON.parse(history[histIdx]); renderUi() }
      })
      container.querySelector('#ns-reset')?.addEventListener('click', () => {
        cfg = defaultConfig(articles.find(a => a.id === cfg.articleId) || firstArt, cfg.lang)
        pushHist(); renderUi()
      })

      // Exports
      container.querySelector('#ns-dl-png')?.addEventListener('click', async () => { await draw(); downloadCanvasAs(canvas, `telangana-echo-${Date.now()}.png`, 'image/png') })
      container.querySelector('#ns-dl-jpg')?.addEventListener('click', async () => { await draw(); downloadCanvasAs(canvas, `telangana-echo-${Date.now()}.jpg`, 'image/jpeg', 0.94) })
      container.querySelector('#ns-dl-webp')?.addEventListener('click', async () => { await draw(); downloadCanvasAs(canvas, `telangana-echo-${Date.now()}.webp`, 'image/webp', 0.92) })
      container.querySelector('#ns-print')?.addEventListener('click', async () => {
        await draw()
        const dataUrl = canvas.toDataURL('image/png')
        const w = window.open('', '_blank')
        if (!w) return
        w.document.write(`<!doctype html><html><head><title>Telangana Echo Newspaper</title><style>body{margin:0;text-align:center;background:#fff}img{max-width:100%;height:auto}@media print{@page{margin:8mm}}</style></head><body><img src="${dataUrl}" onload="window.print()"></body></html>`)
        w.document.close()
      })
      container.querySelector('#ns-copy-img')?.addEventListener('click', async () => {
        await draw()
        canvas.toBlob(async blob => {
          try {
            await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
            flash?.('Newspaper image copied to clipboard!')
          } catch { flash?.('Copy failed — use Download PNG instead.', true) }
        }, 'image/png')
      })

      // Save custom template
      container.querySelector('#ns-save-tpl')?.addEventListener('click', async () => {
        const name = prompt('Enter custom template name:')
        if (!name || !api) return
        try {
          await api('/api/studio/templates', { name, baseTemplateId: cfg.templateId, themeId: cfg.themeId, config: cfg })
          flash?.(`Template "${name}" saved.`)
          const list = await api('/api/studio/templates')
          customTemplates = list.templates || []
          renderUi()
        } catch (err) { flash?.(err.message, true) }
      })

      // Save & Publish public shareable clipping link
      container.querySelector('#ns-publish-clip')?.addEventListener('click', async () => {
        if (!api) return
        try {
          const r = await api('/api/studio/clippings', {
            articleId: cfg.articleId,
            title: cfg.headline,
            templateId: cfg.templateId,
            themeId: cfg.themeId,
            isPublic: true,
            config: { ...cfg, imgUrl: cfg.imgUrl?.startsWith('data:') ? '' : cfg.imgUrl, imgUrl2: cfg.imgUrl2?.startsWith('data:') ? '' : cfg.imgUrl2 }
          })
          lastSavedClipUrl = `${location.origin}${r.shareUrl}`
          const bar = container.querySelector('#ns-share-bar')
          if (bar) {
            bar.classList.remove('hidden')
            bar.innerHTML = `<strong>Public Link Ready:</strong> <a href="${esc(r.shareUrl)}" target="_blank">${esc(lastSavedClipUrl)}</a> &nbsp; <a class="btn btn-outline btn-sm" target="_blank" href="https://wa.me/?text=${encodeURIComponent(cfg.headline + ' ' + lastSavedClipUrl)}">WhatsApp</a> &nbsp; <a class="btn btn-outline btn-sm" target="_blank" href="https://t.me/share/url?url=${encodeURIComponent(lastSavedClipUrl)}&text=${encodeURIComponent(cfg.headline)}">Telegram</a>`
          }
          flash?.('Newspaper clipping published with public share link!')
        } catch (err) { flash?.(err.message, true) }
      })
    }

    if (api) {
      api('/api/studio/templates').then(r => { customTemplates = r.templates || []; renderUi() }).catch(() => renderUi())
    } else {
      renderUi()
    }
  }

  window.TE_NEWS_STUDIO = { TEMPLATES, THEMES, PRESETS, FONTS, defaultConfig, renderNewspaper, mountStudio }
})()
