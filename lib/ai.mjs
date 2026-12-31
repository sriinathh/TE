// =====================================================================
// Telangana Echo 6.0 — Central Multi-Provider Echo AI Engine
// Providers: Groq · Mistral AI · OpenRouter (+ optional Gemini legacy)
// Features:
//  - Reads credentials strictly from server-side env vars
//    Supports legacy aliases: groq_api -> GROQ_API_KEY, open_router -> OPENROUTER_API_KEY
//  - Task-based intelligent provider routing + manual override
//  - Automatic fallback with limited retries & exponential backoff
//  - In-flight request deduplication + short LRU response cache
//  - Daily request limit & usage/latency tracking in SQLite
//  - Optional SSE streaming via OpenAI-compatible delta chunks
//  - Never invents facts; never returns fake AI results
// =====================================================================
import { createHash, randomUUID } from 'node:crypto'

export const AI_PROVIDER_IDS = ['groq', 'mistral', 'openrouter', 'gemini']

const DEFAULT_MODELS = {
  groq: 'llama-3.3-70b-versatile',
  mistral: 'mistral-small-latest',
  openrouter: 'meta-llama/llama-3.3-70b-instruct:free',
  gemini: 'gemini-2.0-flash'
}

const PROVIDER_LABELS = {
  groq: 'Groq AI',
  mistral: 'Mistral AI',
  openrouter: 'OpenRouter',
  gemini: 'Gemini AI'
}

// Fast tasks default to Groq; long-form & multilingual default to Mistral; OpenRouter fallback
const FAST_TASKS = new Set([
  'headline', 'headlines5', 'breaking', 'improve_headline', 'subheadline',
  'short_article', 'summary', 'bullets', 'grammar', 'spelling',
  'categories', 'category', 'subcategory', 'tags', 'seo', 'meta_desc',
  'img_caption', 'img_alt', 'push', 'hashtags', 'whatsapp', 'newspaper_headline'
])

const LONG_OR_MULTILINGUAL_TASKS = new Set([
  'writer', 'notes_to_news', 'full_article', 'expand', 'rewrite',
  'readability', 'simplify', 'dedupe', 'translate', 'script', 'podcast',
  'interview', 'social', 'youtube', 'digest', 'factcheck', 'layout'
])

const SYSTEM_PROMPT = [
  'You are Echo AI, the editorial assistant for Telangana Echo Media (Telugu, English, Hindi).',
  'Strict rules:',
  '1. Never invent news events, sources, quotes, statistics, dates, survey numbers, or identities.',
  '2. Use ONLY facts provided in the prompt.',
  '3. Preserve personal names, locations, survey numbers, dates, amounts, measurements, and government department names accurately.',
  '4. Produce clean, neutral, publication-ready journalism requiring human editorial approval.'
].join('\n')

// Short-lived response cache & duplicate in-flight guard
const responseCache = new Map() // key -> { value, expiresAt }
const inFlight = new Map()      // key -> Promise
const CACHE_MAX = 200
const CACHE_TTL_MS = 10 * 60_000

// In-memory runtime health snapshot (backed by ai_provider_stats in DB)
const runtimeStats = {
  groq: { lastOkAt: 0, lastErrAt: 0, lastLatencyMs: 0, lastError: '', status: 'unknown' },
  mistral: { lastOkAt: 0, lastErrAt: 0, lastLatencyMs: 0, lastError: '', status: 'unknown' },
  openrouter: { lastOkAt: 0, lastErrAt: 0, lastLatencyMs: 0, lastError: '', status: 'unknown' },
  gemini: { lastOkAt: 0, lastErrAt: 0, lastLatencyMs: 0, lastError: '', status: 'unknown' }
}

function getApiKey(provider, env = process.env) {
  if (provider === 'groq') return (env.GROQ_API_KEY || env.groq_api || '').trim()
  if (provider === 'mistral') return (env.MISTRAL_API_KEY || '').trim()
  if (provider === 'openrouter') return (env.OPENROUTER_API_KEY || env.open_router || '').trim()
  if (provider === 'gemini') return (env.GEMINI_API_KEY || '').trim()
  return ''
}

