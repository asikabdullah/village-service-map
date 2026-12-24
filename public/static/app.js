const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const bn = document.body.dataset.lang !== 'en', t = (a, b) => (bn ? a : b), lang = bn ? 'bn' : 'en';
const num = (s) => (bn ? String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]) : String(s));
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const lite = () => document.documentElement.classList.contains('lite');
function toast(m) { $('.toast')?.remove(); const x = el('p', { className: 'toast', textContent: m, role: 'status' }); document.body.append(x); setTimeout(() => x.remove(), 4000); }

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
const net = () => { $('#offline').hidden = navigator.onLine; }; addEventListener('online', net); addEventListener('offline', net); net();

const box = $('#lite');
box.checked = lite();
box.onchange = () => { try { localStorage.setItem('lite', box.checked ? '1' : '0'); } catch {} document.documentElement.classList.toggle('lite', box.checked); toast(box.checked ? t('কম ডেটা চালু। ম্যাপ নিজে থেকে খুলবে না।', 'Low data mode is on. Maps will not open by themselves.') : t('কম ডেটা বন্ধ', 'Low data mode is off')); };

// Typing suggestions, for the search box and the area field in forms
function suggest(input, list, onlyArea, pick) {
  let timer, seq = 0, sel = -1;
  list.id ||= 'drop-' + Math.random().toString(36).slice(2);
  input.setAttribute('role', 'combobox'); input.setAttribute('aria-controls', list.id); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-autocomplete', 'list'); list.setAttribute('role', 'listbox');
  const close = () => { list.hidden = true; sel = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const mark = (i) => { const o = $$('[role=option]', list); if (!o.length) return; sel = (i + o.length) % o.length; o.forEach((x, k) => x.setAttribute('aria-selected', k === sel)); input.setAttribute('aria-activedescendant', o[sel].id); o[sel].scrollIntoView({ block: 'nearest' }); };
  input.addEventListener('input', () => {
    clearTimeout(timer); const q = input.value.trim(), my = ++seq;
    if (q.length < 2) return close();
    timer = setTimeout(async () => {
      let d; try { d = await (await fetch(`/api/suggest?lang=${lang}&q=${encodeURIComponent(q)}${onlyArea ? '&only=area' : ''}`)).json(); } catch { return; }
      if (my !== seq || !d.areas) return;
      const kind = { district: t('জেলা', 'District'), upazila: t('উপজেলা', 'Upazila'), union: t('ইউনিয়ন', 'Union'), pourashava: t('পৌরসভা', 'Municipality'), village: t('গ্রাম', 'Village') };
      const items = [...d.areas.filter((a) => !onlyArea || a.level > 2).map((a) => ({ ...a, sub: [kind[a.kind], a.sub].filter(Boolean).join(', ') })), ...(onlyArea ? [] : d.places)];
      list.replaceChildren(...items.map((a, i) => { const o = pick ? el('button', { type: 'button' }) : el('a', { href: a.url }); o.id = `${list.id}-${i}`; o.setAttribute('role', 'option'); o.setAttribute('aria-selected', 'false'); o.tabIndex = -1; o.append(a.name, el('small', { textContent: a.sub })); if (pick) o.onclick = () => { pick(a); close(); }; return el('li', { role: 'none' }, o); }));
      if (!items.length) return close();
      list.hidden = false; sel = -1; input.setAttribute('aria-expanded', 'true');
    }, 200);
  });
  input.addEventListener('keydown', (e) => {
    if (list.hidden) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); mark(sel + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); mark(sel - 1); }
    else if (e.key === 'Escape') close(); else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); $$('[role=option]', list)[sel].click(); }
  });
  document.addEventListener('click', (e) => { if (!list.contains(e.target) && e.target !== input) close(); });
}
$$('[data-suggest]').forEach((i) => suggest(i, $('.drop', i.form), false));
$$('[data-area]').forEach((i) => { const hid = i.nextElementSibling; i.addEventListener('input', () => { hid.value = ''; }); suggest(i, $('.drop', i.parentNode), true, (a) => { i.value = `${a.name}, ${a.sub}`; hid.value = a.id; }); });

