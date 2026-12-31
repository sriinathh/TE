import fs from 'node:fs'
import { randomBytes, randomUUID } from 'node:crypto'
import { DB_PATH, logAudit } from './db.mjs'

export const ID_CARD_STATUSES = ['draft', 'issued', 'active', 'expired', 'suspended', 'revoked', 'lost', 'reissued']

export function initV3Schema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS id_cards (
      id TEXT PRIMARY KEY,
      verify_token TEXT UNIQUE NOT NULL,
      employee_id TEXT UNIQUE NOT NULL,
      user_id TEXT DEFAULT '',
      full_name TEXT NOT NULL,
      designation TEXT NOT NULL,
      department TEXT DEFAULT 'Editorial',
      district TEXT DEFAULT 'Hyderabad',
      photo_url TEXT DEFAULT '',
      blood_group TEXT DEFAULT '',
      issue_date TEXT NOT NULL,
      expiry_date TEXT NOT NULL,
      signature_label TEXT DEFAULT 'Authorised Signatory, Telangana Echo Media',
      card_layout TEXT DEFAULT 'vertical',
      status TEXT DEFAULT 'active',
      notes TEXT DEFAULT '',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audio_plays (
      id TEXT PRIMARY KEY,
      article_id TEXT DEFAULT '',
      lang TEXT DEFAULT 'en',
      mode TEXT DEFAULT 'article',
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS translations_cache (
      cache_key TEXT PRIMARY KEY,
      article_id TEXT DEFAULT '',
      target_lang TEXT NOT NULL,
      title TEXT DEFAULT '',
      body TEXT DEFAULT '',
      provider TEXT DEFAULT '',
      created_at INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_id_cards_token ON id_cards(verify_token);
    CREATE INDEX IF NOT EXISTS idx_audio_plays_created ON audio_plays(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_trans_cache_art ON translations_cache(article_id, target_lang);
  `)

  // Update Chief Admin display profile cleanly WITHOUT changing existing password
  db.prepare(`UPDATE users SET name='SRINATH POTHARAJU', bio='Chief Administrator, Telangana Echo Media.' WHERE id='user-admin' AND username='admin'`).run()

  // Seed TE-ADMIN-0001 verified company ID card once if missing
  const hasAdminCard = db.prepare('SELECT id FROM id_cards WHERE employee_id=?').get('TE-ADMIN-0001')
  if (!hasAdminCard) {
    const now = Date.now()
    const issue = new Date().toISOString().slice(0, 10)
    const expDate = new Date()
    expDate.setFullYear(expDate.getFullYear() + 2)
    const token = 'TEV-' + randomBytes(9).toString('base64url')
    db.prepare(`
      INSERT INTO id_cards (id, verify_token, employee_id, user_id, full_name, designation, department, district, blood_group, issue_date, expiry_date, status, notes, created_at, updated_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,'active','Company-issued Chief Administrator ID',?,?)
    `).run(
      'card-admin-0001', token, 'TE-ADMIN-0001', 'user-admin',
      'SRINATH POTHARAJU', 'Chief Administrator', 'Executive & Newsroom',
      'Hyderabad', '', issue, expDate.toISOString().slice(0, 10), now, now
    )
  }
}

// In-memory LRU audio cache for server-side TTS (Telugu / Hindi / English MP3)
const ttsCache = new Map()
const TTS_CACHE_MAX = 160

async function fetchTtsAudioBuffer(text, lang) {
  const clean = String(text || '').trim().slice(0, 220)
  const tl = ['te', 'hi', 'en'].includes(lang) ? lang : 'en'
  if (!clean) throw new Error('Empty text')
  const cacheKey = `${tl}:${clean}`
  if (ttsCache.has(cacheKey)) {
    return ttsCache.get(cacheKey)
  }

  // Optional: Google Cloud TTS when configured
  if (process.env.TTS_PROVIDER === 'google' && process.env.TTS_API_KEY) {
    const voiceMap = {
      te: { languageCode: 'te-IN', name: 'te-IN-Standard-A' },
      hi: { languageCode: 'hi-IN', name: 'hi-IN-Standard-A' },
      en: { languageCode: 'en-IN', name: 'en-IN-Standard-A' }
    }
    const r = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(process.env.TTS_API_KEY)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: { text: clean },
        voice: voiceMap[tl] || voiceMap.en,
        audioConfig: { audioEncoding: 'MP3', speakingRate: 1.0 }
      }),
      signal: AbortSignal.timeout(15_000)
    })
    if (r.ok) {
      const j = await r.json()
      if (j.audioContent) {
        const buf = Buffer.from(j.audioContent, 'base64')
        if (ttsCache.size >= TTS_CACHE_MAX) ttsCache.delete(ttsCache.keys().next().value)
        ttsCache.set(cacheKey, buf)
        return buf
      }
    }
  }

  // Zero-key real MP3 speech (crystal-clear Telugu, Hindi & English voices on ALL devices!)
  const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(clean)}`
  const r = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36' },
    signal: AbortSignal.timeout(12_000)
  })
  if (!r.ok) throw new Error(`TTS provider returned HTTP ${r.status}`)
  const buf = Buffer.from(await r.arrayBuffer())
  if (!buf.length) throw new Error('TTS returned empty audio')
  if (ttsCache.size >= TTS_CACHE_MAX) ttsCache.delete(ttsCache.keys().next().value)
  ttsCache.set(cacheKey, buf)
  return buf
}

export function handleV3Get(ctx) {
  const { req, res, pathname, parsed, db, sendJson, getAuthUser, getLiveReadersCount, sseCount } = ctx

  // Public Server-Side TTS Audio Stream (real MP3 voice for Telugu, Hindi & English)
  if (pathname === '/api/tts' || pathname === '/api/v1/tts') {
    const lang = String(parsed?.searchParams?.get('lang') || 'en').slice(0, 2).toLowerCase()
    const text = String(parsed?.searchParams?.get('text') || '').trim().slice(0, 240)
    if (!text) return sendJson(res, { error: 'Missing text parameter' }, 400)
    fetchTtsAudioBuffer(text, lang)
      .then(buf => {
        res.writeHead(200, {
          'Content-Type': 'audio/mpeg',
          'Content-Length': buf.length,
          'Cache-Control': 'public, max-age=86400',
          'Accept-Ranges': 'bytes',
          'X-Content-Type-Options': 'nosniff'
        })
        res.end(buf)
      })
      .catch(err => {
        sendJson(res, { error: err.message || 'TTS audio unavailable' }, 502)
      })
    return true
  }

  // Public Versioned Health & Metrics
  if (pathname === '/api/v1/health') {
    const mem = process.memoryUsage()
    return sendJson(res, {
      ok: true,
      version: '3.0.0',
      uptimeSec: Math.round(process.uptime()),
      db: 'sqlite',
      memoryMb: Math.round(mem.rss / 1024 / 1024),
      articles: db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='published'").get().c,
      activeIdCards: db.prepare("SELECT COUNT(*) as c FROM id_cards WHERE status='active'").get().c
    })
  }

  // Public QR Verification Lookup: /api/verify/:token or /api/v1/verify/:token
  const verM = pathname.match(/^\/api(?:\/v1)?\/verify\/([^/]+)$/)
  if (verM) {
    const key = decodeURIComponent(verM[1]).trim()
    const card = db.prepare(`
      SELECT verify_token, employee_id, full_name, designation, department, district, photo_url, issue_date, expiry_date, status, updated_at
      FROM id_cards WHERE verify_token=? OR UPPER(employee_id)=UPPER(?)
    `).get(key, key)
    if (!card) {
      return sendJson(res, { valid: false, status: 'invalid', message: 'No matching Telangana Echo Media staff ID record found.' }, 404)
    }
    const today = new Date().toISOString().slice(0, 10)
    const effectiveStatus = (card.status === 'active' && card.expiry_date && card.expiry_date < today) ? 'expired' : card.status
    return sendJson(res, {
      valid: effectiveStatus === 'active',
      status: effectiveStatus,
      employee_id: card.employee_id,
      full_name: card.full_name,
      designation: card.designation,
      department: card.department,
      district: card.district,
      photo_url: card.photo_url,
      issue_date: card.issue_date,
      expiry_date: card.expiry_date,
      organisation: 'Telangana Echo Media',
      disclaimer: 'Company-issued staff identification only. Not a government press accreditation and does not grant dashboard access.',
      updated_at: card.updated_at
    })
  }

  // Public Echo Voice stats (aggregate play count only)
  if (pathname === '/api/v1/audio/stats') {
    const total = db.prepare('SELECT COUNT(*) as c FROM audio_plays').get().c
    const byLang = db.prepare('SELECT lang, COUNT(*) as count FROM audio_plays GROUP BY lang').all()
    return sendJson(res, { total, byLang, ttsProvider: process.env.TTS_PROVIDER || 'browser-speech-synthesis' })
  }

  // Public versioned articles list (paginated!)
  if (pathname === '/api/v1/articles') {
    const limit = Math.min(50, Math.max(1, Number(ctx.parsed.searchParams.get('limit') || 20)))
    const offset = Math.max(0, Number(ctx.parsed.searchParams.get('offset') || 0))
    const rows = db.prepare("SELECT id, slug, cat_slug, district, en_title, te_title, hi_title, img, author_name, views, created_at FROM articles WHERE status='published' ORDER BY created_at DESC LIMIT ? OFFSET ?").all(limit, offset)
    const total = db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='published'").get().c
    return sendJson(res, { total, limit, offset, items: rows })
  }

  // Public Echo AI & Cloud Integrations readiness (NEVER exposes secret keys!)
  if (pathname === '/api/public/ai-status' || pathname === '/api/v1/ai/status' || pathname === '/api/v1/integrations/status') {
    const hasGroq = !!(process.env.GROQ_API_KEY || process.env.groq_api)
    const hasMistral = !!process.env.MISTRAL_API_KEY
    const hasOpenRouter = !!(process.env.OPENROUTER_API_KEY || process.env.open_router)
    const hasGemini = !!process.env.GEMINI_API_KEY
    const hasTranslate = !!process.env.TRANSLATE_KEY
    const anyAi = hasGroq || hasMistral || hasOpenRouter || hasGemini
    return sendJson(res, {
      groqConfigured: hasGroq,
      mistralConfigured: hasMistral,
      openrouterConfigured: hasOpenRouter,
      geminiConfigured: hasGemini,
      translateConfigured: hasTranslate,
      cloudTranslateReady: anyAi || hasTranslate,
      cloudTtsConfigured: !!process.env.TTS_API_KEY,
      weatherProvider: 'Open-Meteo (live)',
      model: hasGroq
        ? (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile')
        : hasMistral
          ? (process.env.MISTRAL_MODEL || 'mistral-small-latest')
          : hasOpenRouter
            ? (process.env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free')
            : (hasGemini ? (process.env.GEMINI_MODEL || 'gemini-2.0-flash') : 'local-nlp'),
      label: hasGroq && hasMistral ? 'Echo AI (Groq + Mistral' + (hasOpenRouter ? ' + OpenRouter)' : ')')
        : hasGroq ? 'Groq AI'
        : hasMistral ? 'Mistral AI'
        : hasOpenRouter ? 'OpenRouter AI'
        : (hasGemini ? 'Gemini AI' : 'Echo NLP')
    })
  }

  // Admin: ID Cards list
  if (pathname === '/api/admin/id-cards' || pathname === '/api/v1/id-cards') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    const cards = db.prepare('SELECT * FROM id_cards ORDER BY created_at DESC').all()
    return sendJson(res, { cards, statuses: ID_CARD_STATUSES })
  }

  // Admin: Real System Health & Audio Analytics
  if (pathname === '/api/admin/system-health') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    const mem = process.memoryUsage()
    const dbBytes = fs.existsSync(DB_PATH) ? fs.statSync(DB_PATH).size : 0
    return sendJson(res, {
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSec: Math.round(process.uptime()),
      memoryRssMb: +(mem.rss / 1024 / 1024).toFixed(1),
      memoryHeapMb: +(mem.heapUsed / 1024 / 1024).toFixed(1),
      dbSizeKb: Math.round(dbBytes / 1024),
      liveReaders: getLiveReadersCount(),
      sseClients: sseCount,
      counts: {
        articles: db.prepare('SELECT COUNT(*) as c FROM articles').get().c,
        published: db.prepare("SELECT COUNT(*) as c FROM articles WHERE status='published'").get().c,
        users: db.prepare('SELECT COUNT(*) as c FROM users').get().c,
        idCards: db.prepare('SELECT COUNT(*) as c FROM id_cards').get().c,
        activeCards: db.prepare("SELECT COUNT(*) as c FROM id_cards WHERE status='active'").get().c,
        audioPlays: db.prepare('SELECT COUNT(*) as c FROM audio_plays').get().c,
        epapers: db.prepare('SELECT COUNT(*) as c FROM epapers').get().c,
        aiCalls: db.prepare('SELECT COUNT(*) as c FROM ai_usage').get().c,
        grievances: db.prepare('SELECT COUNT(*) as c FROM grievances').get().c
      },
      integrations: {
        mistralAi: !!process.env.MISTRAL_API_KEY,
        geminiAi: !!process.env.GEMINI_API_KEY,
        googleTranslate: !!process.env.TRANSLATE_KEY,
        cloudTts: !!process.env.TTS_API_KEY,
        ttsProvider: process.env.TTS_PROVIDER || 'Browser SpeechSynthesis (fallback)'
      }
    })
  }

  return false
}

// =====================================================================
// Multilingual Local NLP Fallback (English | తెలుగు | हिन्दी)
// Zero-dependency extractive summarization, key-fact extraction,
// TF-overlap related matching & grounded Q&A when Mistral key is absent
// =====================================================================
const NLP_STOP = new Set([
  'the', 'and', 'for', 'that', 'this', 'with', 'from', 'have', 'has', 'had', 'were', 'was', 'are', 'will',
  'would', 'could', 'about', 'into', 'over', 'after', 'before', 'their', 'there', 'which', 'what', 'when',
  'where', 'been', 'being', 'also', 'more', 'said', 'says', 'they', 'them', 'then', 'than', 'some', 'such',
  'only', 'very', 'just', 'like', 'your', 'our', 'his', 'her', 'its', 'not', 'but', 'can', 'all', 'any',
  'మరియు', 'అని', 'ఈ', 'ఆ', 'ఒక', 'కోసం', 'లో', 'నుండి', 'తో', 'ద్వారా', 'కూడా', 'ఉంది', 'ఉన్నాయి',
  'और', 'के', 'की', 'का', 'में', 'से', 'को', 'पर', 'है', 'हैं', 'था', 'थी', 'थे', 'एक', 'यह', 'वह', 'भी', 'ने'
])

function nlpTokens(text) {
  return String(text || '')
    .toLowerCase()
    .split(/[^a-z0-9\u0C00-\u0C7F\u0900-\u097F]+/)
    .filter(w => w.length >= 2 && !NLP_STOP.has(w))
}

function splitSentences(text) {
  return String(text || '')
    .split(/(?<=[.!?।])\s+|\n+/)
    .map(s => s.replace(/\s+/g, ' ').trim())
    .filter(s => s.length >= 18)
}

function scoreSentences(sents, queryTokens = []) {
  const freq = new Map()
  for (const s of sents) {
    for (const w of nlpTokens(s)) freq.set(w, (freq.get(w) || 0) + 1)
  }
  const qSet = new Set(queryTokens)
  return sents.map((s, idx) => {
    const toks = nlpTokens(s)
    if (!toks.length) return { s, idx, score: 0 }
    let sc = toks.reduce((sum, w) => sum + (freq.get(w) || 0), 0) / Math.sqrt(toks.length)
    // Lead sentences carry strong newsroom weight
    if (idx === 0) sc *= 1.35
    else if (idx === 1) sc *= 1.15
    // Boost sentences matching the reader's question
    if (qSet.size) {
      let hit = 0
      for (const w of new Set(toks)) if (qSet.has(w)) hit++
      sc += hit * 6
    }
    return { s, idx, score: sc }
  })
}

function findRelatedArticles(db, queryText, excludeId = '') {
  const qToks = new Set(nlpTokens(queryText))
  if (!qToks.size) return []
  const rows = db.prepare("SELECT id, slug, cat_slug, district, en_title, te_title, hi_title FROM articles WHERE status='published' ORDER BY created_at DESC LIMIT 80").all()
  return rows
    .filter(r => r.id !== excludeId && r.slug !== excludeId)
    .map(r => {
      const rToks = new Set(nlpTokens(`${r.en_title} ${r.te_title} ${r.hi_title} ${r.district} ${r.cat_slug}`))
      let overlap = 0
      for (const w of qToks) if (rToks.has(w)) overlap++
      const score = rToks.size ? overlap / Math.sqrt(qToks.size * rToks.size) : 0
      return { id: r.id, slug: r.slug, title: r.en_title || r.te_title || r.hi_title, teTitle: r.te_title, hiTitle: r.hi_title, district: r.district, score }
    })
    .filter(m => m.score > 0.08)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
}

function echoNlpAssist({ mode, question, lang, articleRow, sourceText, related, db }) {
  const sents = splitSentences(sourceText)
  const heading = lang === 'te' ? 'సారాంశం' : lang === 'hi' ? 'सारांश' : 'Summary'

  if (mode === 'translate' && articleRow) {
    const tTitle = lang === 'te' ? articleRow.te_title : lang === 'hi' ? articleRow.hi_title : articleRow.en_title
    const tBody = lang === 'te' ? articleRow.te_body : lang === 'hi' ? articleRow.hi_body : articleRow.en_body
    if (tTitle || tBody) {
      return `${tTitle ? tTitle + '\n\n' : ''}${(tBody || '').slice(0, 1400)}`
    }
    return lang === 'te'
      ? 'ఈ వ్యాసానికి ఆమోదించిన తెలుగు అనువాదం అందుబాటులో లేదు. .env లో MISTRAL_API_KEY జోడిస్తే తక్షణ AI అనువాదం పని చేస్తుంది.'
      : lang === 'hi'
        ? 'इस लेख का स्वीकृत हिंदी अनुवाद उपलब्ध नहीं है। .env में MISTRAL_API_KEY जोड़ने पर तुरंत AI अनुवाद उपलब्ध होगा।'
        : 'An approved English version is not stored yet. Add MISTRAL_API_KEY to .env for instant neural translation.'
  }

  if (mode === 'facts') {
    const nums = [...new Set((sourceText.match(/(?:₹|Rs\.?\s*)?\d[\d,.]*(?:\s*(?:crore|lakh|km|%|MW|million|billion|కోట్ల|లక్షల|करोड़|लाख))?/gi) || []).map(x => x.trim()))].slice(0, 8)
    const dists = db.prepare('SELECT name_en FROM districts').all().map(d => d.name_en).filter(d => sourceText.toLowerCase().includes(d.toLowerCase()))
    const topWords = new Map()
    for (const w of nlpTokens(sourceText)) topWords.set(w, (topWords.get(w) || 0) + 1)
    const keywords = [...topWords.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([w]) => w)
    const lines = []
    if (dists.length) lines.push(`${lang === 'te' ? 'జిల్లాలు' : lang === 'hi' ? 'ज़िले' : 'Districts mentioned'}: ${dists.join(', ')}`)
    if (nums.length) lines.push(`${lang === 'te' ? 'సంఖ్యలు / గణాంకాలు' : lang === 'hi' ? 'संख्याएँ / आँकड़े' : 'Numbers & stats'}: ${nums.join(', ')}`)
    if (keywords.length) lines.push(`${lang === 'te' ? 'ముఖ్య పదాలు' : lang === 'hi' ? 'मुख्य शब्द' : 'Key topics'}: ${keywords.join(', ')}`)
    return lines.join('\n') || (sents.slice(0, 3).join(' '))
  }

  if (mode === 'related') {
    if (!related.length) {
      return lang === 'te'
        ? 'సంబంధిత వార్తలు ప్రస్తుతం కనుగొనబడలేదు.'
        : lang === 'hi'
          ? 'अभी कोई संबंधित समाचार नहीं मिला।'
          : 'No closely matching related stories found yet.'
    }
    const lead = lang === 'te' ? 'సంబంధిత వార్తలు:' : lang === 'hi' ? 'संबंधित समाचार:' : 'Related stories on Telangana Echo:'
    return `${lead}\n` + related.map(r => `• ${lang === 'te' && r.teTitle ? r.teTitle : lang === 'hi' && r.hiTitle ? r.hiTitle : r.title} (${r.district})`).join('\n')
  }

  if (mode === 'ask' && question) {
    const qToks = nlpTokens(question)
    const ranked = scoreSentences(sents, qToks).sort((a, b) => b.score - a.score).slice(0, 3).sort((a, b) => a.idx - b.idx)
    if (ranked.length) return ranked.map(x => x.s).join(' ')
  }

  if (mode === 'explain') {
    const lead = scoreSentences(sents).sort((a, b) => b.score - a.score).slice(0, 3).sort((a, b) => a.idx - b.idx)
    const prefix = lang === 'te' ? 'సులభమైన వివరణ:\n' : lang === 'hi' ? 'सरल व्याख्या:\n' : 'In simple terms:\n'
    return prefix + lead.map((x, i) => `${i + 1}. ${x.s}`).join('\n')
  }

  // Default: extractive summary
  const top = scoreSentences(sents).sort((a, b) => b.score - a.score).slice(0, mode === 'digest' ? 6 : 4).sort((a, b) => a.idx - b.idx)
  if (!top.length) return sourceText.slice(0, 420)
  return `${heading}:\n` + top.map(x => `• ${x.s}`).join('\n')
}

export function matchesScript(text, lang) {
  const s = String(text || '').trim()
  if (!s) return false
  if (lang === 'te') return /[\u0C00-\u0C7F]/.test(s)
  if (lang === 'hi') return /[\u0900-\u097F]/.test(s)
  return /[A-Za-z]/.test(s)
}

let lastMistralError = ''

async function mistralChatWithRetry(messages, temperature = 0.25, maxTokens = 700) {
  const key = process.env.MISTRAL_API_KEY
  if (!key) { lastMistralError = 'MISTRAL_API_KEY not set'; return null }
  const model = process.env.MISTRAL_MODEL || 'mistral-small-latest'
  const url = 'https://api.mistral.ai/v1/chat/completions'
  const payload = JSON.stringify({ model, messages, temperature, max_tokens: maxTokens })
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${key}` },
        body: payload,
        signal: AbortSignal.timeout(22_000)
      })
      if (r.ok) {
        const j = await r.json()
        const out = (j.choices?.[0]?.message?.content || '').trim()
        if (out) { lastMistralError = ''; return { out, model } }
        lastMistralError = 'Mistral returned empty response'
        return null
      }
      lastMistralError = r.status === 401
        ? 'Mistral API returned 401 (check MISTRAL_API_KEY in .env)'
        : r.status === 404
          ? `Mistral model "${model}" not found (HTTP 404)`
          : `Mistral API HTTP ${r.status}`
      if ((r.status === 429 || r.status >= 500) && attempt === 0) {
        await new Promise(res => setTimeout(res, 700))
        continue
      }
      return null
    } catch (err) {
      lastMistralError = err?.message || 'Mistral unreachable'
      if (attempt === 0) {
        await new Promise(res => setTimeout(res, 500))
        continue
      }
      return null
    }
  }
  return null
}

async function translateViaCloud(title, body, targetLang) {
  const langName = targetLang === 'te' ? 'Telugu' : targetLang === 'hi' ? 'Hindi' : 'English'
  const sep = '\n<<<TE_SPLIT>>>\n'
  const joined = `${title || ''}${sep}${body || ''}`.slice(0, 5000)

  // 1. Mistral AI (with retry-once on transient 429/5xx)
  if (process.env.MISTRAL_API_KEY) {
    const mRes = await mistralChatWithRetry([
      { role: 'system', content: `You are a professional newsroom translator for Telangana Echo Media. Translate faithfully into natural, clear journalistic ${langName}. Preserve the exact delimiter "<<<TE_SPLIT>>>" between title and body. Output ONLY the translated text.` },
      { role: 'user', content: joined }
    ], 0.2, 1400)
    if (mRes?.out) {
      const [t, ...b] = mRes.out.split('<<<TE_SPLIT>>>')
      return { title: (t || '').trim(), body: b.join('\n').trim() || (t || '').trim(), provider: `mistral:${mRes.model}` }
    }
  }

  // 2. Gemini AI
  if (process.env.GEMINI_API_KEY) {
    const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash'
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Translate this news headline and body faithfully into natural ${langName}, keeping the exact delimiter <<<TE_SPLIT>>> between them. Output ONLY the translation:\n\n${joined}` }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 1400 }
        }),
        signal: AbortSignal.timeout(22_000)
      })
      if (r.ok) {
        const j = await r.json()
        const out = (j.candidates?.[0]?.content?.parts?.[0]?.text || '').trim()
        if (out) {
          const [t, ...b] = out.split('<<<TE_SPLIT>>>')
          return { title: (t || '').trim(), body: b.join('\n').trim() || (t || '').trim(), provider: `gemini:${model}` }
        }
      }
    } catch {}
  }

  // 3. Google Cloud Translation API
  if (process.env.TRANSLATE_KEY) {
    try {
      const r = await fetch('https://translation.googleapis.com/language/translate/v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': process.env.TRANSLATE_KEY },
        body: JSON.stringify({ q: [title || '', (body || '').slice(0, 4000)], target: targetLang, format: 'text' }),
        signal: AbortSignal.timeout(15_000)
      })
      if (r.ok) {
        const j = await r.json()
        const arr = j.data?.translations || []
        if (arr.length) {
          return { title: arr[0]?.translatedText || title, body: arr[1]?.translatedText || body, provider: 'google-translate' }
        }
      }
    } catch {}
  }

  // 4. Zero-key MyMemory public REST fallback (clearly flagged machineTranslated=true)
  try {
    const srcLang = matchesScript(title + ' ' + body, 'te') ? 'te' : matchesScript(title + ' ' + body, 'hi') ? 'hi' : 'en'
    if (srcLang !== targetLang) {
      const trPart = async txt => {
        const q = String(txt || '').trim().slice(0, 480)
        if (!q) return ''
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${srcLang}|${targetLang}`
        const r = await fetch(url, { signal: AbortSignal.timeout(7000) })
        if (!r.ok) return ''
        const j = await r.json()
        const out = j.responseData?.translatedText || ''
        if (!out || /MYMEMORY WARNING/i.test(out)) return ''
        return out
      }
      const [tOut, bOut] = await Promise.all([trPart(title), trPart(body)])
      if (tOut || bOut) {
        return { title: tOut || title, body: bOut || body, provider: 'mymemory-mt' }
      }
    }
  } catch {}

  return null
}

export async function handleV3Post(ctx) {
  const { req, res, pathname, body, db, ip, sendJson, checkRate, getAuthUser, hasPerm } = ctx
  const now = Date.now()

  // Public Cached Multilingual Translation API (EN | తెలుగు | हिन्दी)
  if (pathname === '/api/public/translate' || pathname === '/api/v1/translate') {
    if (checkRate && !checkRate(`pub-tr:${ip}`, 30, 60_000)) {
      sendJson(res, { error: 'Too many translation requests. Please wait a minute.' }, 429)
      return true
    }
    const targetLang = ['te', 'hi', 'en'].includes(body.targetLang) ? body.targetLang : 'en'
    const articleId = String(body.articleId || '').trim().slice(0, 120)
    const rawTitle = String(body.title || '').trim().slice(0, 400)
    const rawBody = String(body.text || '').trim().slice(0, 5000)

    let art = null
    if (articleId) {
      art = db.prepare("SELECT * FROM articles WHERE (id=? OR slug=?) AND status='published'").get(articleId, articleId)
      if (art) {
        const storedT = targetLang === 'te' ? art.te_title : targetLang === 'hi' ? art.hi_title : art.en_title
        const storedB = targetLang === 'te' ? art.te_body : targetLang === 'hi' ? art.hi_body : art.en_body
        if (matchesScript(storedT || storedB, targetLang)) {
          sendJson(res, { ok: true, title: storedT || '', body: storedB || '', lang: targetLang, provider: 'editorial-db', machineTranslated: false })
          return true
        }
      }
    }

    const srcTitle = rawTitle || (art ? (art.en_title || art.te_title || art.hi_title) : '')
    const srcBody = rawBody || (art ? (art.en_body || art.te_body || art.hi_body) : '')
    if (!srcTitle && !srcBody) {
      sendJson(res, { error: 'No text provided to translate.' }, 400)
      return true
    }
    if (matchesScript(srcBody || srcTitle, targetLang) && !rawBody) {
      sendJson(res, { ok: true, title: srcTitle, body: srcBody, lang: targetLang, provider: 'original', machineTranslated: false })
      return true
    }

    // Check SQLite cache
    const cacheKey = `${articleId || 'txt'}:${targetLang}:${(srcTitle + srcBody).length}:${(srcTitle + srcBody).slice(0, 40)}`
    const cached = db.prepare('SELECT title, body, provider FROM translations_cache WHERE cache_key=?').get(cacheKey)
    if (cached && matchesScript(cached.title || cached.body, targetLang)) {
      sendJson(res, { ok: true, title: cached.title, body: cached.body, lang: targetLang, provider: cached.provider, cached: true, machineTranslated: true })
      return true
    }

    // Try real cloud translation (Mistral -> Gemini -> Google Translate)
    const cloud = await translateViaCloud(srcTitle, srcBody, targetLang)
    if (cloud && (cloud.title || cloud.body)) {
      try {
        db.prepare('INSERT OR REPLACE INTO translations_cache (cache_key, article_id, target_lang, title, body, provider, created_at) VALUES (?,?,?,?,?,?,?)')
          .run(cacheKey, articleId, targetLang, cloud.title, cloud.body, cloud.provider, now)
        db.prepare('INSERT INTO ai_usage (id, user_id, user_name, task, provider, model, chars_in, chars_out, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
          .run(randomUUID(), 'public', 'Reader', `translate:${targetLang}`, cloud.provider.split(':')[0], cloud.provider, srcTitle.length + srcBody.length, cloud.title.length + cloud.body.length, now)
      } catch {}
      sendJson(res, { ok: true, title: cloud.title, body: cloud.body, lang: targetLang, provider: cloud.provider, machineTranslated: true })
      return true
    }

    // Honest fallback when no cloud key is configured
    sendJson(res, {
      ok: false,
      needsKey: true,
      lang: targetLang,
      title: srcTitle,
      body: srcBody,
      error: `Automatic ${targetLang === 'te' ? 'Telugu' : targetLang === 'hi' ? 'Hindi' : 'English'} translation requires MISTRAL_API_KEY, GEMINI_API_KEY, or TRANSLATE_KEY in .env.`
    })
    return true
  }

  // Public Echo AI Assistant (Mistral primary -> Gemini fallback -> Multilingual Local NLP)
  if (pathname === '/api/public/ai-assist' || pathname === '/api/v1/ai/assist') {
    if (checkRate && !checkRate(`pub-ai:${ip}`, 25, 60_000)) {
      sendJson(res, { error: 'Too many AI requests. Please wait a minute.' }, 429)
      return true
    }
    const mode = String(body.mode || 'summarize').slice(0, 24)
    const lang = ['te', 'hi'].includes(body.lang) ? body.lang : 'en'
    const langName = lang === 'te' ? 'Telugu' : lang === 'hi' ? 'Hindi' : 'English'
    const question = String(body.question || '').trim().slice(0, 800)
    const customText = String(body.customText || '').trim().slice(0, 6000)
    const articleId = String(body.articleId || '').trim().slice(0, 120)

    let articleRow = null
    let sourceText = ''
    let sourceTitle = 'Selected Text'

    if (articleId === 'digest') {
      const topRows = db.prepare("SELECT en_title, te_title, hi_title, district, cat_slug FROM articles WHERE status='published' ORDER BY created_at DESC LIMIT 8").all()
      sourceTitle = lang === 'te' ? 'నేటి ముఖ్య వార్తలు' : lang === 'hi' ? 'आज की प्रमुख ख़बरें' : "Today's Top News"
      sourceText = topRows.map(r => {
        const t = (lang === 'te' ? r.te_title : lang === 'hi' ? r.hi_title : r.en_title) || r.en_title || r.te_title
        return `${t} (${r.district}, ${r.cat_slug}).`
      }).join('\n')
    } else if (customText) {
      sourceText = customText
      sourceTitle = customText.slice(0, 60)
    } else if (articleId) {
      articleRow = db.prepare("SELECT * FROM articles WHERE (id=? OR slug=?) AND status='published'").get(articleId, articleId)
      if (articleRow) {
        const prefTitle = (lang === 'te' ? articleRow.te_title : lang === 'hi' ? articleRow.hi_title : articleRow.en_title) || articleRow.en_title || articleRow.te_title || articleRow.hi_title
        const prefBody = (lang === 'te' ? articleRow.te_body : lang === 'hi' ? articleRow.hi_body : articleRow.en_body) || articleRow.en_body || articleRow.te_body || articleRow.hi_body
        sourceTitle = prefTitle
        sourceText = `${prefTitle}\n${articleRow.district ? 'District: ' + articleRow.district + '. ' : ''}${prefBody}`
      }
    }

    if (!sourceText && !question) {
      sendJson(res, { error: 'Select a news article, highlight text, or type a question.' }, 400)
      return true
    }

    const related = findRelatedArticles(db, `${sourceTitle} ${question} ${sourceText.slice(0, 400)}`, articleRow?.id || '')

    const modePrompts = {
      summarize: `Summarize this news clearly in ${langName} with a short 2-line overview followed by 3 concise bullet points. Keep it natural and ready to be read aloud.`,
      explain: `Explain this news simply in ${langName} so any everyday reader understands why it matters. Use short clear sentences.`,
      facts: `Extract the key factual items strictly from this text in ${langName}: places/districts, people/departments, dates, and numbers/amounts.`,
      translate: `Translate the selected news accurately into natural, clear journalistic ${langName}. Preserve names, numbers, and dates.`,
      related: `List the key topic themes from this news in ${langName} in 2 concise sentences so the reader understands related coverage.`,
      digest: `Create a neat, crisp spoken-ready news digest in ${langName} covering these Telangana Echo headlines.`,
      ask: `Answer the reader's question accurately in ${langName}: "${question}"`
    }
    const sysPrompt = `You are Echo AI, the multilingual news assistant for Telangana Echo Media (Telugu, English, Hindi). Respond strictly in ${langName} with clean plain text (avoid excessive markdown symbols so text-to-speech reads it neatly). Ground answers strictly in the provided news text — never invent facts, quotes, or statistics. If the text does not contain the answer, say so honestly.`
    const userPrompt = `${modePrompts[mode] || modePrompts.ask}\n\nNEWS CONTENT:\n${sourceText.slice(0, 5500)}`

    // 1. Primary: Mistral AI (with automatic retry on transient 429/5xx)
    if (process.env.MISTRAL_API_KEY) {
      const mRes = await mistralChatWithRetry([
        { role: 'system', content: sysPrompt },
        { role: 'user', content: userPrompt }
      ], 0.25, 700)
      if (mRes?.out) {
        try {
          db.prepare('INSERT INTO ai_usage (id, user_id, user_name, task, provider, model, chars_in, chars_out, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
            .run(randomUUID(), 'public', 'Reader', `public:${mode}`, 'mistral', mRes.model, userPrompt.length, mRes.out.length, Date.now())
        } catch {}
        sendJson(res, { ok: true, provider: 'mistral', model: mRes.model, label: 'Mistral AI', answer: mRes.out, sourceTitle, related, lang })
        return true
      }
    }

    // 2. Fallback: Gemini AI
    if (process.env.GEMINI_API_KEY) {
      const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash'
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.GEMINI_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sysPrompt }] },
            contents: [{ parts: [{ text: userPrompt }] }],
            generationConfig: { temperature: 0.25, maxOutputTokens: 700 }
          }),
          signal: AbortSignal.timeout(22_000)
        })
        if (r.ok) {
          const j = await r.json()
          const answer = (j.candidates?.[0]?.content?.parts?.[0]?.text || '').trim()
          if (answer) {
            try {
              db.prepare('INSERT INTO ai_usage (id, user_id, user_name, task, provider, model, chars_in, chars_out, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
                .run(randomUUID(), 'public', 'Reader', `public:${mode}`, 'gemini', model, userPrompt.length, answer.length, Date.now())
            } catch {}
            sendJson(res, { ok: true, provider: 'gemini', model, label: 'Gemini AI', answer, sourceTitle, related, lang })
            return true
          }
        }
      } catch {}
    }

    // 3. Honest Zero-Key Offline Multilingual NLP Fallback
    const answer = echoNlpAssist({ mode, question, lang, articleRow, sourceText: sourceText || question, related, db })
    sendJson(res, {
      ok: true,
      provider: 'local-nlp',
      model: 'extractive-tfidf-v1',
      label: 'Echo NLP (Local)',
      providerNote: process.env.MISTRAL_API_KEY ? lastMistralError : '',
      needsMistralKey: !process.env.MISTRAL_API_KEY && !process.env.GEMINI_API_KEY,
      answer,
      sourceTitle,
      related,
      lang
    })
    return true
  }

  // Public: Record audio play event
  if (pathname === '/api/audio/play' || pathname === '/api/v1/audio/play') {
    db.prepare('INSERT INTO audio_plays (id, article_id, lang, mode, created_at) VALUES (?,?,?,?,?)')
      .run(randomUUID(), String(body.articleId || ''), String(body.lang || 'en').slice(0, 8), String(body.mode || 'article').slice(0, 20), now)
    return sendJson(res, { ok: true })
  }

  // Protected ID Card Studio CRUD
  if (pathname === '/api/admin/id-cards/save') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    if (!hasPerm(user, 'poster') && !hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
    const id = body.id || randomUUID()
    const fullName = String(body.full_name || '').trim()
    const empId = String(body.employee_id || '').trim().toUpperCase()
    if (!fullName || !empId) return sendJson(res, { error: 'Full name and Employee ID are required.' }, 400)
    const status = ID_CARD_STATUSES.includes(body.status) ? body.status : 'active'
    const existing = db.prepare('SELECT * FROM id_cards WHERE id=? OR employee_id=?').get(id, empId)
    if (existing) {
      db.prepare(`UPDATE id_cards SET full_name=?, designation=?, department=?, district=?, photo_url=?, blood_group=?, issue_date=?, expiry_date=?, card_layout=?, status=?, notes=?, updated_at=? WHERE id=?`)
        .run(fullName, String(body.designation || 'Reporter'), String(body.department || 'Editorial'), String(body.district || 'Hyderabad'), String(body.photo_url || ''), String(body.blood_group || ''), String(body.issue_date || new Date().toISOString().slice(0, 10)), String(body.expiry_date || '2028-12-31'), String(body.card_layout || 'vertical'), status, String(body.notes || ''), now, existing.id)
      logAudit(user, 'idcard_update', `${empId} (${status})`, ip)
      return sendJson(res, db.prepare('SELECT * FROM id_cards WHERE id=?').get(existing.id))
    }
    const token = 'TEV-' + randomBytes(9).toString('base64url')
    db.prepare(`INSERT INTO id_cards (id, verify_token, employee_id, user_id, full_name, designation, department, district, photo_url, blood_group, issue_date, expiry_date, card_layout, status, notes, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(id, token, empId, String(body.user_id || ''), fullName, String(body.designation || 'Reporter'), String(body.department || 'Editorial'), String(body.district || 'Hyderabad'), String(body.photo_url || ''), String(body.blood_group || ''), String(body.issue_date || new Date().toISOString().slice(0, 10)), String(body.expiry_date || '2028-12-31'), String(body.card_layout || 'vertical'), status, String(body.notes || ''), now, now)
    logAudit(user, 'idcard_create', `${empId} — ${fullName}`, ip)
    return sendJson(res, db.prepare('SELECT * FROM id_cards WHERE id=?').get(id))
  }

  if (pathname === '/api/admin/id-cards/status') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    if (!hasPerm(user, '*')) return sendJson(res, { error: 'Only Super Admin can change card lifecycle status.' }, 403)
    const status = ID_CARD_STATUSES.includes(body.status) ? body.status : ''
    if (!status) return sendJson(res, { error: 'Invalid status.' }, 400)
    db.prepare('UPDATE id_cards SET status=?, updated_at=? WHERE id=?').run(status, now, String(body.id || ''))
    logAudit(user, 'idcard_status', `${body.id} -> ${status}`, ip)
    return sendJson(res, { ok: true, status })
  }

  if (pathname === '/api/admin/id-cards/delete') {
    const user = getAuthUser(req)
    if (!user) return sendJson(res, { error: 'Unauthorized' }, 401)
    if (!hasPerm(user, '*')) return sendJson(res, { error: 'Forbidden' }, 403)
    db.prepare('DELETE FROM id_cards WHERE id=?').run(String(body.id || ''))
    return sendJson(res, { ok: true })
  }

  return false
}
