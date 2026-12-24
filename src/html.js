import { CATEGORIES } from '../public/static/schema.js';
import { V } from './version.js';
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s));
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const put = (v) => (v == null || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join('') : esc(v));
// Every value is escaped unless it came from h`` or raw()
export const h = (s, ...v) => raw(s.reduce((a, x, i) => a + put(v[i - 1]) + x));

export const icon = (n) => h`<svg class="i" aria-hidden="true"><use href="/static/icons.svg?v=${V}#${n}"/></svg>`;
export const digits = (lang, s) => (lang === 'bn' ? String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]) : String(s));
const M = { bn: ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };

export function context(req, env, url) {
  const en = url.pathname === '/en' || url.pathname.startsWith('/en/');
  const lang = en ? 'en' : 'bn';
  const path = (en ? url.pathname.slice(3) : url.pathname).replace(/\/+$/, '') || '/';
  const origin = (env.SITE_URL || url.origin).replace(/\/+$/, '');
  const c = {
    lang, path, origin, env, url, req, settings: {},
    t: (bn, english) => (en ? english : bn),
    p: (pair) => (en ? pair[1] : pair[0]),
    u: (path) => (en ? '/en' + (path === '/' ? '' : path) : path) || '/',
    n: (v) => digits(lang, v),
    name: (r) => (en ? r.name_en || r.name_bn : r.name_bn || r.name_en),
    date: (d) => { const [y, m, x] = d.split('-').map(Number); return digits(lang, `${x} ${M[lang][m - 1]} ${y}`); },
  };
  c.site = c.t(env.SITE_NAME_BN || 'গ্রাম সেবা ম্যাপ', env.SITE_NAME_EN || 'Village Service Map');
  c.cat = (k) => c.p(CATEGORIES[k] || [k, k]);
  return c;
}

export function layout(c, { title, desc = '', body, noindex = false, ld, admin = false, alt = true, q = '' }) {
  const { t, u } = c, other = c.lang === 'bn' ? '/en' + (c.path === '/' ? '' : c.path) : c.path;
  const keep = c.url.searchParams.get('cat') ? '?cat=' + encodeURIComponent(c.url.searchParams.get('cat')) : '';
  const canon = c.origin + u(c.path) + keep;
  return h`<!doctype html>
<html lang="${c.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title.startsWith(c.site) ? title : `${title} | ${c.site}`}</title><meta name="description" content="${desc}">
${noindex ? h`<meta name="robots" content="noindex,follow">` : h`<link rel="canonical" href="${canon}">`}
${alt && !noindex && h`<link rel="alternate" hreflang="bn" href="${c.origin}${c.path}${keep}"><link rel="alternate" hreflang="en" href="${c.origin}/en${c.path === '/' ? '' : c.path}${keep}"><link rel="alternate" hreflang="x-default" href="${c.origin}${c.path}${keep}">`}
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:type" content="website"><meta property="og:image" content="${c.origin}/static/og.png"><meta name="theme-color" content="#14532D">
<link rel="icon" href="/static/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/static/icon-192.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="/static/app.css?v=${V}">
${ld && h`<script type="application/ld+json">${raw(JSON.stringify(ld).replace(/</g, '\\u003c'))}</script>`}
<script src="/static/boot.js?v=${V}"></script><script type="module" src="/static/app.js?v=${V}"></script></head>
<body data-lang="${c.lang}" data-tiles="${c.env.TILE_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'}" data-tiles-credit="${c.env.TILE_CREDIT || '© OpenStreetMap contributors'}" data-v="${V}">
<a class="skip" href="#main">${t('মূল অংশে যান', 'Skip to content')}</a>
<header class="top"><div class="wrap bar"><a class="logo" href="${u('/')}"><svg viewBox="0 0 32 32" aria-hidden="true"><use href="/static/icons.svg?v=${V}#mark"/></svg><span>${c.site}</span></a>
<nav><a class="lang" href="${other}${keep}" hreflang="${c.lang === 'bn' ? 'en' : 'bn'}" lang="${c.lang === 'bn' ? 'en' : 'bn'}">${c.lang === 'bn' ? 'English' : 'বাংলা'}</a><a class="btn amber add" href="${u('/add')}" aria-label="${t('তথ্য যোগ করুন', 'Add')}">${icon('plus')}<span>${t('তথ্য যোগ করুন', 'Add')}</span></a></nav></div></header>
<p class="offline" id="offline" role="status" hidden>${t('ইন্টারনেট নেই। আগে দেখা তথ্য দেখানো হচ্ছে।', 'You are offline. Showing pages you opened before.')}</p>
${c.settings.site_notice && h`<p class="urgent"><span class="wrap">${c.settings.site_notice}</span></p>`}
<main id="main">${body}</main>
<footer><div class="stitch"></div><div class="wrap foot"><div><strong>${c.site}</strong><p class="small">${t('গ্রামের দরকারি তথ্য, গ্রামের মানুষের জন্য।', 'Useful village information, for the people who live there.')}</p>
<label class="lite"><input type="checkbox" id="lite"> <span>${t('কম ডেটায় চালান', 'Low data mode')}</span></label></div>
<nav aria-label="${t('সাইটের পাতা', 'Site pages')}"><a href="${u('/add')}">${t('তথ্য যোগ করুন', 'Add information')}</a><a href="${u('/business')}">${t('ব্যবসার লিস্টিং', 'Business listing')}</a><a href="${u('/about')}">${t('তথ্যের উৎস', 'Data sources')}</a><a href="${u('/privacy')}">${t('গোপনীয়তা', 'Privacy')}</a><a href="${u('/takedown')}">${t('তথ্য সরানোর আবেদন', 'Request removal')}</a></nav>
<p class="small credit">${t('ম্যাপ ও কিছু জায়গার তথ্য', 'Map and some place data')}: © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap contributors</a>, <a href="https://overturemaps.org" rel="noopener">Overture Maps Foundation</a>। <a href="${u('/about')}">${t('সব উৎস দেখুন', 'All sources')}</a></p></div></footer>
</body></html>`;
}

const SEC = {
  'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY',
  'permissions-policy': 'geolocation=(self), camera=(), microphone=()', 'strict-transport-security': 'max-age=31536000',
};
export function csp(env, admin) {
  let tiles = 'https://tile.openstreetmap.org';
  try { tiles = new URL((env.TILE_URL || tiles).replace('{s}', '*').replace(/[{}]/g, '')).origin.replace('%2A', '*'); } catch {}
  return `default-src 'self'; img-src 'self' data: ${tiles}; connect-src 'self'${admin ? ' https://overpass-api.de https://overpass.kumi.systems' : ''}; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`;
}
export function page(c, body, { status = 200, cache = 300, admin = false } = {}) {
  return new Response(String(body), { status, headers: { ...SEC, 'content-security-policy': csp(c.env, admin), 'content-type': 'text/html; charset=utf-8', 'cache-control': cache && status === 200 ? `public, max-age=60, s-maxage=${cache}` : 'no-store' } });
}
export const json = (data, status = 200, cache = 0) => new Response(JSON.stringify(data), { status, headers: { ...SEC, 'content-type': 'application/json; charset=utf-8', 'cache-control': cache ? `public, max-age=${cache}` : 'no-store' } });