export function getProviderModel(provider, env = process.env) {
  if (provider === 'groq') return (env.GROQ_MODEL || '').trim() || DEFAULT_MODELS.groq
  if (provider === 'mistral') return (env.MISTRAL_MODEL || '').trim() || DEFAULT_MODELS.mistral
  if (provider === 'openrouter') return (env.OPENROUTER_MODEL || '').trim() || DEFAULT_MODELS.openrouter
  if (provider === 'gemini') return (env.GEMINI_MODEL || '').trim() || DEFAULT_MODELS.gemini
  return ''
}

export function isProviderConfigured(provider, env = process.env) {
  return Boolean(getApiKey(provider, env))
}

function getProviderOrder(task, manualProvider = '', env = process.env) {
  if (manualProvider && AI_PROVIDER_IDS.includes(manualProvider)) {
    const auto = String(env.AI_AUTO_FALLBACK ?? 'true').toLowerCase() !== 'false'
    if (!auto) return [manualProvider]
    const rest = [
      (env.AI_PRIMARY_PROVIDER || 'groq').toLowerCase(),
      (env.AI_SECONDARY_PROVIDER || 'mistral').toLowerCase(),
      (env.AI_FALLBACK_PROVIDER || 'openrouter').toLowerCase(),
      'gemini'
    ].filter((p, i, arr) => AI_PROVIDER_IDS.includes(p) && p !== manualProvider && arr.indexOf(p) === i)
    return [manualProvider, ...rest]
  }

  const primary = (env.AI_PRIMARY_PROVIDER || 'groq').toLowerCase()
  const secondary = (env.AI_SECONDARY_PROVIDER || 'mistral').toLowerCase()
  const fallback = (env.AI_FALLBACK_PROVIDER || 'openrouter').toLowerCase()

  let preferred
  if (FAST_TASKS.has(task)) {
    preferred = ['groq', primary, secondary, fallback, 'gemini']
  } else if (LONG_OR_MULTILINGUAL_TASKS.has(task)) {
    preferred = ['mistral', secondary, primary, fallback, 'gemini']
  } else {
    preferred = [primary, secondary, fallback, 'gemini']
  }

  const auto = String(env.AI_AUTO_FALLBACK ?? 'true').toLowerCase() !== 'false'
  const unique = preferred.filter((p, i, arr) => AI_PROVIDER_IDS.includes(p) && arr.indexOf(p) === i)
  return auto ? unique : unique.slice(0, 1)
}

