import { h, raw, icon, layout, page } from './html.js';
import { all, areaByPath, around, inside, INSIDE, search, settings } from './db.js';
import { CATEGORIES, KINDS, BLOOD, FORMS, CORRECTION, TAKEDOWN, publicFields, dayBD, defaultOf } from '../public/static/schema.js';
import { km } from './text.js';

export const HOTLINES = [
  ['999', 'পুলিশ, ফায়ার সার্ভিস, অ্যাম্বুলেন্স', 'Police, fire, ambulance'], ['16263', 'স্বাস্থ্য বাতায়ন, ডাক্তারের পরামর্শ', 'Health helpline'],
  ['333', 'সরকারি তথ্য ও সেবা', 'Government information'], ['109', 'নারী ও শিশু নির্যাতন প্রতিরোধ', 'Violence against women and children'],
  ['1098', 'শিশু সহায়তা', 'Child helpline'], ['16123', 'কৃষি পরামর্শ', 'Farming advice'], ['1090', 'আবহাওয়া ও দুর্যোগ বার্তা', 'Weather and disaster alerts'],
];
const tel = (p) => 'tel:' + p.replace(/[^\d+]/g, '');
const isFeatured = (p) => p.featured_until >= dayBD();
const kind = (c, a) => c.p(KINDS[a.kind]);
const full = (c, a) => (a.kind === 'village' ? (c.lang === 'bn' ? `${a.name_bn} গ্রাম` : `${c.name(a)} village`) : `${c.name(a)} ${kind(c, a)}`);
const dist = (c, d) => (d < 1 ? c.t(`${c.n(Math.max(50, Math.round(d * 20) * 50))} মিটার`, `${Math.max(50, Math.round(d * 20) * 50)} m`) : c.t(`${c.n(d.toFixed(1))} কিমি`, `${d.toFixed(1)} km`));

export const directions = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
export function card(c, p, { level = 'h3', tag = true } = {}) {
  const { t } = c, f = isFeatured(p), pos = p.lat != null && !p.approx;
  return h`<article class="card place${f ? ' featured' : ''}" ${pos ? h`data-lat="${p.lat}" data-lon="${p.lon}"` : ''} data-name="${c.name(p)}" data-url="${c.u('/p/' + p.id)}">
${(tag || f) && h`<p class="tag">${tag && h`${icon((CATEGORIES[p.category] || [])[2] || 'map-pin')}<span>${c.cat(p.category)}</span>`}${f && h`<b class="badge">${t('ফিচার্ড', 'Featured')}</b>`}</p>`}
<${raw(level)}><a href="${c.u('/p/' + p.id)}">${c.name(p)}</a></${raw(level)}>
${p.address_bn && h`<p class="small">${p.address_bn}</p>`}
<p class="small meta"><span class="km">${p.d != null ? (p.fromUnion ? t(`ইউনিয়ন থেকে ${dist(c, p.d)}`, `${dist(c, p.d)} from the union`) : t(`${dist(c, p.d)} দূরে`, `${dist(c, p.d)} away`)) : p.approx ? t('সঠিক অবস্থান এখনো যোগ হয়নি', 'Exact position not added yet') : ''}</span>${p.verified_at ? h`<span class="ok">${icon('check')}${t('যাচাই করা', 'Checked')}</span>` : ''}</p>
<div class="acts">${p.phone && h`<a class="btn" href="${tel(p.phone)}">${icon('phone')}${t('কল করুন', 'Call')}</a>`}${pos ? h`<a class="btn line" href="${directions(p)}" rel="noopener" target="_blank">${icon('navigation')}${t('পথ দেখুন', 'Directions')}</a>` : h`<a class="btn line" href="${c.u('/fix')}?id=${p.id}">${icon('pencil')}${t('তথ্য ঠিক করুন', 'Correct this')}</a>`}</div></article>`;
}
const searchBox = (c, q = '') => h`<form class="find" action="${c.u('/search')}" role="search"><label class="vh" for="q">${c.t('গ্রাম, ইউনিয়ন, উপজেলা বা জেলার নাম', 'Village, union, upazila or district')}</label>
<div class="field">${icon('search')}<input id="q" name="q" type="search" autocomplete="off" value="${q}" placeholder="${c.t('গ্রাম, ইউনিয়ন বা উপজেলার নাম লিখুন', 'Type a village, union or upazila')}" data-suggest maxlength="80" required><button class="btn">${c.t('খুঁজুন', 'Search')}</button></div>
<ul class="drop" id="drop" hidden></ul></form>`;
const locate = (c) => h`<button type="button" class="btn line onDark" data-locate>${icon('locate')}${c.t('আমার কাছের ইউনিয়ন', 'Unions near me')}</button><p class="small" data-locate-msg role="status"></p><ul class="near" data-near hidden></ul>`;
const hotlines = (c) => h`<section class="hot" aria-labelledby="hot"><h2 id="hot">${c.t('জরুরি নম্বর', 'Emergency numbers')}</h2><ul>${HOTLINES.map(([n, bn, en]) => h`<li><a href="tel:${n}"><b>${n}</b><span>${c.t(bn, en)}</span></a></li>`)}</ul></section>`;
const horizon = raw(`<svg class="horizon" viewBox="0 0 720 90" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g fill="#0F3F22"><path d="M0 74q90-14 180-6t190-4 200 0 150-2v28H0z"/><path d="M96 70V46l-8 0 26-15 26 15h-8v24zM150 70V52l-6 0 19-11 19 11h-6v18zM500 66V40l-9 0 29-17 29 17h-9v26z"/><path d="M57 70c1-20 0-34-3-46l4 0c3 14 4 28 3 46zM56 24c-9-7-17-6-22 0 8-2 14-1 21 3-8 0-13 4-14 11 5-5 9-8 15-9-3 5-3 10 1 15 1-6 2-10 3-14 4 4 8 6 9 12 3-7 0-13-7-15 7-1 12 1 17 6 0-8-7-12-16-10 5-5 11-6 17-4-6-6-16-5-22 3zM441 66c2-22 1-36-2-50h4c3 15 4 32 2 50zM441 16c-9-7-17-6-22 0 8-2 14-1 21 3-8 0-13 4-14 11 5-5 9-8 15-9-3 5-3 10 1 15 1-6 2-10 3-14 4 4 8 6 9 12 3-7 0-13-7-15 7-1 12 1 17 6 0-8-7-12-16-10 5-5 11-6 17-4-6-6-16-5-22 3zM620 68c0-9 0-14-1-18-14 1-20-6-17-13-7-8 2-17 10-15 4-9 19-8 21 1 9 0 13 10 7 16 2 8-7 13-17 11 0 5 1 11 1 18z"/></g></svg>`);

