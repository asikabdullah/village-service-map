import { context, page, json, layout, h } from './html.js';
import * as P from './pages.js';
import { all, nearest, search } from './db.js';
import { submit, donorPhone } from './submit.js';
import { adminApi, adminPage } from './admin.js';

// Only these query parameters change a page, so only these take part in the edge cache key.
const CACHE_KEYS = ['cat', 'group', 'q', 'type', 'area'];
const NO_CACHE = /^\/(en\/)?(fix)$/;

export async function handle(req, env, ctx) {
  const url = new URL(req.url);
  try {
    if (url.pathname.startsWith('/api/admin/')) return await adminApi(req, env, url);
    if (req.method === 'POST') return await post(req, env, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
    if (url.pathname === '/admin') return adminPage(req, env);
    if (url.pathname.length > 1 && url.pathname.endsWith('/')) return new Response(null, { status: 301, headers: { location: (url.pathname.replace(/\/+$/, '').replace(/^\/+/, '/') || '/') + url.search } });

    const cache = globalThis.caches?.default, useCache = cache && env.EDGE_CACHE !== 'off' && !NO_CACHE.test(url.pathname) && !url.pathname.startsWith('/api/');
    const key = new URL(url.origin + url.pathname);
    for (const k of CACHE_KEYS) if (url.searchParams.has(k)) key.searchParams.set(k, url.searchParams.get(k));
    if (useCache) { const hit = await cache.match(key.href); if (hit) return hit; }
    const res = await get(req, env, url);
    if (useCache && res.status === 200 && /s-maxage/.test(res.headers.get('cache-control') || '')) ctx.waitUntil(cache.put(key.href, res.clone()));
    return res;
  } catch (e) {
    if (e instanceof URIError) return P.lostPage(context(req, env, new URL('/', url)));
    console.error(url.pathname, e?.stack || e);
    if (url.pathname.startsWith('/api/')) return json({ error: 'server' }, 500);
    const c = context(req, env, url);
    return page(c, layout(c, { title: c.t('একটু সমস্যা হয়েছে', 'Something went wrong'), noindex: true, alt: false, body: h`<div class="wrap stack narrow"><h1>${c.t('একটু সমস্যা হয়েছে', 'Something went wrong')}</h1><p>${c.t('কিছুক্ষণ পর আবার চেষ্টা করুন। জরুরি হলে ৯৯৯ নম্বরে ফোন করুন।', 'Please try again shortly. In an emergency call 999.')}</p></div>` }), { status: 500 });
  }
}

async function get(req, env, url) {
  const c = context(req, env, url), { path } = c, db = env.DB;
  switch (path) {
    case '/': return P.home(c);
    case '/search': return P.searchPage(c);
    case '/add': return P.addPage(c);
    case '/fix': return (await P.fixPage(c)) || P.lostPage(c);
    case '/business': return P.businessPage(c);
    case '/about': return P.aboutPage(c);
    case '/privacy': return P.privacyPage(c);
    case '/takedown': return P.takedownPage(c);
    case '/offline': return P.offlinePage(c);
    case '/robots.txt': return text(`User-agent: *\nDisallow: /admin\nDisallow: /api/\nDisallow: /fix\nDisallow: /en/fix\nSitemap: ${c.origin}/sitemap.xml\n`, 'text/plain');
    case '/sitemap.xml': return sitemap(c);
    case '/osm-data.json': return json({ licence: 'ODbL 1.0', attribution: '© OpenStreetMap contributors', places: await all(db.prepare("SELECT name_bn, name_en, category, lat, lon, area_path, source_id FROM places WHERE source = 'osm' AND status = 'live' LIMIT 5000")) }, 200, 86400);
    case '/api/suggest': {
      const r = await search(db, url.searchParams.get('q') || '', 8, url.searchParams.get('only') !== 'area'), l = context(req, env, new URL(url.searchParams.get('lang') === 'en' ? '/en' : '/', url));
      return json({ areas: r.areas.map((a) => ({ id: a.id, level: a.level, name: l.name(a), kind: a.kind, sub: P.sub(l, a), url: l.u('/' + a.path) })), places: r.places.slice(0, 5).map((p) => ({ name: l.name(p), sub: l.cat(p.category), url: l.u('/p/' + p.id) })) }, 200, 300);
    }
    case '/api/nearest': {
      const lat = Number(url.searchParams.get('lat')), lon = Number(url.searchParams.get('lon'));
      if (!(lat > 20 && lat < 27 && lon > 87 && lon < 93)) return json({ areas: [] });
      const l = context(req, env, new URL(url.searchParams.get('lang') === 'en' ? '/en' : '/', url));
      return json({ areas: (await nearest(db, lat, lon)).map((a) => ({ name: l.name(a), kind: a.kind, sub: P.sub(l, a), url: l.u('/' + a.path) })) });
    }
  }
  const m = path.match(/^\/p\/(\d{1,9})$/);
  if (m) return (await P.placePage(c, +m[1])) || P.lostPage(c);
  if (/^\/[a-z0-9-]+(\/[a-z0-9-]+){0,3}$/.test(path)) return (await P.areaPage(c)) || P.lostPage(c);
  return P.lostPage(c);
}
async function post(req, env, url) {
  // Browsers send Origin on POST. A different origin means another site is submitting for the visitor.
  const o = req.headers.get('origin');
  if (o && o !== url.origin) return json({ error: 'origin' }, 403);
  if (url.pathname === '/api/submit') return submit(req, env, url);
  const m = url.pathname.match(/^\/api\/donor\/(\d{1,9})$/);
  if (m) return donorPhone(req, env, url, +m[1]);
  return json({ error: 'not found' }, 404);
}
const text = (s, type) => new Response(s, { headers: { 'content-type': type + '; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=86400' } });

// Districts and upazilas always; unions once their upazila has places, villages once they have a place of their own, so search engines never see thin pages.
async function sitemap(c) {
  const [a, b, p] = await c.env.DB.batch([
    c.env.DB.prepare('SELECT path FROM areas WHERE level IN (2, 3)'),
    c.env.DB.prepare("SELECT path FROM areas WHERE level = 5 AND path IN (SELECT area_path FROM places WHERE status = 'live') OR level = 4 AND parent_id IN (SELECT id FROM areas WHERE path IN (SELECT DISTINCT area_path FROM places WHERE status = 'live') UNION SELECT parent_id FROM areas WHERE path IN (SELECT DISTINCT area_path FROM places WHERE status = 'live')) LIMIT 15000"),
    c.env.DB.prepare("SELECT id FROM places WHERE status = 'live' ORDER BY id LIMIT 7000"),
  ]);
  const paths = ['/', '/business', '/about', ...a.results.map((r) => '/' + r.path), ...b.results.map((r) => '/' + r.path), ...p.results.map((r) => '/p/' + r.id)];
  const u = (l, x) => `<url><loc>${c.origin}${l}${x === '/' && l ? '' : x}</loc></url>`;
  return text(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.slice(0, 24900).map((x) => u('', x) + u('/en', x)).join('\n')}\n</urlset>`, 'application/xml');
}
