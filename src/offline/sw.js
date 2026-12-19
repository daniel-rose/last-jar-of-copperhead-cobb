// Service worker: keeps a complete copy of the game, so that it starts without a connection.
// The build fills in the two constants (see src/offline/build.ts) and writes this file next to index.html.
const version = "__VERSION__"
const files = __FILES__

// Other sites on the same address share the browser's caches, hence the prefix.
const prefix = 'last-jar-'
const cacheName = prefix + version

// All files or none: if one is missing, the installation fails and the previous version stays.
// 'reload' skips the browser's own cache, which may still hold an older page.
self.addEventListener('install', event => {
  self.skipWaiting()
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(file => new Request(file, { cache: 'reload' })))))
})

// The version before this one is kept, because a page that is still open may belong to it.
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(names => {
    const older = names.filter(name => name.startsWith(prefix) && name !== cacheName)
    return Promise.all(older.slice(0, -1).map(name => caches.delete(name)))
  }))
})

// The page always comes from this version. Scripts and images carry their content in their names, so a page
// from the version before finds exactly its own files in the older copy.
self.addEventListener('fetch', event => {
  const { request } = event
  if (request.method !== 'GET') return
  event.respondWith(find(request).then(file => file ?? fetch(request)))
})

async function find (request) {
  const cache = await caches.open(cacheName)
  return await cache.match(request.mode === 'navigate' ? 'index.html' : request) ?? caches.match(request)
}