export async function home(c) {
  const { t } = c, db = c.env.DB;
  const [divs, dists, live, st] = await db.batch([
    db.prepare('SELECT id, name_bn, name_en FROM areas WHERE level = 1 ORDER BY id'),
    db.prepare('SELECT parent_id, name_bn, name_en, path FROM areas WHERE level = 2 ORDER BY name_en'),
    db.prepare("SELECT area_path, COUNT(*) n FROM places WHERE status = 'live' GROUP BY area_path"),
    db.prepare('SELECT key, value FROM settings'),
  ]);
  c.settings = Object.fromEntries(st.results.map((r) => [r.key, r.value]));
  const byUpa = {}; let total = 0;
  for (const r of live.results) { const k = r.area_path.split('/').slice(0, 2).join('/'); byUpa[k] = (byUpa[k] || 0) + r.n; total += r.n; }
  const top = Object.entries(byUpa).filter(([k]) => k.includes('/')).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const names = top.length ? await all(db.prepare(`SELECT path, name_bn, name_en FROM areas WHERE path IN (${top.map(() => '?').join(',')})`).bind(...top.map((x) => x[0]))) : [];
  const body = h`<section class="hero"><div class="wrap"><h1>${t('আপনার গ্রামের সব সেবা এক জায়গায়', 'Every service in your village, in one place')}</h1>
<p class="lead">${t('হাসপাতাল, স্কুল, থানা, ব্যাংক, বাজার দর, রক্তদাতা আর গ্রামের নোটিশ। গ্রামের নাম লিখলেই পাবেন।', 'Hospitals, schools, police, banks, market prices, blood donors and village notices. Just type the village name.')}</p>
${searchBox(c)}${locate(c)}</div>${horizon}</section><div class="stitch"></div>
<div class="wrap stack">${hotlines(c)}
${names.length > 0 && h`<section><h2>${t('যেখানে তথ্য আছে', 'Areas with information')}</h2><ul class="tiles">${top.map(([k, n]) => { const a = names.find((x) => x.path === k); return a && h`<li><a class="card tile" href="${c.u('/' + k)}"><b>${full(c, { ...a, kind: 'upazila' })}</b><span class="small">${t(`${c.n(n)}টি সেবা`, `${n} services`)}</span></a></li>`; })}</ul></section>`}
<section class="join card"><h2>${t('আপনার গ্রাম নেই?', 'Is your village missing?')}</h2><p>${t('একটা ফর্ম পূরণ করুন। আমরা দেখে প্রকাশ করব। কোনো টাকা লাগে না।', 'Fill in one short form. We check it, then publish it. It is free.')}</p><div class="acts"><a class="btn" href="${c.u('/add')}?type=village">${t('গ্রাম যোগ করুন', 'Add a village')}</a><a class="btn line" href="${c.u('/business')}">${t('ব্যবসা যোগ করুন', 'List a business')}</a></div></section>
<section><h2>${t('জেলা বেছে নিন', 'Choose a district')}</h2><div class="divs">${divs.results.map((d) => { const l = dists.results.filter((x) => x.parent_id === d.id); return h`<details class="card"><summary><b>${full(c, { ...d, kind: 'division' })}</b><span class="small">${t(`${c.n(l.length)}টি জেলা`, `${l.length} districts`)}</span></summary><ul class="links">${l.map((x) => h`<li><a href="${c.u('/' + x.path)}">${c.name(x)}</a></li>`)}</ul></details>`; })}</div></section></div>`;
  return page(c, layout(c, { title: c.t(`${c.site}: আপনার গ্রামের সব সেবা এক জায়গায়`, `${c.site}: village services across Bangladesh`), desc: t('বাংলাদেশের গ্রাম, ইউনিয়ন ও উপজেলার হাসপাতাল, স্কুল, থানা, ব্যাংক, বাজার দর, রক্তদাতা ও নোটিশ এক জায়গায়।', 'Hospitals, schools, police, banks, prices, blood donors and notices for every union in Bangladesh.'), body,
    ld: { '@context': 'https://schema.org', '@type': 'WebSite', name: c.site, url: c.origin + c.u('/'), potentialAction: { '@type': 'SearchAction', target: c.origin + c.u('/search') + '?q={q}', 'query-input': 'required name=q' } } }));
}

const crumbs = (c, area) => h`<nav class="crumbs" aria-label="${c.t('আপনি যেখানে আছেন', 'You are here')}"><a href="${c.u('/')}">${c.t('প্রথম পাতা', 'Home')}</a>${area.up.map((a) => h`<span aria-hidden="true">›</span><a href="${c.u('/' + a.path)}">${c.name(a)}</a>`)}</nav>`;
// The address is written the way it is on an envelope: village, union, upazila, district.
const board = (c, area, extra) => h`<header class="board"><h1>${full(c, area)}</h1><dl>${[...area.up].reverse().map((a) => h`<div><dt>${kind(c, a)}</dt><dd><a href="${c.u('/' + a.path)}">${c.name(a)}</a></dd></div>`)}</dl>${extra}</header>`;
const areaLinks = (c, title, list, counts = {}) => list.length > 0 && h`<section><h2>${title}</h2><ul class="links card">${list.map((a) => h`<li><a href="${c.u('/' + a.path)}">${c.name(a)}${a.kind === 'pourashava' && a.level === 4 ? ' ' + kind(c, a) : ''}${counts[a.path] ? h` <span class="small">(${c.n(counts[a.path])})</span>` : ''}</a></li>`)}</ul></section>`;

function breadcrumbLd(c, area) {
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [...area.up, area].map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: full(c, a), item: c.origin + c.u('/' + a.path) })) };
}
export async function areaPage(c) {
  const { t } = c, db = c.env.DB;
  const area = await areaByPath(db, decodeURIComponent(c.path.slice(1)));
  if (!area || area.level < 2) return null;
  return area.level === 2 ? districtPage(c, area) : localPage(c, area);
}
async function districtPage(c, area) {
  const { t } = c, db = c.env.DB, [, lo, hi] = inside(area.path);
  const [kids, n, st] = await db.batch([
    db.prepare('SELECT path, name_bn, name_en, kind, level FROM areas WHERE parent_id = ? ORDER BY name_en').bind(area.id),
    db.prepare("SELECT area_path, COUNT(*) n FROM places WHERE area_path >= ? AND area_path < ? AND status = 'live' GROUP BY area_path").bind(lo, hi),
    db.prepare('SELECT key, value FROM settings')]);
  c.settings = Object.fromEntries(st.results.map((r) => [r.key, r.value]));
  const counts = {}; for (const r of n.results) { const k = r.area_path.split('/').slice(0, 2).join('/'); counts[k] = (counts[k] || 0) + r.n; }
  const body = h`<div class="wrap stack">${crumbs(c, area)}${board(c, area, area.url && h`<p class="small"><a href="${area.url}" rel="noopener">${t('সরকারি ওয়েবসাইট', 'Official website')}</a></p>`)}
${searchBox(c)}${areaLinks(c, t('উপজেলা বেছে নিন', 'Choose an upazila'), kids.results, counts)}${hotlines(c)}</div>`;
  const nm = kids.results.map((k) => c.name(k)).join(', ');
  return page(c, layout(c, { title: t(`${area.name_bn} জেলা: উপজেলা ও গ্রামের সেবা`, `${area.name_en} District: upazila and village services`), desc: t(`${area.name_bn} জেলার ${c.n(kids.results.length)}টি উপজেলার হাসপাতাল, স্কুল, থানা, ব্যাংক ও ইউনিয়নের তথ্য: ${nm}।`, `Hospitals, schools, police, banks and union pages for ${kids.results.length} upazilas of ${area.name_en}: ${nm}.`), body, ld: breadcrumbLd(c, area) }));
}