export function buildTaskPrompt(task, text, { lang = 'en', target = 'te', style = '' } = {}) {
  const langName = lang === 'te' ? 'Telugu' : lang === 'hi' ? 'Hindi' : 'English'
  const targetName = target === 'te' ? 'Telugu' : target === 'hi' ? 'Hindi' : 'English'
  const clean = String(text || '').trim().slice(0, 12000)

  const map = {
    writer: `Convert these reporter field notes into a clean, structured, neutral ${langName} news article (headline + subheadline + lead + body paragraphs). Use ONLY facts given:\n\n${clean}`,
    notes_to_news: `Convert these reporter field notes into a clean, structured, neutral ${langName} news article (headline + lead + body paragraphs). Use ONLY facts given:\n\n${clean}`,
    full_article: `Write a complete, detailed, neutral ${langName} news article (headline, subheadline, summary, structured body paragraphs) based strictly on these facts:\n\n${clean}`,
    short_article: `Write a concise 120-word ${langName} news brief (headline + 2 short paragraphs) based strictly on:\n\n${clean}`,
    headline: `Suggest 5 crisp, factual, journalistic ${langName} headlines (no clickbait, numbered 1-5) for:\n\n${clean}`,
    headlines5: `Suggest 5 crisp, factual, journalistic ${langName} headlines (no clickbait, numbered 1-5) for:\n\n${clean}`,
    improve_headline: `Improve this ${langName} headline for clarity, accuracy, and journalistic punch. Provide 3 improved options:\n\n${clean}`,
    breaking: `Write 1 urgent breaking news flash (max 140 chars) and 1 short ticker line in ${langName} for:\n\n${clean}`,
    subheadline: `Write 3 informative 1-line subheadlines in ${langName} for:\n\n${clean}`,
    expand: `Expand the following paragraph in ${langName} with clearer structure and journalistic flow WITHOUT inventing any new facts, quotes, or numbers:\n\n${clean}`,
    rewrite: `Rewrite the following text in crisp, professional ${langName} journalism${style ? ` (${style} tone)` : ''}, preserving all facts exactly:\n\n${clean}`,
    grammar: `Correct grammar, punctuation, and sentence clarity in ${langName} while keeping all facts and meaning unchanged:\n\n${clean}`,
    spelling: `Fix only spelling mistakes and typos in ${langName}, keeping wording and facts unchanged:\n\n${clean}`,
    readability: `Improve readability of this ${langName} news text using shorter sentences and clearer paragraphs without changing facts:\n\n${clean}`,
    simplify: `Rewrite this ${langName} news text in simple, easy-to-understand language for a broad regional audience while keeping all facts accurate:\n\n${clean}`,
    dedupe: `Remove repeated sentences and redundant phrasing from this ${langName} news draft while preserving every unique fact:\n\n${clean}`,
    summary: `Summarize this article neutrally in 2-3 sentences in ${langName}, using ONLY facts present in the text:\n\n${clean}`,
    bullets: `Summarize the key verified points from this text as 4-6 concise bullet points in ${langName}:\n\n${clean}`,
    seo: `Provide an SEO Title (max 60 chars), Meta Description (max 155 chars), and 6 focus keywords in ${langName} for:\n\n${clean}`,
    meta_desc: `Write 2 compelling factual SEO meta descriptions (max 155 chars each) in ${langName} for:\n\n${clean}`,
    category: `Suggest the single best primary category, 2 subcategories, and 6 newsroom tags in ${langName} for:\n\n${clean}`,
    categories: `Suggest the single best primary category, 2 subcategories, and 6 newsroom tags in ${langName} for:\n\n${clean}`,
    subcategory: `Suggest 3 relevant subcategories in ${langName} for this news article:\n\n${clean}`,
    tags: `Suggest 8 concise, relevant newsroom tags (comma-separated) in ${langName} for:\n\n${clean}`,
    img_caption: `Write 2 concise, factual news photograph captions in ${langName} suitable for:\n\n${clean}`,
    img_alt: `Write 1 accessible image alt-text sentence (max 125 chars) in ${langName} describing a news photo for:\n\n${clean}`,
    social: `Create tailored social captions (Instagram, Facebook, WhatsApp forward, X/Twitter) with 5 relevant hashtags in ${langName} for:\n\n${clean}`,
    hashtags: `Generate 8 relevant regional news hashtags in ${langName} (no spam) for:\n\n${clean}`,
    whatsapp: `Write a clean, shareable WhatsApp news channel message (short headline + 2-line summary + hashtag) in ${langName} for:\n\n${clean}`,
    youtube: `Write a YouTube news video description (hook + bullet highlights + neutral disclaimer + 5 hashtags) in ${langName} for:\n\n${clean}`,
    script: `Draft a 45-second TV news anchor broadcast script (TE LIVE format, neutral tone, with [PAUSE] cues) in ${langName} based ONLY on:\n\n${clean}`,
    podcast: `Draft a 90-second news audio/podcast briefing script in ${langName} with crisp spoken phrasing based ONLY on:\n\n${clean}`,
    interview: `Suggest 7 sharp, fair, journalistic interview questions in ${langName} related to:\n\n${clean}`,
    push: `Write 2 concise mobile push alert notifications (Title max 45 chars, Body max 90 chars) in ${langName} for:\n\n${clean}`,
    newspaper_headline: `Write 3 traditional broadsheet newspaper print headlines (short, authoritative) in ${langName} for:\n\n${clean}`,
    layout: `Suggest an optimal newspaper broadsheet front-page layout (lead placement, column count, sidebar box, photo caption idea) for:\n\n${clean}`,
    digest: `Create a clean morning/evening Daily News Digest briefing in ${langName} from these headlines/notes:\n\n${clean}`,
    proofread: `Proofread this ${langName} newspaper draft for spelling, grammar, Telugu/English/Hindi punctuation, clarity, and consistency. List corrections cleanly:\n\n${clean}`,
    go_explain: `Explain this official Government Order / notification clearly in simple ${langName} for citizens: Who is affected, key dates, benefits/rules, and required actions. Do not invent clauses:\n\n${clean}`,
    classify_breaking: `Classify whether this item is BREAKING NEWS, URGENT UPDATE, REGULAR REPORT, or FEATURE, and justify in 2 lines in ${langName}:\n\n${clean}`,
    subtitles: `Convert this news script into clean time-coded short subtitle lines (max 42 chars per line) in ${langName}:\n\n${clean}`,
    headline_resize: `Provide 3 headline length variants in ${langName}: (1) Short Print (max 40 chars), (2) Standard Web (max 65 chars), (3) Social Card (max 55 chars):\n\n${clean}`,
    editorial_plan: `Create a practical daily editorial plan (morning, afternoon, evening slots, follow-up angles) in ${langName} based on these story leads:\n\n${clean}`,
    source_check: `Review all sources, attributions, and direct quotes in this text. Flag any unattributed claims or missing verification details:\n\n${clean}`,
    translation_compare: `Compare the accuracy, tone, and preserved names/numbers of this news translation against the original facts and list any discrepancies:\n\n${clean}`,
    translate: `Translate the following news text accurately from ${langName} into ${targetName}. Preserve all personal names, location names, survey numbers, dates, amounts, measurements, quotes, government department names, URLs, and paragraph formatting. Return ONLY the translated text without commentary:\n\n${clean}`,
    factcheck: `List specific factual claims (dates, statistics, quotes, official orders, amounts) in this text that a Telangana Echo editor should verify before publishing:\n\n${clean}`
  }

  return map[task] || map.headline
}