const where = () => new Promise((ok, no) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => ok(p.coords), no, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }) : no()));
const noPos = t('অবস্থান পাওয়া যায়নি। ফোনের লোকেশন চালু আছে কি না দেখুন।', 'Could not get your position. Check that location is switched on.');
const remember = (c) => { try { sessionStorage.setItem('pos', JSON.stringify([c.latitude, c.longitude])); } catch {} };
$('[data-locate]')?.addEventListener('click', async (e) => {
  const b = e.currentTarget, m = $('[data-locate-msg]'), ul = $('[data-near]'); b.disabled = true; m.textContent = t('আপনার অবস্থান খোঁজা হচ্ছে…', 'Finding your position…');
  try {
    const c = await where().catch(() => { throw new Error(noPos); }); remember(c);
    const d = await (await fetch(`/api/nearest?lang=${lang}&lat=${c.latitude.toFixed(3)}&lon=${c.longitude.toFixed(3)}`)).json();
    m.textContent = d.areas.length ? t('আপনার কাছের ইউনিয়ন। নিজেরটি বেছে নিন।', 'Unions near you. Choose yours.') : t('কাছে কোনো ইউনিয়ন পাওয়া যায়নি। নাম লিখে খুঁজুন।', 'No union found nearby. Search by name.');
    ul.replaceChildren(...d.areas.map((a) => el('li', {}, el('a', { href: a.url }, a.name, el('small', { textContent: a.sub }))))); ul.hidden = !d.areas.length;
  } catch (x) { m.textContent = x.message === noPos ? noPos : t('ইন্টারনেট সমস্যা। আবার চেষ্টা করুন।', 'Network problem. Please try again.'); }
  b.disabled = false;
});

// If the visitor already shared a position, distances are measured from them. The position never leaves the phone here.
let me; try { me = JSON.parse(sessionStorage.getItem('pos')); } catch {}
if (me) for (const grid of $$('[data-sort], .big')) {
  const cards = grid.matches('.place') ? [grid] : $$('.place', grid);
  for (const c of cards) if (c.dataset.lat) { const r = Math.PI / 180, la = +c.dataset.lat, lo = +c.dataset.lon, d = Math.hypot((la - me[0]) * r, (lo - me[1]) * r * Math.cos(la * r)) * 6371; c.d = d; const k = $('.km', c); if (k && d < 200) k.textContent = t(`আপনার থেকে ${num(d.toFixed(1))} কিমি`, `${d.toFixed(1)} km from you`); }
  if (cards.length > 1 && cards.some((c) => c.d < 100)) grid.append(...cards.sort((a, b) => b.classList.contains('featured') - a.classList.contains('featured') || (a.d ?? 1e9) - (b.d ?? 1e9)));
}

// The map (150 KB plus tiles) loads only when asked for, or on wide screens outside low data mode.
let leaflet;
const loadLeaflet = () => (leaflet ||= new Promise((ok, no) => { const v = document.body.dataset.v; document.head.append(el('link', { rel: 'stylesheet', href: `/static/leaflet/leaflet.css?v=${v}` }), el('script', { src: `/static/leaflet/leaflet.js?v=${v}`, onload: ok, onerror: () => { leaflet = null; no(); } })); }));
async function openMap(b) {
  const m = $('#map'); if (!m.hidden && m._done) { m.hidden = true; m._done = false; m._map.remove(); label(b, t('ম্যাপে দেখুন', 'Show on map')); return; }
  b.disabled = true;
  try {
    await loadLeaflet(); m.hidden = false; m._done = true;
    const map = (m._map = L.map(m, { scrollWheelZoom: false })), pts = [], { tiles, tilesCredit } = document.body.dataset, link = tiles.includes('openstreetmap.org');
    L.tileLayer(tiles, { maxZoom: 19, attribution: link ? '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://www.openstreetmap.org/fixthemap">' + (document.documentElement.lang === 'en' ? 'Fix the map' : 'ম্যাপে ভুল?') + '</a>' : tilesCredit }).addTo(map);
    for (const c of $$('.place[data-lat]').reverse()) {
      const f = c.classList.contains('featured'), p = [+c.dataset.lat, +c.dataset.lon]; pts.push(p);
      L.circleMarker(p, { radius: f ? 11 : 8, color: '#fff', weight: 2, fillColor: f ? '#D97706' : '#14532D', fillOpacity: 1 }).addTo(map).bindPopup(() => el('a', { href: c.dataset.url, textContent: c.dataset.name }));
    }
    if (me) L.circleMarker(me, { radius: 7, color: '#1F2937', weight: 3, fillColor: '#fff', fillOpacity: 1 }).addTo(map).bindPopup(t('আপনি এখানে', 'You are here'));
    const home = b.dataset.lat ? [+b.dataset.lat, +b.dataset.lon] : pts[0];
    // Fit the closest pins, so one far-away office does not zoom the whole village out of view
    const close = home ? pts.map((p) => [Math.hypot(p[0] - home[0], p[1] - home[1]), p]).sort((x, y) => x[0] - y[0]).slice(0, 15).map((x) => x[1]) : pts;
    if (b.dataset.zoom || pts.length < 2) map.setView(home || pts[0], +(b.dataset.zoom || 14)); else map.fitBounds([home, ...close], { padding: [24, 24], maxZoom: 16 });
    label(b, t('ম্যাপ বন্ধ করুন', 'Hide map'));
  } catch { toast(t('ম্যাপ খোলা যায়নি। ইন্টারনেট দেখুন।', 'The map could not load. Check your connection.')); }
  b.disabled = false;
}
const label = (b, s) => { b.lastChild.textContent = s; };
const mb = $('[data-map]');
if (mb) { mb.addEventListener('click', () => openMap(mb)); if (matchMedia('(min-width:1024px)').matches && !lite() && navigator.onLine && !mb.closest('[hidden]')) openMap(mb); }

