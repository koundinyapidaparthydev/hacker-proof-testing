// The production build prepends a content version and a fixed shell allowlist.
const scope = self.registration.scope
const prefix = `hackerproof-shell:${scope}:`
const current = prefix + version
const urls = files.map(file => new URL(file, scope).href)

self.addEventListener('install', event => {
  event.waitUntil(caches.open(current).then(cache =>
    cache.addAll(urls.map(url => new Request(url, { cache: 'reload' })))))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== current).map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  url.search = ''
  url.hash = ''
  const target = url.href === scope ? new URL('index.html', scope).href : url.href
  if (!urls.includes(target)) return
  event.respondWith(caches.open(current).then(async cache => (await cache.match(target)) || fetch(target)))
})
