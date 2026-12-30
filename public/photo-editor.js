// =====================================================================
// Telangana Echo — Built-in Photo Editing Studio (HTML5 Canvas)
// Preserves original photographs; saves edited derivatives separately.
// Supports: Crop presets, Rotate, Flip, Brightness, Contrast, Saturation,
// Blur, Manual Privacy Masking (Face/Plate Blur Brush), Text Overlay,
// TE NEWS Watermark, Undo/Redo, Before/After compare, JPEG/WEBP compress.
// =====================================================================
(function () {
  class TEPhotoEditor {
    constructor(canvas) {
      this.canvas = canvas
      this.ctx = canvas.getContext('2d')
      this.img = null
      this.originalUrl = ''
      this.rotation = 0
      this.flipX = false
      this.flipY = false
      this.brightness = 100
      this.contrast = 100
      this.saturation = 100
      this.blur = 0
      this.cropRatio = 'free' // free, 16:9, 4:3, 1:1, 4:5, 9:16
      this.watermark = true
      this.overlayText = ''
      this.blurBoxes = [] // [{x,y,w,h}] in normalized 0..1 coordinates
      this.history = []
      this.future = []
      this.compareOriginal = false
      this.ops = []
      this.maskMode = false
      this._bindMaskBrush()
    }

    _snapshot() {
      return JSON.stringify({
        rotation: this.rotation, flipX: this.flipX, flipY: this.flipY,
        brightness: this.brightness, contrast: this.contrast, saturation: this.saturation,
        blur: this.blur, cropRatio: this.cropRatio, watermark: this.watermark,
        overlayText: this.overlayText, blurBoxes: this.blurBoxes, ops: this.ops
      })
    }

    pushHistory(label = '') {
      this.history.push(this._snapshot())
      if (this.history.length > 25) this.history.shift()
      this.future = []
      if (label) this.ops.push(label)
    }

    undo() {
      if (!this.history.length) return
      this.future.push(this._snapshot())
      Object.assign(this, JSON.parse(this.history.pop()))
      this.render()
    }

    redo() {
      if (!this.future.length) return
      this.history.push(this._snapshot())
      Object.assign(this, JSON.parse(this.future.pop()))
      this.render()
    }

    load(src) {
      return new Promise((resolve, reject) => {
        const im = new Image()
        im.crossOrigin = 'anonymous'
        im.onload = () => {
          this.img = im
          this.originalUrl = src
          this.rotation = 0; this.flipX = false; this.flipY = false
          this.brightness = 100; this.contrast = 100; this.saturation = 100; this.blur = 0
          this.cropRatio = 'free'; this.overlayText = ''; this.blurBoxes = []
          this.history = []; this.future = []; this.ops = []
          this.render()
          resolve()
        }
        im.onerror = reject
        im.src = src
      })
    }

    _bindMaskBrush() {
      let dragging = false, sx = 0, sy = 0
      const pt = e => {
        const r = this.canvas.getBoundingClientRect()
        return { x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) }
      }
      this.canvas.addEventListener('pointerdown', e => {
        if (!this.maskMode || !this.img) return
        dragging = true
        const p = pt(e); sx = p.x; sy = p.y
      })
      this.canvas.addEventListener('pointerup', e => {
        if (!dragging) return
        dragging = false
        const p = pt(e)
        const w = Math.abs(p.x - sx), h = Math.abs(p.y - sy)
        if (w > 0.015 && h > 0.015) {
          this.pushHistory('privacy_mask')
          this.blurBoxes.push({ x: Math.min(sx, p.x), y: Math.min(sy, p.y), w, h })
          this.render()
        }
      })
    }

    render() {
      if (!this.img) return
      const im = this.img
      let sw = im.naturalWidth, sh = im.naturalHeight, sx = 0, sy = 0
      const ratioMap = { '16:9': 16 / 9, '4:3': 4 / 3, '1:1': 1, '4:5': 4 / 5, '9:16': 9 / 16 }
      if (!this.compareOriginal && ratioMap[this.cropRatio]) {
        const target = ratioMap[this.cropRatio]
        const cur = sw / sh
        if (cur > target) { const nw = sh * target; sx = (sw - nw) / 2; sw = nw }
        else { const nh = sw / target; sy = (sh - nh) / 2; sh = nh }
      }
      const rot = this.compareOriginal ? 0 : (this.rotation % 360 + 360) % 360
      const swap = rot === 90 || rot === 270
      const maxDim = 1280
      const scale = Math.min(1, maxDim / Math.max(sw, sh))
      const dw = Math.round(sw * scale), dh = Math.round(sh * scale)
      const cw = swap ? dh : dw, ch = swap ? dw : dh
      this.canvas.width = cw
      this.canvas.height = ch
      const ctx = this.ctx
      ctx.save()
      ctx.clearRect(0, 0, cw, ch)
      if (!this.compareOriginal) {
        ctx.filter = `brightness(${this.brightness}%) contrast(${this.contrast}%) saturate(${this.saturation}%) blur(${this.blur}px)`
      }
      ctx.translate(cw / 2, ch / 2)
      ctx.rotate((rot * Math.PI) / 180)
      if (!this.compareOriginal) ctx.scale(this.flipX ? -1 : 1, this.flipY ? -1 : 1)
      ctx.drawImage(im, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh)
      ctx.restore()

      if (this.compareOriginal) {
        ctx.fillStyle = 'rgba(8,27,56,0.82)'
        ctx.fillRect(14, 14, 130, 32)
        ctx.fillStyle = '#fff'; ctx.font = '700 14px Inter, sans-serif'
        ctx.fillText('ORIGINAL', 38, 35)
        return
      }

      // Apply manual privacy masking / face & plate pixelation-blur boxes
      for (const b of this.blurBoxes) {
        const bx = Math.round(b.x * cw), by = Math.round(b.y * ch)
        const bw = Math.max(4, Math.round(b.w * cw)), bh = Math.max(4, Math.round(b.h * ch))
        const off = document.createElement('canvas')
        off.width = bw; off.height = bh
        const oc = off.getContext('2d')
        oc.filter = 'blur(14px)'
        oc.drawImage(this.canvas, bx, by, bw, bh, 0, 0, bw, bh)
        ctx.drawImage(off, bx, by, bw, bh)
      }

      // TE NEWS Watermark
      if (this.watermark) {
        const pad = Math.round(cw * 0.03)
        const size = Math.max(36, Math.round(cw * 0.058))
        ctx.fillStyle = '#D90016'
        ctx.fillRect(cw - pad - size - 78, pad, size, size)
        ctx.fillStyle = '#fff'
        ctx.font = `italic 800 ${Math.round(size * 0.56)}px Georgia, serif`
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText('TE', cw - pad - size / 2 - 78, pad + size / 2 + 1)
        ctx.fillStyle = 'rgba(8,27,56,0.9)'
        ctx.fillRect(cw - pad - 78, pad + Math.round(size * 0.14), 78, Math.round(size * 0.72))
        ctx.fillStyle = '#fff'
        ctx.font = `800 ${Math.round(size * 0.36)}px Inter, sans-serif`
        ctx.fillText('NEWS', cw - pad - 39, pad + size / 2 + 1)
      }

      // Optional text overlay / lower banner
      if (this.overlayText && this.overlayText.trim()) {
        const barH = Math.max(54, Math.round(ch * 0.12))
        ctx.fillStyle = 'rgba(8,27,56,0.88)'
        ctx.fillRect(0, ch - barH, cw, barH)
        ctx.fillStyle = '#D90016'
        ctx.fillRect(0, ch - barH, 8, barH)
        ctx.fillStyle = '#FFFFFF'
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle'
        ctx.font = `700 ${Math.max(20, Math.round(cw * 0.032))}px Inter, 'Noto Sans Telugu', sans-serif`
        ctx.fillText(this.overlayText.trim().slice(0, 72), 24, ch - barH / 2)
      }
    }

    exportDataUrl(mime = 'image/jpeg', quality = 0.88) {
      return this.canvas.toDataURL(mime, quality)
    }
  }

  window.TEPhotoEditor = TEPhotoEditor
})()