$('.tomap')?.addEventListener('click', (e) => { e.preventDefault(); if ($('#map').hidden) openMap(mb); $('#mapbox').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); });

$$('[data-donor]').forEach((f) => f.addEventListener('submit', async (e) => {
  e.preventDefault(); const b = $('button', f); b.disabled = true;
  try { const r = await fetch(f.action, { method: 'POST', headers: { accept: 'application/json' } }), d = await r.json(); if (d.phone) f.replaceWith(el('a', { className: 'btn', href: 'tel:' + d.phone, textContent: d.phone })); else toast(d.error === 'limit' ? t('আজ অনেক নম্বর দেখেছেন। জরুরি হলে ৯৯৯ নম্বরে ফোন করুন।', 'Daily limit reached. In an emergency call 999.') : t('নম্বরটি আর নেই', 'This number is no longer listed')); }
  catch { toast(t('ইন্টারনেট সমস্যা। আবার চেষ্টা করুন।', 'Network problem. Please try again.')); }
  b.disabled = false;
}));
$$('[data-share]').forEach((b) => b.addEventListener('click', async () => { const url = b.dataset.share; try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); toast(t('লিংক কপি হয়েছে', 'Link copied')); } } catch {} }));

$$('[data-form]').forEach((f) => {
  f.started.value = Date.now();
  $('[data-here]', f)?.addEventListener('click', async (e) => { const b = e.currentTarget, m = $('[data-here-msg]', f); b.disabled = true; m.textContent = t('অবস্থান খোঁজা হচ্ছে…', 'Finding your position…'); try { const c = await where(); f.lat.value = c.latitude.toFixed(5); f.lon.value = c.longitude.toFixed(5); m.textContent = t(`অবস্থান যোগ হয়েছে (${num(Math.round(c.accuracy))} মিটারের মধ্যে)`, `Position added (within ${Math.round(c.accuracy)} m)`); } catch { m.textContent = noPos; } b.disabled = false; });
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); const b = $('.btn.wide', f), err = $('[data-err]', f); b.disabled = true; err.hidden = true;
    try {
      const r = await fetch('/api/submit', { method: 'POST', headers: { accept: 'application/json' }, body: new URLSearchParams(new FormData(f)) }), d = await r.json();
      if (d.ok) { const h = el('h2', { textContent: t('ধন্যবাদ, আমরা পেয়েছি', 'Thank you, we have it'), tabIndex: -1 }); f.replaceWith(el('div', { className: 'card', role: 'status' }, h, el('p', { textContent: t('তথ্যটি দেখে ঠিক থাকলে প্রকাশ করা হবে।', 'We will check it and publish it if it is right.') }))); h.focus(); return; }
      err.textContent = (d.errors || [t('পাঠানো যায়নি। আবার চেষ্টা করুন।', 'Could not send. Please try again.')]).join('\n'); err.style.whiteSpace = 'pre-line';
    } catch { err.textContent = t('ইন্টারনেট নেই বা দুর্বল। আপনার লেখা এখানেই আছে, একটু পর আবার পাঠান।', 'No connection. Your text is still here, please send again shortly.'); }
    err.hidden = false; b.disabled = false; err.scrollIntoView({ block: 'center' });
  });
});