function rank(area, rows, origin) {
  const self = area.path, own = (p) => p.area_path === self || p.area_path.startsWith(self + '/') || (self.startsWith(p.area_path + '/') && p.area_path.split('/').length > 2);
  const out = [];
  for (const p of rows) {
    if (area.level > 3 && p.approx && p.area_path.split('/').length > 2 && !own(p)) continue; // another union's rough pin says nothing here
    if (area.level > 3 && origin && p.lat != null && !p.approx) { p.d = km(origin.lat, origin.lon, p.lat, p.lon); p.fromUnion = origin !== area; }
    out.push(p);
  }
  const s = (p) => (isFeatured(p) ? 0 : p.approx && own(p) && area.level > 3 ? 1 : p.approx ? 3 : 2);
  return out.sort((a, b) => s(a) - s(b) || (a.d ?? 1e9) - (b.d ?? 1e9) || (b.verified_at > '') - (a.verified_at > '') || a.id - b.id);
}
async function localPage(c, area) {
  const { t } = c, db = c.env.DB, upa = area.path.split('/').slice(0, 2).join('/'), today = dayBD();
  let cat = c.url.searchParams.get('cat'); if (!CATEGORIES[cat] && cat !== 'donor') cat = null;
  const near = around(area.path), up = around(upa);
  const [kids, pl, no, pr, dn, sp, st] = await db.batch([
    db.prepare('SELECT path, name_bn, name_en, kind, level FROM areas WHERE parent_id = ? ORDER BY name_en').bind(area.id),
    db.prepare(`SELECT id, category, name_bn, name_en, phone, address_bn, area_path, lat, lon, approx, verified_at, featured_until FROM places WHERE ${INSIDE} AND status = 'live' ${CATEGORIES[cat] ? 'AND category = ?' : ''} LIMIT 700`).bind(...inside(upa), ...(CATEGORIES[cat] ? [cat] : [])),
    db.prepare(`SELECT title, body, contact, date FROM notices WHERE ${near.sql} AND status = 'live' AND expires_at >= ? AND date <= ? ORDER BY date DESC LIMIT 10`).bind(...near.args, today, dayBD(30)),
    db.prepare(`SELECT market, item, unit, price, price_max, date FROM prices WHERE ${up.sql} AND status = 'live' AND date >= ? AND date <= ? ORDER BY date DESC LIMIT 60`).bind(...up.args, dayBD(-30), today),
    db.prepare(`SELECT d.id, d.name, d.blood_group, d.last_donated, d.area_path, a.name_bn, a.name_en FROM donors d JOIN areas a ON a.id = d.area_id WHERE ${INSIDE.replaceAll('area_path', 'd.area_path')} AND d.status = 'live' AND d.consent = 1 ORDER BY d.last_donated LIMIT 200`).bind(...inside(upa)),
    db.prepare(`SELECT title, body, phone, link FROM sponsors WHERE ${near.sql.split(' OR ')[0]}) AND status = 'live' AND starts_at <= ? AND ends_at >= ? LIMIT 20`).bind(...near.args.slice(0, -2), today, today),
    db.prepare('SELECT key, value FROM settings'),
  ]);
  c.settings = Object.fromEntries(st.results.map((r) => [r.key, r.value]));
  const origin = area.lat != null ? area : [...area.up].reverse().find((a) => a.level === 4 && a.lat != null);
  const rows = rank(area, pl.results, origin), groups = {};
  for (const p of rows) (groups[p.category] ||= []).push(p);
  const donors = dn.results, here = c.u('/' + area.path), addTo = (type) => `${c.u('/add')}?type=${type}&area=${area.id}`;
  // one row per item + market, newest first
  const seen = new Set(), prices = pr.results.filter((r) => { const k = r.item + '|' + r.market + '|' + r.unit; return !seen.has(k) && seen.add(k); }).slice(0, 15);
  const ads = sp.results.length ? [sp.results[Math.floor(Date.now() / 6e5) % sp.results.length]] : [];
  const chip = (k, label, ic, n) => h`<a class="chip" href="${here}${k ? '?cat=' + k : ''}" ${cat === k || (!cat && !k) ? raw('aria-current="page"') : ''}>${icon(ic)}${label}${n ? h` <span>${c.n(n)}</span>` : ''}</a>`;
  const hasMap = cat !== 'donor' && rows.some((p) => p.lat != null && !p.approx);
  const keys = Object.keys(CATEGORIES).filter((k) => cat && cat !== 'donor' ? true : groups[k]);
  const chips = h`<nav class="chips" aria-label="${t('সেবার ধরন', 'Service types')}">${chip(null, t('সব', 'All'), 'layout-grid')}${hasMap && h`<a class="chip tomap" href="#mapbox">${icon('map')}${t('ম্যাপ', 'Map')}</a>`}${keys.map((k) => chip(k, c.cat(k), CATEGORIES[k][2], !cat || cat === 'donor' ? groups[k]?.length : 0))}${chip('donor', t('রক্তদাতা', 'Blood donors'), 'droplet', donors.length)}</nav>`;
  const donorCard = (d) => h`<li class="card donor"><b class="blood">${d.blood_group}</b><div><strong>${d.name}</strong><p class="small">${c.name(d)}${d.last_donated && h`<br>${t('শেষ দিয়েছেন', 'Last donated')}: ${c.date(d.last_donated)}`}</p></div><form method="post" action="/api/donor/${d.id}" data-donor><button class="btn line">${icon('phone')}${t('নম্বর দেখুন', 'Show number')}</button></form></li>`;
  const missing = [];
  let main;
  if (cat === 'donor') {
    const g = c.url.searchParams.get('group') || '', l = BLOOD.includes(g) ? donors.filter((d) => d.blood_group === g) : donors;
    main = h`<section><h2>${t('রক্তদাতা', 'Blood donors')}</h2><nav class="chips">${BLOOD.map((b) => h`<a class="chip" href="${here}?cat=donor&amp;group=${encodeURIComponent(b)}" ${b === g ? raw('aria-current="page"') : ''}>${b}</a>`)}</nav>
<p class="small">${t('রক্ত নেওয়ার আগে হাসপাতালে গ্রুপ মিলিয়ে ও পরীক্ষা করে নিন। রক্তের জন্য টাকা দেবেন না।', 'Always have the blood cross-matched and screened at a hospital. Never pay for blood.')}</p>
${l.length ? h`<ul class="donors">${l.map(donorCard)}</ul>` : h`<div class="card empty"><p>${t('এখানে এখনো রক্তদাতা যোগ হয়নি। আপনি রক্ত দিতে চাইলে নাম দিন।', 'No donors here yet. If you can give blood, add your name.')}</p></div>`}<p><a class="btn" href="${addTo('donor')}">${t('রক্তদাতা হিসেবে নাম দিন', 'Register as a donor')}</a></p></section>`;
  } else if (cat) {
    main = h`<section><h2>${c.cat(cat)}</h2>${rows.length ? h`<div class="cards" data-sort>${rows.slice(0, 150).map((p) => card(c, p, { tag: false }))}</div>` : empty(c, addTo(cat === 'business' ? 'business' : 'place'))}</section>`;
  } else {
    if (!no.results.length) missing.push([addTo('notice'), t('গ্রামের নোটিশ', 'Village notice'), 'megaphone']);
    if (!prices.length) missing.push([addTo('price'), t('আজকের বাজার দর', "Today's prices"), 'scale']);
    if (!donors.length) missing.push([addTo('donor'), t('রক্তদাতা', 'Blood donor'), 'droplet']);
    if (!groups.business) missing.push([addTo('business'), t('স্থানীয় ব্যবসা', 'Local business'), 'briefcase']);
    if (area.level === 4 && !kids.results.length) missing.push([addTo('village'), t('গ্রামের নাম', 'Village name'), 'house']);
    main = h`${no.results.length > 0 && h`<section><h2>${t('গ্রামের নোটিশ', 'Village notices')}</h2><ul class="plain">${no.results.map((x) => h`<li class="card notice"><h3>${x.title}</h3><p class="small">${c.date(x.date)}</p>${x.body && h`<p class="pre">${x.body}</p>`}${x.contact && h`<p><a href="${tel(x.contact)}">${x.contact}</a></p>`}</li>`)}</ul></section>`}
${!rows.length && empty(c, addTo('place'))}
${ads.map((a) => h`<aside class="card ad"><p class="small">${t('বিজ্ঞাপন', 'Sponsored')}</p><h3>${a.title}</h3>${a.body && h`<p>${a.body}</p>`}<div class="acts">${a.phone && h`<a class="btn" href="${tel(a.phone)}">${t('কল করুন', 'Call')}</a>`}${a.link && h`<a class="btn line" href="${a.link}" rel="sponsored noopener">${t('বিস্তারিত', 'Details')}</a>`}</div></aside>`)}
${Object.keys(CATEGORIES).filter((k) => groups[k]).map((k) => h`<section id="${k}"><h2>${c.cat(k)}</h2><div class="cards few" data-sort>${groups[k].slice(0, 4).map((p) => card(c, p, { tag: false }))}</div>${groups[k].length > 3 && h`<p><a class="more" href="${here}?cat=${k}">${t(`সব ${c.n(groups[k].length)}টি দেখুন`, `See all ${groups[k].length}`)} ${icon('arrow-right')}</a></p>`}</section>`)}
${prices.length > 0 && h`<section><h2>${t('বাজার দর', 'Market prices')}</h2><div class="card table"><table><thead><tr><th>${t('পণ্য', 'Item')}</th><th>${t('দাম', 'Price')}</th><th>${t('বাজার', 'Market')}</th></tr></thead><tbody>${prices.map((r) => h`<tr><td>${r.item}</td><td>${c.n(r.price)}${r.price_max > r.price ? h`–${c.n(r.price_max)}` : ''} ${t('টাকা', 'Tk')}/${r.unit}</td><td>${r.market}<br><span class="small">${c.date(r.date)}</span></td></tr>`)}</tbody></table></div><p><a class="more" href="${addTo('price')}">${t('নতুন দর জানান', 'Report a price')}</a></p></section>`}
${donors.length > 0 && h`<section><h2>${t('রক্তদাতা', 'Blood donors')}</h2><ul class="donors">${donors.slice(0, 4).map(donorCard)}</ul><p><a class="more" href="${here}?cat=donor">${t(`সব ${c.n(donors.length)} জনকে দেখুন`, `See all ${donors.length}`)}</a></p></section>`}
${missing.length > 0 && rows.length > 0 && h`<section class="card gaps"><h2>${t('এখানে যা এখনো নেই', 'Still missing here')}</h2><p>${t('আপনি জানলে যোগ করুন। আমরা দেখে প্রকাশ করব।', 'If you know it, add it. We check it before publishing.')}</p><div class="chips">${missing.map(([href, l, ic]) => h`<a class="chip" href="${href}">${icon(ic)}${l}</a>`)}</div></section>`}
${areaLinks(c, area.level === 3 ? t('ইউনিয়ন ও পৌরসভা', 'Unions and municipality') : t('এই ইউনিয়নের গ্রাম', 'Villages'), kids.results)}
${hotlines(c)}`;
  }
  const names = [area, ...[...area.up].reverse()].map((a) => c.name(a)).join(', ');
  const present = Object.keys(groups).slice(0, 5).map((k) => c.cat(k)).join(', ');
  const body = h`<div class="wrap stack">${crumbs(c, area)}${board(c, area, area.url && h`<p class="small"><a href="${area.url}" rel="noopener">${t('সরকারি ওয়েবসাইট', 'Official website')}</a></p>`)}
${chips}<div class="split"><div class="stack list">${main}</div><aside class="mapbox" id="mapbox" aria-label="${t('ম্যাপ', 'Map')}" ${hasMap ? '' : raw('hidden')}><button class="btn line" type="button" data-map ${origin ? h`data-lat="${origin.lat}" data-lon="${origin.lon}"` : ''}>${icon('map')}${t('ম্যাপে দেখুন', 'Show on map')}</button><div id="map" hidden></div></aside></div>
<p class="small">${t('তথ্য ভুল মনে হলে সেবার নামে চাপ দিয়ে "ভুল জানান" বাটনে লিখুন। দূরত্ব সোজা পথে মাপা, রাস্তার দূরত্ব বেশি হতে পারে।', 'See a mistake? Open the service and use "Report a mistake". Distances are straight-line; the road may be longer.')}</p></div>`;
  // A village page that only repeats its union's list stays out of search engines until it has a place of its own.
  const thin = area.level === 5 ? !pl.results.some((p) => p.area_path === area.path) : area.level === 4 && !pl.results.length && !no.results.length;
  const label = cat === 'donor' ? t('রক্তদাতা', 'Blood donors') : cat ? c.cat(cat) : '';
  return page(c, layout(c, { title: label ? t(`${label}, ${names}`, `${label} in ${names}`) : t(`${full(c, area)}, ${area.up.map((a) => a.name_bn).reverse().join(', ')}: সব সেবা`, `${full(c, area)}, ${area.up.map((a) => c.name(a)).reverse().join(', ')}: all services`),
    desc: rows.length ? t(`${names}: ${present}সহ ${c.n(rows.length)}টি সেবার ফোন নম্বর, দূরত্ব ও পথ।`, `${names}: phone numbers, distance and directions for ${rows.length} services, including ${present}.`) : t(`${names} এলাকার সেবার তথ্য। আপনি জানলে যোগ করুন।`, `Services in ${names}. Add what you know.`),
    body, noindex: thin || cat === 'donor', ld: breadcrumbLd(c, area) }));
}
const empty = (c, href) => h`<div class="card empty"><h2>${c.t('এই গ্রামে এখনো তথ্য যোগ হয়নি, আপনি যোগ করুন', 'No information here yet. You can add it.')}</h2><p>${c.t('হাসপাতাল, স্কুল, ফার্মেসি বা বাজার, যা জানেন লিখে দিন। আমরা দেখে প্রকাশ করব।', 'A clinic, school, pharmacy or market: tell us what you know and we will check and publish it.')}</p><p><a class="btn" href="${href}">${c.t('তথ্য যোগ করুন', 'Add information')}</a></p></div>`;

