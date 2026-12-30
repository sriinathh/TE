const CACHE = 'telangana-echo-v34'
const STATIC_ASSETS = [
  '/',
  '/styles.css',
  '/i18n.js',
  '/poster.js',
  '/pages.js',
  '/v4-pages.js',
  '/voice.js',
  '/echo-ai.js',
  '/app.js',
  '/logo.svg',
  '/icon.svg',
  '/assets/hyderabad-skyline.svg',
  '/assets/te-watermark.svg',
  '/manifest.json'
]

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(STATIC_ASSETS)).catch(() => {})
  )
  self.skipWaiting()
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  )
  self.clients.claim()
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/admin')) return
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok && res.type === 'basic') {
          const clone = res.clone()
          caches.open(CACHE).then(c => c.put(req, clone)).catch(() => {})
        }
        return res
      })
      .catch(() => caches.match(req).then(cached => cached || caches.match('/')))
  )
})
