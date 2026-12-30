// =====================================================================
// Telangana Echo — Social Media Poster & Newspaper Clipping Generator
// Renders crisp PNG/JPEG directly in browser Canvas with Noto Sans Telugu
// and includes an inline pure-JS scannable QR-style matrix / code block.
// =====================================================================
(function () {
  const FORMATS = {
    ig_square:   { label: 'Instagram Square (1080×1080)', w: 1080, h: 1080, mode: 'social' },
    ig_portrait: { label: 'Instagram Portrait (1080×1350)', w: 1080, h: 1350, mode: 'social' },
    story:       { label: 'Stories & Reels (1080×1920)', w: 1080, h: 1920, mode: 'social' },
    yt_thumb:    { label: 'YouTube Thumbnail (1280×720)', w: 1280, h: 720, mode: 'yt' },
    fb_post:     { label: 'Facebook Post (1200×630)', w: 1200, h: 630, mode: 'wide' },
    whatsapp:    { label: 'WhatsApp News Card (1080×1080)', w: 1080, h: 1080, mode: 'social' },
    breaking:    { label: 'Breaking News Poster (1080×1350)', w: 1080, h: 1350, mode: 'breaking' },
    clipping:    { label: 'Newspaper Clipping (1080×1350)', w: 1080, h: 1350, mode: 'clipping' }
  }

  // =====================================================================
  // Pure-JS ISO/IEC 18004 QR Code Encoder (Byte Mode, ECC-L, Ver 1-6)
  // Generates genuinely scannable QR codes with zero external dependencies
  // =====================================================================
  const QR_VER_INFO = [
    null,
    { size: 21, total: 26, data: 19, ec: 7, align: [] },
    { size: 25, total: 44, data: 34, ec: 10, align: [6, 18] },
    { size: 29, total: 70, data: 55, ec: 15, align: [6, 22] },
    { size: 33, total: 100, data: 80, ec: 20, align: [6, 26] },
    { size: 37, total: 134, data: 108, ec: 26, align: [6, 30] },
    { size: 41, total: 172, data: 136, ec: 36, align: [6, 34] } // single-block ECC-L tables use 2 blocks for v6
  ]
  const GF_EXP = new Uint8Array(512)
  const GF_LOG = new Uint8Array(256)
  ;(function initGf() {
    let x = 1
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x
      GF_LOG[x] = i
      x <<= 1
      if (x & 0x100) x ^= 0x11d
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255]
  })()
  const gfMul = (a, b) => (a === 0 || b === 0) ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]]
  function polyMul(p, q) {
    const r = new Uint8Array(p.length + q.length - 1)
    for (let i = 0; i < p.length; i++) {
      for (let j = 0; j < q.length; j++) r[i + j] ^= gfMul(p[i], q[j])
    }
    return r
  }
  function rsGenerator(deg) {
    let g = new Uint8Array([1])
    for (let i = 0; i < deg; i++) g = polyMul(g, new Uint8Array([1, GF_EXP[i]]))
    return g
  }
  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount)
    const msg = new Uint8Array(data.length + ecCount)
    msg.set(data)
    for (let i = 0; i < data.length; i++) {
      const coef = msg[i]
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) msg[i + j] ^= gfMul(gen[j], coef)
      }
    }
    return msg.slice(data.length)
  }
  function bchFormat(val) {
    let d = val << 10
    const g = 0x537
    for (let i = 14; i >= 10; i--) if ((d >> i) & 1) d ^= g << (i - 10)
    return ((val << 10) | d) ^ 0x5412
  }
  function buildQrMatrix(text) {
    const bytes = new TextEncoder().encode(String(text || 'https://telanganaecho.in'))
    // Choose smallest version 1..5 (all single RS block under ECC-L; handles up to 106 UTF-8 bytes)
    let ver = 0
    for (let v = 1; v <= 5; v++) {
      if (bytes.length + 2 <= QR_VER_INFO[v].data) { ver = v; break }
    }
    if (!ver) ver = 5 // truncate gracefully if huge URL
    const info = QR_VER_INFO[ver]
    const payload = bytes.slice(0, info.data - 2)
    // Bit stream: 0100 (byte mode), 8-bit length, payload, terminator, pad bytes
    const bits = []
    const pushBits = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1) }
    pushBits(0b0100, 4)
    pushBits(payload.length, 8)
    for (const b of payload) pushBits(b, 8)
    const maxBits = info.data * 8
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0)
    while (bits.length % 8 !== 0) bits.push(0)
    const dataCw = new Uint8Array(info.data)
    let cwIdx = 0
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j]
      dataCw[cwIdx++] = b
    }
    const pads = [0xEC, 0x11]
    for (let p = 0; cwIdx < info.data; p++) dataCw[cwIdx++] = pads[p % 2]
    const ecCw = rsEncode(dataCw, info.ec)
    const finalCw = new Uint8Array(dataCw.length + ecCw.length)
    finalCw.set(dataCw)
    finalCw.set(ecCw, dataCw.length)

    const n = info.size
    const mod = Array.from({ length: n }, () => new Int8Array(n).fill(-1)) // -1=empty, 0=light, 1=dark
    const resv = Array.from({ length: n }, () => new Uint8Array(n))
    const setF = (r, c, v) => { if (r >= 0 && r < n && c >= 0 && c < n) { mod[r][c] = v ? 1 : 0; resv[r][c] = 1 } }
    const placeFinder = (r0, c0) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const inB = r >= 0 && r <= 6 && c >= 0 && c <= 6
          const dark = inB && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4))
          setF(r0 + r, c0 + c, dark)
        }
      }
    }
    placeFinder(0, 0); placeFinder(0, n - 7); placeFinder(n - 7, 0)
    // Alignment pattern (single bottom-right center for ver 2..5)
    if (info.align.length === 2) {
      const a = info.align[1]
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1
          setF(a + r, a + c, dark)
        }
      }
    }
    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      if (!resv[6][i]) setF(6, i, i % 2 === 0)
      if (!resv[i][6]) setF(i, 6, i % 2 === 0)
    }
    // Dark module + reserve format info areas
    setF(4 * ver + 9, 8, 1)
    for (let i = 0; i < 9; i++) {
      if (!resv[8][i]) { resv[8][i] = 1; mod[8][i] = 0 }
      if (!resv[i][8]) { resv[i][8] = 1; mod[i][8] = 0 }
    }
    for (let i = 0; i < 8; i++) {
      if (!resv[8][n - 1 - i]) { resv[8][n - 1 - i] = 1; mod[8][n - 1 - i] = 0 }
      if (!resv[n - 1 - i][8]) { resv[n - 1 - i][8] = 1; mod[n - 1 - i][8] = 0 }
    }
    // Place data bits (zigzag upwards/downwards)
    let bitIdx = 0
    const totalBits = finalCw.length * 8
    let up = true
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col--
      for (let step = 0; step < n; step++) {
        const r = up ? (n - 1 - step) : step
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx
          if (!resv[r][c]) {
            const rawBit = bitIdx < totalBits ? ((finalCw[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) : 0
            // Apply mask pattern 0: (r + c) % 2 === 0
            const masked = ((r + c) % 2 === 0) ? (rawBit ^ 1) : rawBit
            mod[r][c] = masked
            bitIdx++
          }
        }
      }
      up = !up
    }
    // Write format info for ECC Level L (01) + Mask 0 (000) => 0b01000 = 8
    const fmt = bchFormat((0b01 << 3) | 0b000)
    const fmtBit = i => (fmt >> i) & 1
    const c1 = [0, 1, 2, 3, 4, 5, 7, 8]
    c1.forEach((c, i) => { mod[8][c] = fmtBit(14 - i) })
    const r1 = [7, 5, 4, 3, 2, 1, 0]
    r1.forEach((r, i) => { mod[r][8] = fmtBit(6 - i) })
    for (let i = 0; i < 7; i++) mod[n - 1 - i][8] = fmtBit(14 - i)
    for (let i = 0; i < 8; i++) mod[8][n - 8 + i] = fmtBit(7 - i)
    return mod
  }

  function drawQrMatrix(ctx, text, x, y, size) {
    const mod = buildQrMatrix(text)
    const cells = mod.length
    const quiet = 2
    const cs = size / (cells + quiet * 2)
    ctx.save()
    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(x - 4, y - 4, size + 8, size + 8)
    ctx.strokeStyle = '#071B38'
    ctx.lineWidth = 1.5
    ctx.strokeRect(x - 4, y - 4, size + 8, size + 8)
    ctx.fillStyle = '#071B38'
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        if (mod[r][c] === 1) {
          ctx.fillRect(
            x + (c + quiet) * cs,
            y + (r + quiet) * cs,
            Math.ceil(cs + 0.15),
            Math.ceil(cs + 0.15)
          )
        }
      }
    }
    ctx.restore()
  }

  function wrapText(ctx, text, maxWidth) {
    const words = String(text || '').split(/\s+/).filter(Boolean)
    const lines = []
    let current = ''
    for (const w of words) {
      const test = current ? current + ' ' + w : w
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current)
        current = w
      } else {
        current = test
      }
    }
    if (current) lines.push(current)
    return lines
  }

  function loadImage(src) {
    return new Promise(resolve => {
      if (!src) return resolve(null)
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => resolve(img)
      img.onerror = () => resolve(null)
      img.src = src
    })
  }

  function drawSprite(ctx, img, idx, dx, dy, dw, dh) {
    if (!img) {
      ctx.fillStyle = '#1E3A5F'
      ctx.fillRect(dx, dy, dw, dh)
      return
    }
    const iw = img.naturalWidth / 2
    const ih = img.naturalHeight / 2
    const sx = (idx % 2) * iw
    const sy = idx > 1 ? ih : 0
    ctx.drawImage(img, sx, sy, iw, ih, dx, dy, dw, dh)
  }

  function drawCoverImage(ctx, img, spriteIdx, dx, dy, dw, dh) {
    if (spriteIdx !== null) {
      return drawSprite(ctx, img, spriteIdx, dx, dy, dw, dh)
    }
    if (!img) {
      ctx.fillStyle = '#0D2952'
      ctx.fillRect(dx, dy, dw, dh)
      return
    }
    const scale = Math.max(dw / img.naturalWidth, dh / img.naturalHeight)
    const sw = dw / scale
    const sh = dh / scale
    const sx = (img.naturalWidth - sw) / 2
    const sy = (img.naturalHeight - sh) / 2
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh)
  }

  function drawTeBadge(ctx, x, y, size) {
    ctx.save()
    ctx.fillStyle = '#E50914'
    ctx.fillRect(x, y, size, size)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `italic 800 ${Math.round(size * 0.56)}px Georgia, 'Playfair Display', serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('TE', x + size / 2, y + size / 2 + 2)
    ctx.restore()
  }

  async function renderPoster(canvas, opts) {
    const fmt = FORMATS[opts.format] || FORMATS.ig_square
    canvas.width = fmt.w
    canvas.height = fmt.h
    const ctx = canvas.getContext('2d')
    const W = fmt.w, H = fmt.h
    const bg = opts.bgColor || '#071B38'
    const accent = opts.accentColor || '#E50914'
    const isTelugu = /[\u0C00-\u0C7F]/.test((opts.headline || '') + (opts.body || ''))
    const isHindi = /[\u0900-\u097F]/.test((opts.headline || '') + (opts.body || ''))
    const headFont = isTelugu
      ? "'Noto Sans Telugu', sans-serif"
      : isHindi
        ? "'Noto Sans Devanagari', sans-serif"
        : "'Playfair Display', Georgia, serif"
    const bodyFont = "'Inter', 'Noto Sans Telugu', 'Noto Sans Devanagari', sans-serif"

    try { await document.fonts.ready } catch {}

    // Determine image
    const rawImg = String(opts.img || '0')
    const isSprite = /^\d$/.test(rawImg)
    const imgObj = await loadImage(isSprite ? '/photos.png' : rawImg)

    if (fmt.mode === 'clipping') {
      // Authentic broadsheet bilingual newspaper clipping style (TE + EN)
      ctx.fillStyle = '#FCFAF5'
      ctx.fillRect(0, 0, W, H)
      // Subtle paper outer rule & double border
      ctx.strokeStyle = '#071B38'
      ctx.lineWidth = 4
      ctx.strokeRect(24, 24, W - 48, H - 48)
      ctx.strokeStyle = accent
      ctx.lineWidth = 2
      ctx.strokeRect(32, 32, W - 64, H - 64)

      // Top red masthead ribbon
      ctx.fillStyle = accent
      ctx.fillRect(32, 32, W - 64, 14)

      // Masthead
      drawTeBadge(ctx, 56, 60, 82)
      ctx.fillStyle = accent
      ctx.font = "800 58px 'Noto Sans Telugu', Georgia, serif"
      ctx.textAlign = 'center'
      ctx.fillText('తెలంగాణ ఎకో', W / 2 + 28, 108)
      ctx.fillStyle = '#071B38'
      ctx.font = "800 21px 'Playfair Display', Georgia, serif"
      ctx.fillText('TELANGANA ECHO  •  ' + (opts.category || 'SPECIAL REPORT').toUpperCase(), W / 2 + 28, 142)

      // Double rule under masthead
      ctx.strokeStyle = '#141414'
      ctx.lineWidth = 3
      ctx.beginPath(); ctx.moveTo(54, 162); ctx.lineTo(W - 54, 162); ctx.stroke()
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(54, 169); ctx.lineTo(W - 54, 169); ctx.stroke()

      // District, edition & publication date strip
      ctx.fillStyle = '#071B38'
      ctx.font = `700 19px ${bodyFont}`
      ctx.textAlign = 'left'
      ctx.fillText('DISTRICT: ' + (opts.location || 'HYDERABAD').toUpperCase(), 54, 198)
      ctx.textAlign = 'right'
      ctx.fillText((opts.date || new Date().toLocaleDateString('en-IN')).toUpperCase(), W - 54, 198)
      ctx.strokeStyle = '#CBD5E1'
      ctx.beginPath(); ctx.moveTo(54, 212); ctx.lineTo(W - 54, 212); ctx.stroke()

      // Primary headline (uses Telugu font if Telugu text present)
      ctx.textAlign = 'left'
      ctx.fillStyle = '#071B38'
      ctx.font = `800 ${isTelugu ? 42 : 44}px ${headFont}`
      const hLines = wrapText(ctx, opts.headline, W - 108).slice(0, 2)
      let y = 262
      for (const ln of hLines) {
        ctx.fillText(ln, 54, y)
        y += isTelugu ? 58 : 52
      }

      // Optional Secondary Bilingual Headline (e.g. EN under TE or TE under EN)
      if (opts.secondaryHeadline && opts.secondaryHeadline.trim() && opts.secondaryHeadline.trim() !== opts.headline.trim()) {
        const secIsTe = /[\u0C00-\u0C7F]/.test(opts.secondaryHeadline)
        ctx.fillStyle = accent
        ctx.font = `700 ${secIsTe ? 28 : 26}px ${secIsTe ? "'Noto Sans Telugu', sans-serif" : "'Playfair Display', Georgia, serif"}`
        const sLines = wrapText(ctx, opts.secondaryHeadline, W - 108).slice(0, 2)
        for (const ln of sLines) {
          ctx.fillText(ln, 54, y)
          y += secIsTe ? 40 : 34
        }
      }

      // Photo frame
      const imgH = opts.secondaryHeadline ? 330 : 375
      drawCoverImage(ctx, imgObj, isSprite ? Number(rawImg) : null, 54, y + 6, W - 108, imgH)
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 1.5
      ctx.strokeRect(54, y + 6, W - 108, imgH)
      y += imgH + 40

      // Two-column body excerpt
      ctx.fillStyle = '#1E293B'
      ctx.font = `400 22px ${bodyFont}`
      const colW = (W - 108 - 34) / 2
      const bLines = wrapText(ctx, opts.body || '', colW).slice(0, 16)
      const half = Math.ceil(bLines.length / 2)
      let ly = y
      for (const ln of bLines.slice(0, half)) { ctx.fillText(ln, 54, ly); ly += 32 }
      ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.moveTo(W / 2, y - 18); ctx.lineTo(W / 2, H - 186); ctx.stroke()
      ly = y
      for (const ln of bLines.slice(half)) { ctx.fillText(ln, W / 2 + 17, ly); ly += 32 }

      // Social media branding bar
      ctx.fillStyle = '#071B38'
      ctx.fillRect(32, H - 178, W - 64, 40)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = `700 17px ${bodyFont}`
      ctx.textAlign = 'center'
      ctx.fillText('▶ YouTube: Telangana Echo News   •   IG: @TelanganaEcho   •   FB: Telangana Echo   •   WA: Telangana Echo Updates', W / 2, H - 152)

      // Footer attribution + QR
      ctx.fillStyle = '#1E293B'; ctx.font = `700 21px ${bodyFont}`; ctx.textAlign = 'left'
      ctx.fillText('Reported by: ' + (opts.reporter || 'TE NEWS Desk'), 54, H - 98)
      ctx.fillStyle = '#64748B'; ctx.font = `500 17px ${bodyFont}`
      ctx.fillText(opts.url || 'telanganaecho.in', 54, H - 68)
      if (opts.showQr !== false) drawQrMatrix(ctx, opts.url || 'https://telanganaecho.in', W - 146, H - 128, 78)
      return
    }

    if (fmt.mode === 'yt' || fmt.mode === 'wide') {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)
      drawCoverImage(ctx, imgObj, isSprite ? Number(rawImg) : null, 0, 0, W, H)
      const grad = ctx.createLinearGradient(0, 0, W * 0.85, 0)
      grad.addColorStop(0, 'rgba(7, 27, 56, 0.94)')
      grad.addColorStop(0.55, 'rgba(7, 27, 56, 0.72)')
      grad.addColorStop(1, 'rgba(7, 27, 56, 0.12)')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = accent
      ctx.fillRect(0, 0, 14, H)
      drawTeBadge(ctx, 44, 40, 74)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = "800 32px 'Playfair Display', Georgia, serif"
      ctx.textAlign = 'left'
      ctx.fillText('Telangana Echo', 134, 86)

      // Category pill
      ctx.fillStyle = accent
      ctx.fillRect(44, H * 0.34, 240, 44)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = `800 22px ${bodyFont}`
      ctx.fillText((opts.category || 'BREAKING').toUpperCase().slice(0, 18), 60, H * 0.34 + 30)

      ctx.font = `800 ${fmt.mode === 'yt' ? 54 : 46}px ${headFont}`
      const lines = wrapText(ctx, opts.headline, W * 0.62).slice(0, 3)
      let y = H * 0.50
      for (const ln of lines) { ctx.fillText(ln, 44, y); y += isTelugu ? 68 : 60 }

      ctx.fillStyle = '#CBD5E1'
      ctx.font = `600 22px ${bodyFont}`
      ctx.fillText(`${opts.reporter || 'TE NEWS'}  •  ${opts.date || ''}`, 44, H - 46)
      if (opts.showQr !== false && fmt.mode === 'wide') {
        drawQrMatrix(ctx, opts.url || 'https://telanganaecho.in', W - 140, H - 140, 96)
      }
      return
    }

    // Social / Breaking / Story vertical & square cards
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    const imgRatio = fmt.mode === 'breaking' ? 0.50 : (H > 1500 ? 0.52 : 0.54)
    const imgH = Math.round(H * imgRatio)
    drawCoverImage(ctx, imgObj, isSprite ? Number(rawImg) : null, 0, 0, W, imgH)

    // Soft bottom blend into navy card
    const g = ctx.createLinearGradient(0, imgH - 180, 0, imgH + 10)
    g.addColorStop(0, 'rgba(7,27,56,0)')
    g.addColorStop(1, bg)
    ctx.fillStyle = g
    ctx.fillRect(0, imgH - 180, W, 190)

    // Top bar
    drawTeBadge(ctx, 44, 40, 74)
    ctx.fillStyle = 'rgba(7,27,56,0.82)'
    ctx.fillRect(118, 52, 112, 50)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = `900 26px ${bodyFont}`
    ctx.textAlign = 'left'
    ctx.fillText('NEWS', 132, 86)

    // Category ribbon
    const catTxt = (fmt.mode === 'breaking' ? 'BREAKING NEWS' : (opts.category || 'TELANGANA')).toUpperCase()
    ctx.fillStyle = accent
    ctx.font = `800 24px ${bodyFont}`
    const cw = ctx.measureText(catTxt).width + 44
    ctx.fillRect(48, imgH - 24, cw, 50)
    ctx.fillStyle = '#FFFFFF'
    ctx.fillText(catTxt, 70, imgH + 10)

    // Headline
    ctx.fillStyle = '#FFFFFF'
    const hSize = H > 1500 ? 58 : (isTelugu ? 48 : 52)
    ctx.font = `800 ${hSize}px ${headFont}`
    let y = imgH + 92
    const lines = wrapText(ctx, opts.headline, W - 96).slice(0, 4)
    for (const ln of lines) {
      ctx.fillText(ln, 48, y)
      y += isTelugu ? hSize * 1.42 : hSize * 1.18
    }

    // Subtitle / excerpt
    if (opts.body) {
      ctx.fillStyle = '#CBD5E1'
      ctx.font = `400 26px ${bodyFont}`
      const subLines = wrapText(ctx, opts.body, W - 96).slice(0, 2)
      y += 12
      for (const ln of subLines) { ctx.fillText(ln, 48, y); y += 38 }
    }

    // Footer bar
    ctx.fillStyle = accent
    ctx.fillRect(0, H - 14, W, 14)
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'
    ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(48, H - 150); ctx.lineTo(W - 48, H - 150); ctx.stroke()

    ctx.fillStyle = '#FFFFFF'
    ctx.font = `700 24px ${bodyFont}`
    ctx.fillText(opts.watermark || 'Telangana Echo  •  తెలంగాణ ఎకో', 48, H - 102)
    ctx.fillStyle = '#94A3B8'
    ctx.font = `500 21px ${bodyFont}`
    ctx.fillText(`${opts.reporter || 'TE NEWS'}  |  ${opts.date || ''}`, 48, H - 64)

    if (opts.showQr !== false) {
      drawQrMatrix(ctx, opts.url || 'https://telanganaecho.in', W - 150, H - 134, 96)
    }
  }

  // Journalist CR80 Press ID Card — Front (vertical 638×1011 or horizontal 1011×638 @ ~300dpi)
  async function renderPressIdCard(canvas, opts) {
    const horiz = opts.layout === 'horizontal'
    const W = horiz ? 1011 : 638, H = horiz ? 638 : 1011
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d')
    try { await document.fonts.ready } catch {}

    const primary = opts.primaryColor || '#081B38'
    const accent = opts.accentColor || '#D90016'
    const verifyUrl = opts.verifyUrl || `${location.origin}/verify/${encodeURIComponent(opts.verifyToken || opts.idNo || 'TE-ADMIN-0001')}`

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, W, H)

    const logoImg = opts.logoUrl ? await loadImage(opts.logoUrl) : null
    const photoImg = opts.photoUrl ? await loadImage(opts.photoUrl) : null

    if (horiz) {
      // Horizontal CR80 Front
      ctx.fillStyle = primary
      ctx.fillRect(0, 0, W, 152)
      ctx.fillStyle = accent
      ctx.fillRect(0, 142, W, 12)
      if (logoImg) ctx.drawImage(logoImg, 36, 32, 86, 86)
      else drawTeBadge(ctx, 36, 32, 86)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = "800 44px 'Playfair Display', Georgia, serif"
      ctx.textAlign = 'left'
      ctx.fillText('Telangana Echo Media', 146, 78)
      ctx.fillStyle = '#CBD5E1'
      ctx.font = "700 22px 'Noto Sans Telugu', sans-serif"
      ctx.fillText('తెలంగాణ ఎకో  •  COMPANY STAFF ID CARD', 146, 114)
      ctx.fillStyle = accent
      ctx.fillRect(W - 196, 48, 160, 52)
      ctx.fillStyle = '#FFFFFF'
      ctx.font = '800 26px Inter, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText('PRESS', W - 116, 83)

      // Photo left
      ctx.save()
      ctx.beginPath(); ctx.roundRect(42, 190, 210, 250, 14); ctx.closePath()
      ctx.fillStyle = '#E2E8F0'; ctx.fill(); ctx.clip()
      if (photoImg) drawCoverImage(ctx, photoImg, null, 42, 190, 210, 250)
      else {
        ctx.fillStyle = primary; ctx.font = '800 84px Georgia, serif'
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText((opts.name || 'T')[0].toUpperCase(), 147, 315)
      }
      ctx.restore()
      ctx.strokeStyle = primary; ctx.lineWidth = 4
      ctx.beginPath(); ctx.roundRect(42, 190, 210, 250, 14); ctx.stroke()

      // Details middle
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'
      ctx.fillStyle = primary
      ctx.font = "800 38px 'Playfair Display', Georgia, serif"
      ctx.fillText(String(opts.name || 'Staff Member').slice(0, 26), 284, 232)
      ctx.fillStyle = accent
      ctx.font = '800 22px Inter, sans-serif'
      ctx.fillText((opts.role || 'STAFF REPORTER').toUpperCase(), 284, 268)

      const rows = [
        ['EMP ID', opts.idNo || 'TE-REP-0001'],
        ['DEPT', opts.department || 'Editorial'],
        ['DISTRICT', opts.district || 'Hyderabad'],
        ['VALIDITY', `${opts.issueDate || ''} → ${opts.valid || '2028-12-31'}`]
      ]
      rows.forEach(([k, v], i) => {
        const yy = 326 + i * 40
        ctx.fillStyle = '#64748B'; ctx.font = '700 18px Inter, sans-serif'
        ctx.fillText(k, 284, yy)
        ctx.fillStyle = '#101828'; ctx.font = '700 21px Inter, sans-serif'
        ctx.fillText(String(v || '—'), 410, yy)
      })

      // QR right
      drawQrMatrix(ctx, verifyUrl, W - 210, 232, 166)
      ctx.fillStyle = '#475569'; ctx.font = '700 14px Inter, sans-serif'; ctx.textAlign = 'center'
      ctx.fillText('SCAN TO VERIFY', W - 127, 424)

      // Bottom band
      ctx.fillStyle = primary
      ctx.fillRect(0, H - 62, W, 62)
      ctx.fillStyle = '#FFFFFF'; ctx.font = '600 17px Inter, sans-serif'; ctx.textAlign = 'left'
      ctx.fillText('Company-issued identification only  •  Not a government press accreditation', 36, H - 24)
      ctx.textAlign = 'right'; ctx.fillStyle = '#FCA5A5'
      ctx.fillText((opts.status || 'ACTIVE').toUpperCase(), W - 36, H - 24)
      return
    }

    // Vertical CR80 Front (638×1011)
    ctx.fillStyle = primary
    ctx.fillRect(0, 0, W, 232)
    ctx.fillStyle = accent
    ctx.fillRect(0, 222, W, 14)

    // Lanyard slot
    ctx.fillStyle = '#F5F7FA'
    ctx.fillRect(W / 2 - 48, 20, 96, 18)

    if (logoImg) ctx.drawImage(logoImg, 44, 66, 84, 84)
    else drawTeBadge(ctx, 44, 66, 84)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = "800 35px 'Playfair Display', Georgia, serif"
    ctx.textAlign = 'left'
    ctx.fillText('Telangana Echo', 148, 106)
    ctx.fillStyle = '#CBD5E1'
    ctx.font = "700 19px 'Noto Sans Telugu', sans-serif"
    ctx.fillText('తెలంగాణ ఎకో  •  STAFF ID', 148, 140)

    ctx.fillStyle = accent
    ctx.fillRect(W / 2 - 90, 178, 180, 38)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 22px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('PRESS', W / 2, 205)

    // Photo circle
    ctx.save()
    ctx.beginPath(); ctx.arc(W / 2, 360, 106, 0, Math.PI * 2); ctx.closePath()
    ctx.fillStyle = '#E2E8F0'; ctx.fill(); ctx.clip()
    if (photoImg) drawCoverImage(ctx, photoImg, null, W / 2 - 106, 254, 212, 212)
    else {
      ctx.fillStyle = primary; ctx.font = '800 72px Georgia, serif'
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
      ctx.fillText((opts.name || 'T')[0].toUpperCase(), W / 2, 360)
    }
    ctx.restore()
    ctx.strokeStyle = primary; ctx.lineWidth = 6
    ctx.beginPath(); ctx.arc(W / 2, 360, 106, 0, Math.PI * 2); ctx.stroke()

    // Name & Role
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'
    ctx.fillStyle = primary
    ctx.font = "800 36px 'Playfair Display', Georgia, serif"
    ctx.fillText(String(opts.name || 'Journalist Name').slice(0, 24), W / 2, 526)
    ctx.fillStyle = accent
    ctx.font = '800 21px Inter, sans-serif'
    ctx.fillText((opts.role || 'STAFF REPORTER').toUpperCase(), W / 2, 562)

    // Metadata box
    ctx.fillStyle = '#F4F7FC'
    ctx.fillRect(46, 594, W - 92, 214)
    ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 2
    ctx.strokeRect(46, 594, W - 92, 214)
    ctx.textAlign = 'left'
    const rows = [
      ['ID NO', opts.idNo || 'TE-ADMIN-0001'],
      ['DEPT', opts.department || 'Editorial'],
      ['DISTRICT', opts.district || 'Hyderabad'],
      ['VALID', `${opts.issueDate || ''} → ${opts.valid || '2028-12-31'}`]
    ]
    rows.forEach(([k, v], i) => {
      const yy = 640 + i * 44
      ctx.fillStyle = '#64748B'; ctx.font = '700 17px Inter, sans-serif'
      ctx.fillText(k, 70, yy)
      ctx.fillStyle = primary; ctx.font = '800 19px Inter, sans-serif'
      ctx.fillText(String(v || '—').slice(0, 26), 192, yy)
    })

    // QR + footer
    drawQrMatrix(ctx, verifyUrl, 52, 836, 124)
    ctx.fillStyle = primary; ctx.font = '800 21px Inter, sans-serif'
    ctx.fillText('Telangana Echo Media', 200, 876)
    ctx.fillStyle = '#475569'; ctx.font = '600 16px Inter, sans-serif'
    ctx.fillText('Scan QR to verify live status', 200, 904)
    ctx.fillStyle = '#64748B'; ctx.font = '500 14px Inter, sans-serif'
    ctx.fillText('Company ID • Not Govt. Accredited', 200, 932)

    ctx.fillStyle = primary
    ctx.fillRect(0, H - 24, W, 24)
    ctx.fillStyle = accent
    ctx.fillRect(0, H - 30, W, 6)
  }

  // Journalist CR80 Press ID Card — Back Side
  async function renderPressIdCardBack(canvas, opts) {
    const horiz = opts.layout === 'horizontal'
    const W = horiz ? 1011 : 638, H = horiz ? 638 : 1011
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d')
    try { await document.fonts.ready } catch {}

    const primary = opts.primaryColor || '#081B38'
    const accent = opts.accentColor || '#D90016'
    const verifyUrl = opts.verifyUrl || `${location.origin}/verify/${encodeURIComponent(opts.verifyToken || opts.idNo || 'TE-ADMIN-0001')}`
    const sigImg = opts.signatureUrl ? await loadImage(opts.signatureUrl) : null

    ctx.fillStyle = '#FFFFFF'
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = primary
    ctx.fillRect(0, 0, W, horiz ? 82 : 112)
    ctx.fillStyle = accent
    ctx.fillRect(0, horiz ? 82 : 112, W, 8)
    ctx.fillStyle = '#FFFFFF'
    ctx.textAlign = 'center'
    ctx.font = `800 ${horiz ? 28 : 26}px 'Playfair Display', Georgia, serif`
    ctx.fillText('Telangana Echo Media — Official Card Terms', W / 2, horiz ? 50 : 68)

    ctx.textAlign = 'left'
    ctx.fillStyle = '#101828'
    let y = horiz ? 132 : 170
    const pad = 44
    const maxW = W - pad * 2
    ctx.font = '700 18px Inter, sans-serif'
    ctx.fillText('VERIFICATION INSTRUCTIONS', pad, y); y += 28
    ctx.font = '400 16px Inter, sans-serif'; ctx.fillStyle = '#334155'
    for (const ln of wrapText(ctx, `Scan the QR code on the front or visit ${verifyUrl} to confirm live employment status. Revoked or expired cards are invalid immediately.`, maxW)) {
      ctx.fillText(ln, pad, y); y += 24
    }
    y += 16
    ctx.fillStyle = '#101828'; ctx.font = '700 18px Inter, sans-serif'
    ctx.fillText('COMPANY IDENTIFICATION DISCLAIMER', pad, y); y += 28
    ctx.font = '400 16px Inter, sans-serif'; ctx.fillStyle = '#334155'
    for (const ln of wrapText(ctx, 'This card is a company-issued identification issued strictly by Telangana Echo Media. It does not constitute government press accreditation and does not grant administrative system access.', maxW)) {
      ctx.fillText(ln, pad, y); y += 24
    }
    y += 16
    ctx.fillStyle = '#101828'; ctx.font = '700 18px Inter, sans-serif'
    ctx.fillText('IF FOUND / LOST CARD REPORTING', pad, y); y += 28
    ctx.font = '400 16px Inter, sans-serif'; ctx.fillStyle = '#334155'
    const contactLine = opts.officialContact || 'Please report lost cards via the Contact Us page on the official Telangana Echo website.'
    for (const ln of wrapText(ctx, contactLine, maxW)) {
      ctx.fillText(ln, pad, y); y += 24
    }
    if (opts.blood) {
      y += 10
      ctx.fillStyle = accent; ctx.font = '800 18px Inter, sans-serif'
      ctx.fillText(`Blood Group (Emergency): ${opts.blood}`, pad, y)
    }

    // Signature block near bottom
    const sigY = H - (horiz ? 150 : 210)
    if (sigImg) {
      ctx.drawImage(sigImg, pad, sigY - 58, 220, 62)
    }
    ctx.strokeStyle = primary; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(pad, sigY + 12); ctx.lineTo(pad + 260, sigY + 12); ctx.stroke()
    ctx.fillStyle = primary; ctx.font = '700 16px Inter, sans-serif'
    ctx.fillText(opts.signatureLabel || 'Authorised Signatory', pad, sigY + 36)
    ctx.fillStyle = '#64748B'; ctx.font = '500 14px Inter, sans-serif'
    ctx.fillText('Telangana Echo Media', pad, sigY + 58)

    // Verification QR repeat on back right
    drawQrMatrix(ctx, verifyUrl, W - pad - 110, sigY - 40, 110)

    ctx.fillStyle = primary
    ctx.fillRect(0, H - 28, W, 28)
    ctx.fillStyle = '#FFFFFF'; ctx.font = '600 13px Inter, sans-serif'; ctx.textAlign = 'center'
    ctx.fillText(`ID: ${opts.idNo || 'TE-ADMIN-0001'}  •  Property of Telangana Echo Media`, W / 2, H - 9)
  }

  // Exact CR80 (85.60 × 53.98 mm) print dialog for Front+Back or Batch cards
  function printCr80Cards(pairs, layout = 'vertical', title = 'Telangana Echo CR80 ID Cards') {
    const wMm = layout === 'horizontal' ? '85.6mm' : '53.98mm'
    const hMm = layout === 'horizontal' ? '53.98mm' : '85.6mm'
    const blocks = pairs.map(p => `
      <div class="pair">
        <img class="cr80" src="${p.front}" alt="Front">
        ${p.back ? `<img class="cr80" src="${p.back}" alt="Back">` : ''}
      </div>`).join('')
    const w = window.open('', '_blank', 'width=900,height=900')
    if (!w) return window.print()
    w.document.write(`<!doctype html><html><head><title>${title}</title>
      <style>
        body{margin:10mm;font-family:Inter,sans-serif;background:#fff}
        .pair{display:flex;gap:8mm;flex-wrap:wrap;margin-bottom:8mm;page-break-inside:avoid}
        .cr80{width:${wMm};height:${hMm};border:0.3mm dashed #94A3B8;object-fit:cover}
        @media print{@page{margin:8mm}}
      </style></head><body>${blocks}<script>window.onload=()=>window.print()</script></body></html>`)
    w.document.close()
  }

  // YouTube Channel Banner (2560×1440 standard)
  async function renderYoutubeBanner(canvas, opts) {
    const W = 2560, H = 1440
    canvas.width = W; canvas.height = H
    const ctx = canvas.getContext('2d')
    try { await document.fonts.ready } catch {}

    ctx.fillStyle = '#071B38'
    ctx.fillRect(0, 0, W, H)
    const g = ctx.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 1300)
    g.addColorStop(0, '#102C54')
    g.addColorStop(1, '#051124')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, H)

    // Red top/bottom accent stripes
    ctx.fillStyle = '#E50914'
    ctx.fillRect(0, 0, W, 18)
    ctx.fillRect(0, H - 18, W, 18)

    // Safe area (1546×423 centered)
    drawTeBadge(ctx, 590, 560, 190)
    ctx.textAlign = 'left'
    ctx.fillStyle = '#FFFFFF'
    ctx.font = "800 112px 'Playfair Display', Georgia, serif"
    ctx.fillText(opts.title || 'Telangana Echo News', 816, 654)
    ctx.fillStyle = '#E2E8F0'
    ctx.font = "700 46px 'Noto Sans Telugu', sans-serif"
    ctx.fillText(opts.subtitle || 'ప్రజల గొంతుక — తెలంగాణ ప్రతిధ్వని', 816, 728)

    // Pillar bar
    ctx.fillStyle = '#E50914'
    ctx.fillRect(816, 766, 1140, 62)
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 32px Inter, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('TE LIVE  •  TE GROUND  •  TE EXPOSE  •  TE FACT CHECK  •  33 DISTRICTS', 816 + 570, 808)
  }

  function downloadCanvas(canvas, filename, mime = 'image/png') {
    const a = document.createElement('a')
    a.download = filename
    a.href = canvas.toDataURL(mime, 0.94)
    a.click()
  }

  function printClippingCanvas(canvas, title = 'Telangana Echo Clipping') {
    const dataUrl = canvas.toDataURL('image/png')
    const w = window.open('', '_blank', 'width=820,height=960')
    if (!w) return window.print()
    w.document.write(`<!doctype html><html><head><title>${title}</title><style>body{margin:0;display:grid;place-items:center;background:#fff}img{max-width:100%;height:auto}@page{margin:6mm}</style></head><body><img src="${dataUrl}" onload="window.print()"></body></html>`)
    w.document.close()
  }

  window.TE_POSTER = { FORMATS, drawQrMatrix, buildQrMatrix, renderPoster, renderPressIdCard, renderPressIdCardBack, printCr80Cards, renderYoutubeBanner, downloadCanvas, printClippingCanvas }
})()