function getEndpointConfig(provider, model, apiKey) {
  if (provider === 'groq') {
    return {
      url: 'https://api.groq.com/openai/v1/chat/completions',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: {
        model,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }],
        temperature: 0.3
      }
    }
  }
  if (provider === 'mistral') {
    return {
      url: 'https://api.mistral.ai/v1/chat/completions',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: {
        model,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }],
        temperature: 0.3
      }
    }
  }
  if (provider === 'openrouter') {
    return {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.APP_URL || process.env.PUBLIC_BASE_URL || 'http://127.0.0.1:3000',
        'X-Title': process.env.APP_NAME || 'Telangana Echo'
      },
      body: {
        model,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }],
        temperature: 0.3
      }
    }
  }
  return null
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

async function callSingleProvider(provider, { prompt, maxTokens = 1400, timeoutMs = 20_000, maxRetries = 1, temperature = 0.3, signal = null } = {}) {
  const apiKey = getApiKey(provider)
  if (!apiKey) {
    throw Object.assign(new Error(`${PROVIDER_LABELS[provider]} is not configured`), { status: 503, nonRetryable: true })
  }
  const model = getProviderModel(provider)
  const startedAt = Date.now()

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const timeoutSig = AbortSignal.timeout(timeoutMs)
    const combinedSignal = signal ? AbortSignal.any([signal, timeoutSig]) : timeoutSig

    try {
      if (provider === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`
        const r = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature, maxOutputTokens: maxTokens }
          }),
          signal: combinedSignal
        })
        if (!r.ok) {
          const errBody = await r.json().catch(() => ({}))
          const msg = errBody?.error?.message || `HTTP ${r.status}`
          const nonRetryable = r.status === 400 || r.status === 401 || r.status === 403
          throw Object.assign(new Error(`${PROVIDER_LABELS[provider]} error (${r.status}): ${msg}`), { status: r.status, nonRetryable })
        }
        const j = await r.json()
        const text = j.candidates?.[0]?.content?.parts?.[0]?.text || ''
        if (!text.trim()) throw Object.assign(new Error(`${PROVIDER_LABELS[provider]} returned empty response`), { status: 502 })
        return {
          text: text.trim(),
          provider,
          providerLabel: PROVIDER_LABELS[provider],
          model,
          latencyMs: Date.now() - startedAt,
          tokensIn: Number(j.usageMetadata?.promptTokenCount || 0),
          tokensOut: Number(j.usageMetadata?.candidatesTokenCount || 0)
        }
      }

      const cfg = getEndpointConfig(provider, model, apiKey)
      cfg.body.messages.push({ role: 'user', content: prompt })
      cfg.body.temperature = temperature
      cfg.body.max_tokens = maxTokens

      const r = await fetch(cfg.url, {
        method: 'POST',
        headers: cfg.headers,
        body: JSON.stringify(cfg.body),
        signal: combinedSignal
      })
      if (!r.ok) {
        const errBody = await r.json().catch(() => ({}))
        const msg = errBody?.error?.message || errBody?.message || `HTTP ${r.status}`
        const nonRetryable = r.status === 400 || r.status === 401 || r.status === 403
        throw Object.assign(new Error(`${PROVIDER_LABELS[provider]} error (${r.status}): ${msg}`), { status: r.status, nonRetryable })
      }
      const j = await r.json()
      const text = j.choices?.[0]?.message?.content || ''
      if (!text.trim()) throw Object.assign(new Error(`${PROVIDER_LABELS[provider]} returned empty response`), { status: 502 })
      return {
        text: text.trim(),
        provider,
        providerLabel: PROVIDER_LABELS[provider],
        model: j.model || model,
        latencyMs: Date.now() - startedAt,
        tokensIn: Number(j.usage?.prompt_tokens || 0),
        tokensOut: Number(j.usage?.completion_tokens || 0)
      }
    } catch (err) {
      if (err.nonRetryable || attempt >= maxRetries || signal?.aborted) throw err
      await sleep(350 * (attempt + 1))
    }
  }
  throw new Error(`${PROVIDER_LABELS[provider]} failed`)
}

function recordProviderStat(db, provider, ok, latencyMs = 0, errorMsg = '') {
  const now = Date.now()
  const st = runtimeStats[provider]
  if (st) {
    if (ok) {
      st.lastOkAt = now
      st.lastLatencyMs = latencyMs
      st.lastError = ''
      st.status = 'connected'
    } else {
      st.lastErrAt = now
      st.lastError = String(errorMsg || '').slice(0, 220)
      st.status = 'error'
    }
  }
  if (!db) return
  try {
    db.prepare(`
      INSERT INTO ai_provider_stats (provider, model, last_ok_at, last_err_at, last_latency_ms, total_requests, total_errors, last_error, updated_at)
      VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?)
      ON CONFLICT(provider) DO UPDATE SET
        model=excluded.model,
        last_ok_at=CASE WHEN ? THEN excluded.last_ok_at ELSE last_ok_at END,
        last_err_at=CASE WHEN ? THEN excluded.last_err_at ELSE last_err_at END,
        last_latency_ms=CASE WHEN ? THEN excluded.last_latency_ms ELSE last_latency_ms END,
        total_requests=total_requests+1,
        total_errors=total_errors+(CASE WHEN ? THEN 1 ELSE 0 END),
        last_error=CASE WHEN ? THEN '' ELSE excluded.last_error END,
        updated_at=excluded.updated_at
    `).run(
      provider, getProviderModel(provider), ok ? now : 0, ok ? 0 : now, latencyMs, ok ? 0 : 1, ok ? '' : String(errorMsg || '').slice(0, 220), now,
      ok ? 1 : 0, ok ? 0 : 1, ok ? 1 : 0, ok ? 0 : 1, ok ? 1 : 0
    )
  } catch {}
}

function logAiUsage(db, { user, task, provider, model, charsIn, charsOut, latencyMs = 0, status = 'ok', error = '' }) {
  if (!db) return
  try {
    db.prepare(`
      INSERT INTO ai_usage (id, user_id, user_name, task, provider, model, chars_in, chars_out, created_at)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(randomUUID(), user?.id || '', user?.name || 'System', task, provider, model, charsIn, charsOut, Date.now())
  } catch {}
}

