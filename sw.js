const CACHE = 'muzayyana-palace-shell-v13';
const SHELL = ['./index.html', './Dashboard.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']
  .map(path => new URL(path, self.registration.scope).href);
const ENTRY = SHELL[0];
const DASHBOARD = SHELL[1];
const DASHBOARD_ROUTE = new URL('./Dashboard', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('muzayyana-palace-shell-') && key !== CACHE)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  const root = url.href === self.registration.scope;
  if (request.method !== 'GET' || !(root || url.href === DASHBOARD_ROUTE || SHELL.includes(url.href))) return;
  const key = root ? ENTRY : url.href === DASHBOARD_ROUTE ? DASHBOARD : url.href;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    let response;
    try { response = await fetch(request); }
    catch (error) { return (await cache.match(key)) || Response.error(); }
    if (response.ok && !response.redirected) await cache.put(key, response.clone()).catch(() => {});
    return response;
  })());
});
