/* Keeps the page itself on the device so it opens at a field with no signal. Player data is kept
   separately by login.js, only after a coach signs in, and is wiped at sign-out. */
const V = 'jh-shell-20261225224814';
const SHELL = ['./', 'hb.css?v=20261225224814', 'site.css?v=20261225224814', 'vendor/d3.min.js?v=20261225224814', 'vendor/supabase.js?v=20261225224814', 'aliases.js?v=20261225224814', 'login.js?v=20261225224814', 'runtime.js?v=20261225224814', 'hb-core.js?v=20261225224814', 'hb-today.js?v=20261225224814', 'hb-board.js?v=20261225224814', 'hb-player.js?v=20261225224814', 'hb-compare.js?v=20261225224814', 'hb-more.js?v=20261225224814', 'hb-extra.js?v=20261225224814', 'hb-hub.js?v=20261225224814', 'hb-easy.js?v=20261225224814', 'hb-check.js?v=20261225224814', 'start.js?v=20261225224814', 'img/cu.png', 'icons/icon-192.png', 'manifest.webmanifest'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('jh-shell-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/__data/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith((async () => { const c = await caches.open(V); try { const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000))]); if (r.ok) c.put('./', r.clone()); return r; } catch (x) { return (await c.match('./')) || fetch(e.request); } })()); return;
  }
  if (/[?&]v=/.test(u.search) || /\/(img|icons)\//.test(u.pathname) || u.pathname.endsWith('.webmanifest')) e.respondWith(caches.match(e.request).then((m) => m || fetch(e.request)));
});
