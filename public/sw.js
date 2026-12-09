// Service worker: caches the app shell so HiddenGems opens fast and works offline-ish.
const CACHE = 'hiddengems-v20-travel-toolkit'; // BUMPED VERSION
const SHELL = ['/', '/index.html', '/style.css', '/app.js', '/phase1.js', '/phase1.css', '/manifest.json', '/icon-192.png', '/icon-512.png', '/phase2-core.js', '/phase2.js', '/phase2.css'];

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  
  // Only cache app shell requests (same origin). 
  // Do NOT cache API calls (they go to Render now).
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;           

  e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); return res; }).catch(() => caches.match(r).then(m => m || caches.match('/index.html'))));
});