function checkDailyLimit(db) {
  const limit = Number(process.env.AI_DAILY_LIMIT || 0)
  if (!limit || !db) return { ok: true }
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)
  const count = db.prepare('SELECT COUNT(*) as c FROM ai_usage WHERE created_at >= ?').get(startOfDay.getTime()).c
  return { ok: count < limit, count, limit }
}

export async function runEchoAi({
  db = null,
  user = null,
  task = 'headline',
  text = '',
  customPrompt = '',
  lang = 'en',
  target = 'te',
  style = '',
  provider = '', // optional manual override
  maxTokens = 1400,
  skipCache = false,
  signal = null
} = {}) {
  const cleanText = String(text || '').trim()
  const prompt = customPrompt || buildTaskPrompt(task, cleanText, { lang, target, style })
  if (!prompt.trim()) throw Object.assign(new Error('Enter text or notes first.'), { status: 400 })

  const limitCheck = checkDailyLimit(db)
  if (!limitCheck.ok) {
    throw Object.assign(new Error(`Daily Echo AI limit reached (${limitCheck.count}/${limitCheck.limit}). Try again tomorrow or raise AI_DAILY_LIMIT.`), { status: 429 })
  }

  const cacheKey = createHash('sha1').update(`${provider}|${task}|${lang}|${target}|${style}|${prompt}`).digest('hex')
  if (!skipCache) {
    const cached = responseCache.get(cacheKey)
    if (cached && cached.expiresAt > Date.now()) {
      return { ...cached.value, cached: true }
    }
    if (inFlight.has(cacheKey)) {
      return inFlight.get(cacheKey)
    }
  }

  const timeoutMs = Math.min(60_000, Math.max(4000, Number(process.env.AI_TIMEOUT_MS || 20_000)))
  const maxRetries = Math.min(3, Math.max(0, Number(process.env.AI_MAX_RETRIES ?? 2)))
  const candidates = getProviderOrder(task, provider).filter(p => isProviderConfigured(p))

  if (!candidates.length) {
    throw Object.assign(new Error('No AI providers are configured. Add GROQ_API_KEY, MISTRAL_API_KEY, or OPENROUTER_API_KEY to .env and restart.'), { status: 503 })
  }

  const execPromise = (async () => {
    const attempts = []
    for (const p of candidates) {
      try {
        const res = await callSingleProvider(p, { prompt, maxTokens, timeoutMs, maxRetries, signal })
        recordProviderStat(db, p, true, res.latencyMs)
        logAiUsage(db, {
          user, task, provider: p, model: res.model,
          charsIn: prompt.length, charsOut: res.text.length, latencyMs: res.latencyMs, status: 'ok'
        })
        const payload = {
          result: res.text,
          provider: res.provider,
          providerLabel: `Echo AI — ${res.providerLabel} (${res.model})`,
          model: res.model,
          latencyMs: res.latencyMs,
          tokensIn: res.tokensIn,
          tokensOut: res.tokensOut,
          fallbackUsed: attempts.length > 0,
          attempts
        }
        if (responseCache.size >= CACHE_MAX) responseCache.delete(responseCache.keys().next().value)
        responseCache.set(cacheKey, { value: payload, expiresAt: Date.now() + CACHE_TTL_MS })
        return payload
      } catch (err) {
        recordProviderStat(db, p, false, 0, err.message)
        attempts.push({ provider: p, error: err.message })
        if (signal?.aborted) throw err
      }
    }
    const summary = attempts.map(a => `${PROVIDER_LABELS[a.provider]}: ${a.error}`).join(' | ')
    throw Object.assign(new Error(`All configured AI providers failed. ${summary}`), { status: 502, attempts })
  })()

  if (!skipCache) {
    inFlight.set(cacheKey, execPromise)
    execPromise.finally(() => inFlight.delete(cacheKey))
  }
  return execPromise
}

