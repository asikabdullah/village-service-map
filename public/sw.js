// Offline cache. Pages: network first, saved copy when the network fails or is very slow. Files: cache first.
const V = '4d42a40b', FILES = 'files-' + V, PAGES = 'pages-v1', KEEP = 60;
const CORE = ['/offline', '/en/offline', '/static/app.css?v=' + V, '/static/app.js?v=' + V, '/static/boot.js?v=' + V, '/static/icons.svg?v=' + V, '/static/icon.svg'];
addEventListener('install', (e) => e.waitUntil(caches.open(FILES).then((c) => c.addAll(CORE)).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil((async () => { for (const k of await caches.keys()) if (k !== FILES && k !== PAGES) await caches.delete(k); await clients.claim(); })()));
addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/admin') || u.pathname.startsWith('/static/admin')) return;
  if (u.pathname.startsWith('/static/')) return e.respondWith(file(r));
  if (r.mode === 'navigate') e.respondWith(view(e, u));
});
async function file(r) {
  const hit = await caches.match(r); if (hit) return hit;
  const res = await fetch(r); if (res.ok) (await caches.open(FILES)).put(r, res.clone()); return res;
}
async function view(e, u) {
  const c = await caches.open(PAGES), saved = await c.match(u.href), net = fetch(e.request).then(async (res) => {
    if (res.ok && !res.redirected) { await c.put(u.href, res.clone()); const k = await c.keys(); for (const x of k.slice(0, Math.max(0, k.length - KEEP))) await c.delete(x); }
    return res;
  });
  e.waitUntil(net.catch(() => {}));
  if (saved) return Promise.race([net.catch(() => saved), new Promise((ok) => setTimeout(() => ok(saved), 4000))]);
  return net.catch(async () => (await caches.match(u.pathname.startsWith('/en') ? '/en/offline' : '/offline')) || Response.error());
}
