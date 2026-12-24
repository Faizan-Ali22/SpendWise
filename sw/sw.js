/*
 * SpendWise service worker: lets the app open with no connection.
 * Built by the `serviceWorker` plugin in vite.config.ts, which fills in the version and the file list.
 *
 * - Pages: network first (so you get the newest version when online), the saved copy when offline.
 * - Built files have a hash in their name, so a saved copy never goes stale: cache first.
 * - Other sites (the sync server) are never touched here.
 * - A new version waits until every SpendWise tab is closed, so an open tab never loses its files,
 *   unless the app asks it to take over now (the Update button), which reloads the page straight after.
 */
const VERSION = '__VERSION__'
const PRECACHE = __PRECACHE__
const CACHE = `spendwise-${VERSION}`
const PAGE = new URL('index.html', self.registration.scope).href

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)))
})

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') void self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('spendwise-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const withTimeout = (promise, ms) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('timeout')), ms)
  promise.then((v) => (clearTimeout(t), resolve(v)), (e) => (clearTimeout(t), reject(e)))
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    event.respondWith(
      withTimeout(fetch(req), 4000)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            void caches.open(CACHE).then((cache) => cache.put(PAGE, copy))
          }
          return res
        })
        .catch(() => caches.match(PAGE).then((hit) => hit || fetch(req))),
    )
    return
  }

  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && url.pathname.startsWith(new URL(self.registration.scope).pathname)) {
            const copy = res.clone()
            void caches.open(CACHE).then((cache) => cache.put(req, copy))
          }
          return res
        }),
    ),
  )
})