// Stream SSE text chunks directly to an HTTP response (Groq / Mistral / OpenRouter)
export async function streamEchoAi(res, {
  db = null,
  user = null,
  task = 'headline',
  text = '',
  lang = 'en',
  target = 'te',
  style = '',
  provider = ''
} = {}) {
  const prompt = buildTaskPrompt(task, text, { lang, target, style })
  const candidates = getProviderOrder(task, provider).filter(p => p !== 'gemini' && isProviderConfigured(p))
  if (!candidates.length) {
    res.writeHead(503, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'No streaming-compatible AI provider configured.' }))
    return
  }

  const p = candidates[0]
  const model = getProviderModel(p)
  const cfg = getEndpointConfig(p, model, getApiKey(p))
  cfg.body.messages.push({ role: 'user', content: prompt })
  cfg.body.stream = true

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  })

  const startedAt = Date.now()
  let fullText = ''
  try {
    const r = await fetch(cfg.url, {
      method: 'POST',
      headers: cfg.headers,
      body: JSON.stringify(cfg.body),
      signal: AbortSignal.timeout(Math.min(60_000, Number(process.env.AI_TIMEOUT_MS || 25_000)))
    })
    if (!r.ok || !r.body) {
      throw new Error(`${PROVIDER_LABELS[p]} stream error (${r.status})`)
    }
    const reader = r.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop() || ''
      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed.startsWith('data:')) continue
        const data = trimmed.slice(5).trim()
        if (data === '[DONE]') continue
        try {
          const parsed = JSON.parse(data)
          const delta = parsed.choices?.[0]?.delta?.content || ''
          if (delta) {
            fullText += delta
            res.write(`data: ${JSON.stringify({ delta, provider: p, model })}\n\n`)
          }
        } catch {}
      }
    }
    const latencyMs = Date.now() - startedAt
    recordProviderStat(db, p, true, latencyMs)
    logAiUsage(db, { user, task, provider: p, model, charsIn: prompt.length, charsOut: fullText.length, latencyMs })
    res.write(`event: done\ndata: ${JSON.stringify({ provider: p, model, latencyMs, length: fullText.length })}\n\n`)
    res.end()
  } catch (err) {
    recordProviderStat(db, p, false, 0, err.message)
    res.write(`event: error\ndata: ${JSON.stringify({ error: err.message })}\n\n`)
    res.end()
  }
}