const TYPE = { hospital: 'Hospital', pharmacy: 'Pharmacy', school: 'EducationalOrganization', police: 'EmergencyService', bank: 'BankOrCreditUnion', post: 'PostOffice', office: 'GovernmentOffice', agriculture: 'GovernmentOffice', union_parishad: 'GovernmentOffice', transport: 'Place', market: 'Place', business: 'LocalBusiness' };
const SRC = { overture: ['Overture Maps', 'Overture Maps'], osm: ['OpenStreetMap', 'OpenStreetMap'], geonames: ['GeoNames পোস্টকোড তালিকা', 'GeoNames postcode list'], gov: ['সরকারি ওয়েবসাইটের তালিকা', 'Government website listing'], user: ['এলাকার মানুষের দেওয়া', 'Sent in by a local person'], admin: ['সাইটের পক্ষ থেকে যোগ করা', 'Added by this site'] };
export async function placePage(c, id) {
  const { t } = c, db = c.env.DB;
  const p = await db.prepare("SELECT * FROM places WHERE id = ? AND status = 'live'").bind(id).first();
  if (!p) return null;
  const [area, st] = await Promise.all([areaByPath(db, p.area_path), settings(db)]); c.settings = st;
  if (!area) return null;
  const pos = p.lat != null && !p.approx, where = [area, ...[...area.up].reverse()].map((a) => c.name(a)).join(', '), link = c.origin + c.u('/p/' + p.id);
  const row = (l, v) => v && h`<div><dt>${l}</dt><dd>${v}</dd></div>`;
  const body = h`<div class="wrap stack narrow">${crumbs(c, { up: [...area.up, area] })}<article class="card place big" ${pos ? h`data-lat="${p.lat}" data-lon="${p.lon}"` : ''} data-name="${c.name(p)}" data-url="${c.u('/p/' + p.id)}"><p class="tag">${icon(CATEGORIES[p.category]?.[2] || 'map-pin')}<span>${c.cat(p.category)}</span>${isFeatured(p) && h`<b class="badge">${t('ফিচার্ড', 'Featured')}</b>`}</p><h1>${c.name(p)}</h1>${p.name_en && c.lang === 'bn' && h`<p class="small" lang="en">${p.name_en}</p>`}
<dl class="facts">${row(t('ঠিকানা', 'Address'), h`${p.address_bn && h`${p.address_bn}<br>`}${where}`)}${row(t('ফোন', 'Phone'), p.phone && h`<a href="${tel(p.phone)}">${p.phone}</a>`)}${row(t('খোলা থাকে', 'Opening hours'), p.hours)}${row(t('আরও তথ্য', 'Details'), p.details && h`<span class="pre">${p.details}</span>`)}${row(t('ওয়েবসাইট', 'Website'), p.website && h`<a href="${p.website}" rel="noopener nofollow">${p.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a>`)}${row(t('তথ্যের উৎস', 'Source'), c.p(SRC[p.source] || SRC.admin))}</dl>
<p class="check ${p.verified_at ? 'ok' : ''}">${p.verified_at ? h`${icon('check')}${t(`${c.date(p.verified_at)} তারিখে যাচাই করা`, `Checked on ${c.date(p.verified_at)}`)}` : t('এই তথ্য আমরা এখনো ফোন করে যাচাই করিনি। যাওয়ার আগে জেনে নিন।', 'We have not checked this by phone yet. Please confirm before you travel.')}</p>
<div class="acts">${p.phone && h`<a class="btn" href="${tel(p.phone)}">${icon('phone')}${t('কল করুন', 'Call')}</a>`}${pos && h`<a class="btn line" href="${directions(p)}" rel="noopener" target="_blank">${icon('navigation')}${t('পথ দেখুন', 'Directions')}</a>`}<button class="btn line" type="button" data-share="${link}">${icon('share-2')}${t('শেয়ার', 'Share')}</button></div></article>
${pos ? h`<aside class="mapbox"><button class="btn line" type="button" data-map data-lat="${p.lat}" data-lon="${p.lon}" data-zoom="16">${icon('map')}${t('ম্যাপে দেখুন', 'Show on map')}</button><div id="map" hidden></div></aside>` : h`<p class="card">${t('এই জায়গার সঠিক অবস্থান এখনো যোগ হয়নি, তাই পথ দেখানো যাচ্ছে না। আপনি সেখানে থাকলে "ভুল জানান" থেকে অবস্থান দিন।', 'The exact position is not known yet, so directions are not shown. If you are there now, send the position using "Report a mistake".')}</p>`}
<p class="acts"><a class="btn line" href="${c.u('/fix')}?id=${p.id}">${icon('pencil')}${t('ভুল জানান', 'Report a mistake')}</a><a class="btn line" href="${c.u('/' + area.path)}">${t(`${full(c, area)}: সব সেবা`, `All services in ${full(c, area)}`)}</a></p></div>`;
  const ld = { '@context': 'https://schema.org', '@type': TYPE[p.category] || 'Place', name: c.name(p), url: link, address: { '@type': 'PostalAddress', streetAddress: p.address_bn || undefined, addressLocality: c.name(area), addressCountry: 'BD' }, telephone: p.phone || undefined, geo: pos ? { '@type': 'GeoCoordinates', latitude: p.lat, longitude: p.lon } : undefined };
  return page(c, layout(c, { title: `${c.name(p)}, ${c.name(area)}`, desc: t(`${p.name_bn}: ঠিকানা, ফোন নম্বর ও যাওয়ার পথ। ${where}।`, `${c.name(p)}: address, phone and directions. ${where}.`), body, ld }));
}

export async function searchPage(c) {
  const { t } = c, q = (c.url.searchParams.get('q') || '').slice(0, 80), r = await search(c.env.DB, q, 30);
  const body = h`<div class="wrap stack"><h1>${q ? t(`"${q}" খুঁজে যা পাওয়া গেল`, `Results for "${q}"`) : t('খুঁজুন', 'Search')}</h1>${searchBox(c, q)}
${r.areas.length > 0 && h`<section><h2>${t('এলাকা', 'Areas')}</h2><ul class="links card">${r.areas.map((a) => h`<li><a href="${c.u('/' + a.path)}">${full(c, a)}<span class="small">${sub(c, a)}</span></a></li>`)}</ul></section>`}
${r.places.length > 0 && h`<section><h2>${t('সেবা ও প্রতিষ্ঠান', 'Services')}</h2><div class="cards">${r.places.map((p) => card(c, p))}</div></section>`}
${!r.areas.length && !r.places.length && q && h`<div class="card empty"><h2>${t('এই নামে কিছু পাওয়া যায়নি', 'Nothing found with this name')}</h2><p>${t('বানান একটু বদলে দেখুন, অথবা ইউনিয়ন বা উপজেলার নাম লিখুন। গ্রামটি না থাকলে আপনি যোগ করতে পারেন।', 'Try another spelling, or search the union or upazila. If the village is missing, you can add it.')}</p><p><a class="btn" href="${c.u('/add')}?type=village">${t('গ্রাম যোগ করুন', 'Add a village')}</a></p></div>`}</div>`;
  return page(c, layout(c, { title: q ? t(`"${q}" খোঁজার ফল`, `Search: ${q}`) : t('খুঁজুন', 'Search'), body, noindex: true, alt: false }), { cache: 60 });
}
export const sub = (c, a) => [a.level > 2 && (c.lang === 'en' ? a.p_en : a.p_bn), a.level > 3 && (c.lang === 'en' ? a.g_en : a.g_bn)].filter(Boolean).join(', ');

export function field(c, f, value, prefix = 'f') {
  const id = `${prefix}-${f.k}`, l = h`<label for="${id}">${c.p(f.l)}${f.req ? h` <span class="req">${c.t('(লাগবে)', '(required)')}</span>` : ''}</label>`, req = f.req ? raw('required') : '', hint = f.h && h`<p class="small" id="${id}-h">${c.p(f.h)}</p>`;
  if (f.t === 'bool') return h`<div class="row tick"><input type="checkbox" id="${id}" name="${f.k}" value="1" ${req}><label for="${id}">${c.p(f.l)}</label></div>`;
  if (f.t === 'select') return h`<div class="row">${l}<select id="${id}" name="${f.k}" ${req}><option value="">${c.t('বেছে নিন', 'Choose')}</option>${f.o.map((o) => h`<option value="${o[0]}" ${o[0] === (value ?? f.d) ? raw('selected') : ''}>${c.lang === 'en' ? o[2] : o[1]}</option>`)}</select>${hint}</div>`;
  if (f.t === 'long') return h`<div class="row">${l}<textarea id="${id}" name="${f.k}" rows="4" maxlength="${f.max}" ${req}>${value}</textarea>${hint}</div>`;
  if (f.t === 'area') return h`<div class="row area">${l}<input id="${id}" name="area_text" type="text" autocomplete="off" maxlength="120" data-area value="${value?.label}" placeholder="${c.t('গ্রাম বা ইউনিয়নের নাম লিখে বেছে নিন', 'Type and choose a village or union')}" ${req}><input type="hidden" name="${f.k}" value="${value?.id}"><ul class="drop" hidden></ul></div>`;
  const type = { tel: 'tel', date: 'date', num: 'text', url: 'text' }[f.t] || 'text';
  return h`<div class="row">${l}<input id="${id}" name="${f.k}" type="${type}" ${f.t === 'num' ? raw('inputmode="decimal"') : ''} ${f.max ? h`maxlength="${f.max}"` : ''} value="${value ?? defaultOf(f)}" ${req}>${hint}</div>`;
}
const formShell = (c, kindName, inner, hasPos) => h`<form class="card form" method="post" action="/api/submit" data-form><input type="hidden" name="form" value="${kindName}"><input type="hidden" name="lang" value="${c.lang}"><input type="hidden" name="started" value="">
<div class="trap" aria-hidden="true"><label>Website<input name="homepage" tabindex="-1" autocomplete="off"></label></div>${inner}
${hasPos && h`<div class="row"><input type="hidden" name="lat"><input type="hidden" name="lon"><button type="button" class="btn line" data-here>${icon('locate')}${c.t('আমি এখন এখানেই আছি, অবস্থান দিন', 'I am here now, add this position')}</button><p class="small" data-here-msg role="status">${c.t('জায়গাটিতে থাকলেই শুধু চাপুন।', 'Only press this if you are at the place.')}</p></div>`}
<div class="row"><label for="f-sender">${c.t('আপনার নম্বর (প্রকাশ হবে না, দরকারে কথা বলব)', 'Your number (not published, only if we need to ask)')}</label><input id="f-sender" name="sender" type="tel" maxlength="20"></div>
<p class="err" data-err role="alert" hidden></p><button class="btn wide">${c.t('পাঠিয়ে দিন', 'Send')}</button><p class="small">${c.t('দেখে ঠিক থাকলে প্রকাশ করা হবে।', 'It is published after we check it.')} <a href="${c.u('/privacy')}">${c.t('আপনার তথ্য কীভাবে রাখি', 'How we handle your information')}</a></p></form>`;
const pos = (f) => f.k === 'lat' || f.k === 'lon';
const fromId = async (c) => {
  const id = Number(c.url.searchParams.get('area')); if (!id) return undefined;
  const a = await c.env.DB.prepare('SELECT a.id, a.name_bn, a.name_en, a.kind, p.name_bn p_bn, p.name_en p_en FROM areas a LEFT JOIN areas p ON p.id = a.parent_id WHERE a.id = ? AND a.level > 2').bind(id).first();
  return a ? { id: a.id, label: `${full(c, a)}, ${c.lang === 'en' ? a.p_en : a.p_bn}` } : undefined;
};
export async function addPage(c) {
  const { t } = c, type = FORMS[c.url.searchParams.get('type')] ? c.url.searchParams.get('type') : 'place', area = await fromId(c), fs = publicFields(type);
  const tabs = { place: ['সেবা', 'Service'], business: ['ব্যবসা', 'Business'], village: ['গ্রাম', 'Village'], price: ['বাজার দর', 'Price'], notice: ['নোটিশ', 'Notice'], donor: ['রক্তদাতা', 'Donor'] };
  const body = h`<div class="wrap stack narrow"><h1>${c.p(FORMS[type].title)}</h1><nav class="chips">${Object.entries(tabs).map(([k, l]) => h`<a class="chip" href="${c.u('/add')}?type=${k}${area ? '&area=' + area.id : ''}" ${k === type ? raw('aria-current="page"') : ''}>${c.p(l)}</a>`)}</nav>
${type === 'donor' && h`<p class="card">${t('আপনার নাম, গ্রুপ আর এলাকা সবাই দেখবে। নম্বর দেখতে হলে আলাদা বাটনে চাপতে হয়। যেকোনো সময় সরাতে বলতে পারেন।', 'Everyone can see your name, group and area. Your number shows only after someone taps a button. You can ask us to remove it any time.')}</p>`}
${formShell(c, type, fs.filter((f) => !pos(f)).map((f) => field(c, f, f.t === 'area' ? area : undefined)), fs.some(pos))}</div>`;
  return page(c, layout(c, { title: c.p(FORMS[type].title), desc: t('হাসপাতাল, স্কুল, দোকান, বাজার দর, নোটিশ বা রক্তদাতার তথ্য ফ্রি যোগ করুন।', 'Add services, shops, prices, notices or donors for free.'), body }), { cache: 60 });
}
export async function fixPage(c) {
  const { t } = c, id = Number(c.url.searchParams.get('id')), p = id && (await c.env.DB.prepare("SELECT id, name_bn, name_en, phone, address_bn FROM places WHERE id = ? AND status = 'live'").bind(id).first());
  if (!p) return null;
  const body = h`<div class="wrap stack narrow"><h1>${t('ভুল জানান', 'Report a mistake')}</h1><p>${c.name(p)}${p.phone && h`, ${p.phone}`}</p>${formShell(c, 'correction', h`<input type="hidden" name="place_id" value="${p.id}">${CORRECTION.filter((f) => !pos(f)).map((f) => field(c, f))}`, true)}</div>`;
  return page(c, layout(c, { title: t('ভুল জানান', 'Report a mistake'), body, noindex: true }), { cache: 0 });
}
export function takedownPage(c) {
  const { t } = c;
  const body = h`<div class="wrap stack narrow"><h1>${t('তথ্য সরানোর আবেদন', 'Request removal')}</h1><p>${t('আপনার নাম, নম্বর, ব্যবসা বা কপিরাইটের কিছু এখানে থাকলে এবং সরাতে চাইলে লিখুন। কারণ ঠিক থাকলে আমরা সরিয়ে দেব।', 'If something here is your personal information, business or copyright and you want it removed, write to us. If the request is valid we will remove it.')}</p>${formShell(c, 'takedown', TAKEDOWN.map((f) => field(c, f)))}</div>`;
  return page(c, layout(c, { title: t('তথ্য সরানোর আবেদন', 'Request removal'), desc: t('ব্যক্তিগত তথ্য বা কপিরাইটের কিছু সরানোর ফর্ম।', 'Form to remove personal or copyrighted information.'), body }), { cache: 60 });
}
export function sentPage(c, errors) {
  const { t } = c;
  const body = h`<div class="wrap stack narrow">${errors ? h`<h1>${t('পাঠানো যায়নি', 'Not sent')}</h1><ul>${errors.map((e) => h`<li>${c.p(e)}</li>`)}</ul><p>${t('ব্রাউজারের ব্যাক বাটনে চাপ দিয়ে ঠিক করে আবার পাঠান।', 'Go back, fix it and send again.')}</p>` : h`<h1>${t('ধন্যবাদ, আমরা পেয়েছি', 'Thank you, we have it')}</h1><p>${t('তথ্যটি দেখে ঠিক থাকলে প্রকাশ করা হবে।', 'We will check it and publish it if it is right.')}</p><p class="acts"><a class="btn" href="${c.u('/add')}">${t('আরও যোগ করুন', 'Add more')}</a><a class="btn line" href="${c.u('/')}">${t('প্রথম পাতা', 'Home')}</a></p>`}</div>`;
  return page(c, layout(c, { title: errors ? t('পাঠানো যায়নি', 'Not sent') : t('ধন্যবাদ', 'Thank you'), body, noindex: true, alt: false }), { status: errors ? 400 : 200, cache: 0 });
}
export async function businessPage(c) {
  const { t } = c, s = (c.settings = await settings(c.env.DB)), taka = (v) => (Number(v) > 0 ? t(`মাসে ${c.n(v)} টাকা`, `${v} Taka a month`) : t('দাম জানতে যোগাযোগ করুন', 'Contact us for the price'));
  const pay = [s.bkash_number && ['bKash', s.bkash_number], s.nagad_number && ['Nagad', s.nagad_number]].filter(Boolean);
  const body = h`<div class="wrap stack"><h1>${t('গ্রামের মানুষ আপনার দোকান খুঁজে পাক', 'Let local people find your shop')}</h1><div class="cards">
<div class="card plan"><h2>${t('সাধারণ লিস্টিং', 'Free listing')}</h2><p class="price">${t('ফ্রি', 'Free')}</p><p>${t('নাম, ঠিকানা, ফোন, খোলার সময় ও ম্যাপে অবস্থান।', 'Name, address, phone, hours and map position.')}</p><p><a class="btn wide" href="${c.u('/add')}?type=business">${t('ব্যবসা যোগ করুন', 'Add your business')}</a></p></div>
<div class="card plan featured"><h2>${t('ফিচার্ড পিন', 'Featured pin')}</h2><p class="price">${taka(s.price_featured)}</p><p>${t('নিজের ধরনের তালিকায় সবার ওপরে, আর ম্যাপে আলাদা রঙের পিন। "ফিচার্ড" লেখা থাকবে।', 'Top of your category, with a different map pin. Clearly marked as featured.')}</p></div>
<div class="card plan featured"><h2>${t('স্পনসর বিজ্ঞাপন', 'Sponsor slot')}</h2><p class="price">${taka(s.price_sponsor)}</p><p>${t('আপনার বেছে নেওয়া ইউনিয়ন, উপজেলা বা জেলার পেজে ছোট বিজ্ঞাপন। "বিজ্ঞাপন" লেখা থাকবে।', 'A small ad on the union, upazila or district you choose. Clearly marked as sponsored.')}</p></div></div>
<section><h2>${t('কীভাবে নেবেন', 'How it works')}</h2><ol class="steps"><li>${t('আগে ফ্রি লিস্টিং করুন।', 'Add the free listing first.')}</li><li>${pay.length ? h`${t('এই নম্বরে টাকা পাঠান', 'Send the payment to')}: ${pay.map(([m, n], i) => h`${i ? ', ' : ''}<b>${m} ${n}</b>`)}` : t('আমাদের সঙ্গে যোগাযোগ করে পেমেন্ট নম্বর নিন।', 'Contact us for the payment number.')}</li><li>${t('ট্রানজেকশন আইডি আর ব্যবসার নাম আমাদের জানান। মিলিয়ে দেখে চালু করে দেব।', 'Tell us the TrxID and business name. We check it and switch it on.')}</li></ol>${contact(c)}</section>
<p class="small">${t('টাকা দিলে সরকারি সেবা বা হাসপাতালের তথ্য বদলানো যায় না।', 'Payment never changes public service information.')}</p></div>`;
  return page(c, layout(c, { title: t('ব্যবসার ফ্রি লিস্টিং ও বিজ্ঞাপন', 'Free business listing and ads'), desc: t('গ্রামের দোকান ও ব্যবসা ফ্রি যোগ করুন। চাইলে ফিচার্ড পিন বা বিজ্ঞাপন নিন।', 'List a local business for free, with optional featured pin or sponsor slot.'), body }));
}
const contact = (c) => (c.settings.contact_phone || c.settings.contact_email) && h`<p>${c.t('যোগাযোগ', 'Contact')}: ${c.settings.contact_phone && h`<a href="${tel(c.settings.contact_phone)}">${c.settings.contact_phone}</a>`} ${c.settings.contact_email && h`<a href="mailto:${c.settings.contact_email}">${c.settings.contact_email}</a>`}</p>`;
export async function aboutPage(c) {
  const { t } = c; c.settings = await settings(c.env.DB);
  const src = [['OpenStreetMap contributors', 'https://www.openstreetmap.org/copyright', 'ODbL 1.0', t('ম্যাপ, কিছু স্টেশন, বাসস্টপ, স্কুল ও এটিএম', 'Map tiles, some stations, bus stops, schools and ATMs')], ['Overture Maps Foundation', 'https://docs.overturemaps.org/attribution/', 'CDLA-Permissive 2.0', t('হাসপাতাল, ফার্মেসি, স্কুল, ব্যাংক ও অফিস', 'Hospitals, pharmacies, schools, banks and offices')], ['BBS / UN OCHA (COD-AB)', 'https://data.humdata.org/dataset/cod-ab-bgd', 'CC BY-IGO', t('জেলা, উপজেলা ও ইউনিয়নের কোড ও অবস্থান', 'District, upazila and union codes and positions')], ['nuhil/bangladesh-geocode', 'https://github.com/nuhil/bangladesh-geocode', 'MIT', t('এলাকার বাংলা ও ইংরেজি নাম', 'Area names in Bangla and English')], ['GeoNames', 'https://www.geonames.org', 'CC BY 4.0', t('পোস্টকোড', 'Postcodes')], [t('ইউনিয়ন পরিষদের ওয়েবসাইট', 'Union parishad websites'), 'https://sadar.feni.gov.bd', t('সরকারি প্রকাশ্য তথ্য', 'Public government information'), t('ফেনী সদরের গ্রামের নাম', 'Village names in Feni Sadar')]];
  const body = h`<div class="wrap stack narrow"><h1>${t('তথ্য কোথা থেকে আসে', 'Where the information comes from')}</h1><p>${t('আমরা শুধু খোলা তথ্য আর এলাকার মানুষের দেওয়া তথ্য ব্যবহার করি। Google Maps বা অন্য সাইট থেকে কপি করি না।', 'We only use open data and information sent by local people. We do not copy from Google Maps or other websites.')}</p>
<div class="card table"><table><thead><tr><th>${t('উৎস', 'Source')}</th><th>${t('কী নেওয়া হয়েছে', 'What we use')}</th><th>${t('লাইসেন্স', 'Licence')}</th></tr></thead><tbody>${src.map((s) => h`<tr><td><a href="${s[1]}" rel="noopener">${s[0]}</a></td><td>${s[3]}</td><td>${s[2]}</td></tr>`)}</tbody></table></div>
<h2>${t('তথ্য কতটা ঠিক', 'How accurate it is')}</h2><p>${t('খোলা তথ্যে ভুল থাকতে পারে। যেগুলো আমরা ফোন করে মিলিয়েছি, সেগুলোতে "যাচাই করা" লেখা থাকে। বাকিগুলো যাওয়ার আগে জেনে নিন।', 'Open data can be wrong. Entries we confirmed by phone are marked "Checked". Please confirm the rest before you travel.')}</p>
<h2>${t('ওপেনস্ট্রিটম্যাপের তথ্য', 'OpenStreetMap data')}</h2><p>${t('ওপেনস্ট্রিটম্যাপ থেকে নেওয়া তথ্য ODbL লাইসেন্সে আছে। যে কেউ সেই অংশ একই লাইসেন্সে ব্যবহার করতে পারেন:', 'The part taken from OpenStreetMap is under the ODbL. Anyone may reuse that part under the same licence:')} <a href="/osm-data.json">osm-data.json</a></p>${contact(c)}<p><a href="${c.u('/takedown')}">${t('কোনো তথ্য সরাতে চান?', 'Want something removed?')}</a></p></div>`;
  return page(c, layout(c, { title: t('তথ্যের উৎস', 'Data sources'), desc: t('এই সাইটের তথ্য কোথা থেকে আসে এবং কোন লাইসেন্সে।', 'Where the data comes from and under which licence.'), body }));
}
export async function privacyPage(c) {
  const { t } = c; c.settings = await settings(c.env.DB);
  const li = [
    ['আপনার অবস্থান আমরা জমা রাখি না। কাছের ইউনিয়ন খুঁজতে মোটামুটি অবস্থান একবার পাঠানো হয়, এরপর মুছে যায়।', 'We do not store your location. A rounded position is sent once to find the nearest union and is then discarded.'],
    ['ফর্মে আপনি যা লেখেন তা সাইটের মালিক দেখেন। আপনার নিজের নম্বর প্রকাশ হয় না, রক্তদাতার ফর্ম আর ব্যবসার নম্বর ছাড়া।', 'The site owner reads what you send. Your own number is not published, except a donor number or a business number you submit for publishing.'],
    ['রক্তদাতার নম্বর দেখতে আলাদা বাটনে চাপতে হয়, আর দিনে কতবার দেখা যাবে তার সীমা আছে।', 'Donor numbers need an extra tap and there is a daily limit.'],
    ['বিজ্ঞাপন কোম্পানির ট্র্যাকিং কুকি নেই। কম ডেটার পছন্দ শুধু আপনার ফোনে থাকে।', 'There are no advertising trackers. The low data setting stays on your phone.'],
    ['ম্যাপ খুললে ছবিগুলো OpenStreetMap-এর সার্ভার থেকে আসে, তারা আপনার আইপি ঠিকানা দেখতে পায়।', 'When you open the map, images load from OpenStreetMap servers, which can see your IP address.'],
  ];
  const body = h`<div class="wrap stack narrow"><h1>${t('আপনার তথ্য কীভাবে রাখি', 'How we handle your information')}</h1><ul class="steps">${li.map((x) => h`<li>${c.p(x)}</li>`)}</ul><p><a class="btn line" href="${c.u('/takedown')}">${t('আমার তথ্য সরাতে চাই', 'Remove my information')}</a></p>${contact(c)}</div>`;
  return page(c, layout(c, { title: t('গোপনীয়তা', 'Privacy'), desc: t('আমরা কী তথ্য রাখি আর কী রাখি না।', 'What we store and what we do not.'), body }));
}
export function offlinePage(c) {
  return page(c, layout(c, { title: c.t('ইন্টারনেট নেই', 'Offline'), noindex: true, body: h`<div class="wrap stack narrow"><h1>${c.t('ইন্টারনেট নেই', 'You are offline')}</h1><p>${c.t('এই পাতা আগে খোলা হয়নি, তাই এখন দেখানো যাচ্ছে না। জরুরি নম্বরে ফোন করতে ইন্টারনেট লাগে না।', 'This page was not opened before, so it cannot be shown now. You can still call the emergency numbers.')}</p>${hotlines(c)}</div>` }));
}
export function lostPage(c) {
  return page(c, layout(c, { title: c.t('পাতাটি পাওয়া যায়নি', 'Page not found'), noindex: true, alt: false, body: h`<div class="wrap stack narrow"><h1>${c.t('পাতাটি পাওয়া যায়নি', 'Page not found')}</h1><p>${c.t('লিংক ভুল হতে পারে, বা তথ্যটি সরানো হয়েছে। গ্রামের নাম লিখে খুঁজুন।', 'The link may be wrong or the information was removed. Try searching.')}</p>${searchBox(c)}</div>` }), { status: 404 });
}