export async function testProviderConnection(provider, db = null) {
  if (!AI_PROVIDER_IDS.includes(provider)) {
    return { ok: false, provider, status: 'invalid', error: 'Unknown provider' }
  }
  if (!isProviderConfigured(provider)) {
    return { ok: false, provider, status: 'not_configured', model: getProviderModel(provider), error: 'API key not set in .env' }
  }
  try {
    const res = await callSingleProvider(provider, {
      prompt: 'Reply with exactly the word: READY',
      maxTokens: 16,
      timeoutMs: 12_000,
      maxRetries: 0
    })
    recordProviderStat(db, provider, true, res.latencyMs)
    return {
      ok: true,
      provider,
      label: PROVIDER_LABELS[provider],
      model: res.model,
      latencyMs: res.latencyMs,
      status: 'connected',
      sample: res.text.slice(0, 40)
    }
  } catch (err) {
    recordProviderStat(db, provider, false, 0, err.message)
    return {
      ok: false,
      provider,
      label: PROVIDER_LABELS[provider],
      model: getProviderModel(provider),
      status: 'failed',
      error: err.message
    }
  }
}

export function getProvidersOverview(db = null) {
  let dbStats = {}
  let usageByProvider = {}
  if (db) {
    try {
      for (const row of db.prepare('SELECT * FROM ai_provider_stats').all()) {
        dbStats[row.provider] = row
      }
      for (const row of db.prepare('SELECT provider, COUNT(*) as count, COALESCE(SUM(chars_in+chars_out),0) as chars FROM ai_usage GROUP BY provider').all()) {
        usageByProvider[row.provider] = row
      }
    } catch {}
  }

  return AI_PROVIDER_IDS.map(p => {
    const configured = isProviderConfigured(p)
    const st = dbStats[p] || {}
    const rt = runtimeStats[p] || {}
    const usage = usageByProvider[p] || { count: 0, chars: 0 }
    const lastOkAt = st.last_ok_at || rt.lastOkAt || 0
    const lastErrAt = st.last_err_at || rt.lastErrAt || 0
    let status = 'not_configured'
    if (configured) {
      if (lastOkAt && lastOkAt >= lastErrAt) status = 'connected'
      else if (lastErrAt > lastOkAt) status = 'failed'
      else status = 'configured'
    }
    return {
      id: p,
      label: PROVIDER_LABELS[p],
      configured,
      model: getProviderModel(p),
      status,
      lastOkAt,
      lastErrAt,
      lastLatencyMs: st.last_latency_ms || rt.lastLatencyMs || 0,
      lastError: st.last_error || rt.lastError || '',
      totalRequests: Number(usage.count || st.total_requests || 0),
      totalChars: Number(usage.chars || 0),
      totalErrors: Number(st.total_errors || 0),
      role: p === 'groq' ? 'Fast headlines, summaries, grammar & short edits'
        : p === 'mistral' ? 'Full articles, long-form rewriting & TE/EN/HI translation'
        : p === 'openrouter' ? 'Alternative models & automatic fallback'
        : 'Optional legacy fallback'
    }
  })
}
