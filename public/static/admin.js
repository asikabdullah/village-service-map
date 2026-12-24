import { TABLES, SETTINGS, FORMS, CORRECTION, CATEGORIES, defaultOf, dayBD } from './schema.js';
const app = globalThis.document?.getElementById('app'), $ = (s, r = app) => r.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v); e.append(...kids.flat().filter((x) => x != null && x !== false)); return e; };
const btn = (text, onclick, cls = 'line') => el('button', { type: 'button', className: 'btn ' + cls, textContent: text, onclick });
function toast(m) { document.querySelector('.toast')?.remove(); const x = el('p', { className: 'toast', role: 'status', textContent: m }); (document.querySelector('dialog[open]') || document.body).append(x); setTimeout(() => x.remove(), 5000); }
async function api(path, method = 'GET', body) {
  const r = await fetch('/api/admin/' + path, { method, headers: body || method !== 'GET' ? { 'content-type': 'application/json' } : {}, body: method === 'GET' ? undefined : JSON.stringify(body || {}) });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && d.error === 'login') { login(); throw new Error('লগইন করুন'); }
  if (!r.ok) throw Object.assign(new Error(d.message || 'কাজটি হয়নি। আবার চেষ্টা করুন।'), { code: d.error });
  return d;
}
const guard = (fn) => async (e) => { const b = e?.currentTarget; if (b?.tagName === 'BUTTON') b.disabled = true; try { await fn(e); } catch (x) { toast(x.message); } if (b?.tagName === 'BUTTON') b.disabled = false; };

function login(msg) {
  const f = el('form', { className: 'card form' }, el('h1', { textContent: 'অ্যাডমিন লগইন' }), el('div', { className: 'row' }, el('label', { htmlFor: 'pw', textContent: 'পাসওয়ার্ড' }), el('input', { id: 'pw', type: 'password', autocomplete: 'current-password', required: true })), el('p', { className: 'err', hidden: !msg, textContent: msg || '' }), el('button', { className: 'btn wide', textContent: 'ঢুকুন' }));
  f.onsubmit = async (e) => { e.preventDefault(); const b = $('.btn', f), x = $('.err', f); b.disabled = true; try { await api('login', 'POST', { password: $('#pw', f).value }); start(); } catch (err) { x.textContent = err.message; x.hidden = false; } b.disabled = false; };
  app.replaceChildren(el('main', { className: 'wrap narrow stack' }, f));
}
const TABS = { inbox: 'নতুন জমা', places: 'সেবা ও ব্যবসা', areas: 'গ্রাম', notices: 'নোটিশ', prices: 'বাজার দর', donors: 'রক্তদাতা', sponsors: 'বিজ্ঞাপন', payments: 'পেমেন্ট', osm: 'OSM থেকে আনুন', data: 'ব্যাকআপ', settings: 'সেটিংস' };
let main;
async function start() {
  let s; try { s = await api('stats'); } catch (e) { if (e.code === 'setup') app.replaceChildren(el('main', { className: 'wrap narrow stack' }, el('div', { className: 'card' }, el('h1', { textContent: 'সেটআপ বাকি আছে' }), el('p', { textContent: e.message })))); return; }
  main = el('main', { className: 'wrap stack' });
  app.replaceChildren(el('header', { className: 'top' }, el('div', { className: 'wrap bar' }, el('a', { className: 'logo', href: '/', textContent: 'সাইট দেখুন' }), btn('লগআউট', guard(async () => { await api('logout', 'POST'); login(); }), ''))),
    el('div', { className: 'tabs' }, el('nav', { className: 'chips' }, Object.entries(TABS).map(([k, v]) => el('button', { type: 'button', className: 'chip', 'data-tab': k, textContent: v, onclick: () => { location.hash = k; } })))), main);
  open(location.hash.slice(1));
}
globalThis.window?.addEventListener('hashchange', () => main && open(location.hash.slice(1)));
const open = guard(async (key) => {
  const k = TABS[key] ? key : 'inbox';
  app.querySelectorAll('[data-tab]').forEach((b) => (b.dataset.tab === k ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  main.replaceChildren(el('h1', { textContent: TABS[k] }));
  await (k === 'inbox' ? inbox() : k === 'osm' ? osm() : k === 'data' ? data() : k === 'settings' ? settingsTab() : tableTab(k));
});

// ---- fields
function input(f, value) {
  const id = 'a-' + f.k + '-' + Math.random().toString(36).slice(2, 7), v = value ?? defaultOf(f);
  if (f.t === 'bool') return el('div', { className: 'row tick' }, el('input', { type: 'checkbox', id, name: f.k, checked: !!Number(v) }), el('label', { htmlFor: id, textContent: f.l[0] }));
  const lab = el('label', { htmlFor: id, textContent: f.l[0] + (f.req ? ' *' : '') }), hint = f.h && el('p', { className: 'small', textContent: f.h[0] });
  if (f.t === 'select') return el('div', { className: 'row' }, lab, el('select', { id, name: f.k, required: !!f.req }, el('option', { value: '', textContent: 'বেছে নিন' }), f.o.map((o) => el('option', { value: o[0], textContent: o[1], selected: o[0] === v }))), hint);
  if (f.t === 'long') return el('div', { className: 'row' }, lab, el('textarea', { id, name: f.k, rows: 3, value: v ?? '', maxLength: f.max }), hint);
  if (f.t === 'area') return areaInput(f, id, lab, value);
  return el('div', { className: 'row' }, lab, el('input', { id, name: f.k, type: { tel: 'tel', date: 'date' }[f.t] || 'text', value: v ?? '', required: !!f.req, ...(f.max ? { maxLength: f.max } : {}) }), hint);
}
function areaInput(f, id, lab, value) {
  const hid = el('input', { type: 'hidden', name: f.k, value: value?.id ?? '' }), text = el('input', { id, type: 'text', value: value?.label || '', placeholder: 'নাম লিখে তালিকা থেকে বেছে নিন', autocomplete: 'off' }), list = el('ul', { className: 'drop', hidden: true }); let timer;
  text.oninput = () => { hid.value = ''; clearTimeout(timer); const q = text.value.trim(); if (q.length < 2) { list.hidden = true; return; } timer = setTimeout(async () => { const d = await (await fetch('/api/suggest?only=area&q=' + encodeURIComponent(q))).json(); list.replaceChildren(...d.areas.map((a) => el('li', {}, el('button', { type: 'button', onclick: () => { hid.value = a.id; hid.dataset.path = a.url.slice(1); text.value = a.name + (a.sub ? ', ' + a.sub : ''); list.hidden = true; } }, a.name, el('small', { textContent: (TABLES.areas.fields[2].o.find((o) => o[0] === a.kind)?.[1] || { district: 'জেলা', upazila: 'উপজেলা' }[a.kind] || '') + (a.sub ? ', ' + a.sub : '') }))))); list.hidden = !d.areas.length; }, 200); };
  text.onblur = () => setTimeout(() => { list.hidden = true; }, 200);
  return el('div', { className: 'row' }, lab, text, hid, list);
}
const read = (form, fields) => Object.fromEntries(fields.map((f) => { const i = form.elements[f.k]; return [f.k, !i ? '' : f.t === 'bool' ? (i.checked ? '1' : '') : i.value]; }));
function dialog(title, fields, row, save, extra = []) {
  const areaKey = fields.find((f) => f.t === 'area')?.k, err = el('p', { className: 'err', hidden: true, role: 'alert' });
  const f = el('form', { className: 'card form' }, el('h2', { textContent: title }), el('div', { className: 'two' }, fields.map((x) => input(x, x.k === areaKey ? row[x.k] && { id: row[x.k], label: row.area_name } : row[x.k]))), err, el('div', { className: 'dlg' }, el('button', { className: 'btn', textContent: 'সেভ করুন' }), btn('বাদ দিন', () => d.close()), extra));
  const d = el('dialog', {}, f); d.addEventListener('close', () => d.remove());
  f.noValidate = true;
  f.onsubmit = async (e) => { e.preventDefault(); const b = $('.btn', f); b.disabled = true; err.hidden = true; try { await save(read(f, fields)); d.close(); } catch (x) { err.textContent = x.message; err.hidden = false; err.scrollIntoView({ block: 'nearest' }); } b.disabled = false; };
  document.body.append(d); d.showModal(); return d;
}
// ---- tables
const show = (table, k, v) => { const f = TABLES[table].fields.find((x) => x.k === k); if (f?.t === 'select') return f.o.find((o) => o[0] === v)?.[1] || v; if (k === 'area_path' || k === 'path') return String(v).split('/').slice(1).join(' / ') || v; return v ?? ''; };
async function tableTab(table) {
  const T = TABLES[table]; let page = 0; const box = el('div', { className: 'card table' }), pager = el('div', { className: 'tools' });
  const q = el('input', { type: 'search', placeholder: 'খুঁজুন', 'aria-label': 'খুঁজুন' }), cat = table === 'places' && el('select', { 'aria-label': 'ধরন' }, el('option', { value: '', textContent: 'সব ধরন' }), Object.entries(CATEGORIES).map(([k, v]) => el('option', { value: k, textContent: v[0] })));
  const un = table === 'places' && el('label', { className: 'tick row' }, el('input', { type: 'checkbox' }), 'শুধু যাচাই বাকি');
  const load = guard(async () => {
    const d = await api(`${table}?page=${page}&q=${encodeURIComponent(q.value)}${cat && cat.value ? '&category=' + cat.value : ''}${un && un.firstChild.checked ? '&check=1' : ''}`), F = ['id', ...T.list], lab = (k) => TABLES[table].fields.find((f) => f.k === k)?.l[0] || { id: 'আইডি', area_path: 'এলাকা', path: 'লিংক', source: 'উৎস' }[k] || k;
    box.replaceChildren(d.rows.length ? el('table', {}, el('thead', {}, el('tr', {}, F.map((k) => el('th', { textContent: lab(k) })), el('th'))), el('tbody', {}, d.rows.map((r) => el('tr', { className: r.status === 'hidden' ? 'off' : '' }, F.map((k) => el('td', { textContent: show(table, k, r[k]) })), el('td', {}, btn('খুলুন', guard(() => edit(table, r.id, load)))))))) : el('p', { style: 'padding:16px', textContent: table === 'areas' && !q.value ? 'এখনো কোনো গ্রাম যোগ হয়নি। "নতুন যোগ" চাপুন।' : 'কিছু পাওয়া যায়নি' }));
    pager.replaceChildren(page > 0 ? btn('আগের পাতা', () => { page--; load(); }) : '', d.more ? btn('পরের পাতা', () => { page++; load(); }) : '');
  });
  let timer; q.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { page = 0; load(); }, 300); }; if (cat) cat.onchange = () => { page = 0; load(); }; if (un) un.onchange = () => { page = 0; load(); };
  main.append(el('div', { className: 'tools' }, q, cat || '', un || '', btn('নতুন যোগ', () => dialog(T.title, T.fields, {}, async (v) => { await api(table, 'POST', v); toast('সেভ হয়েছে'); load(); }), '')), box, pager);
  await load();
}
async function edit(table, id, done) {
  const T = TABLES[table], r = await api(`${table}/${id}`), fields = T.fields.filter((f) => !f.once);
  const extra = [btn('মুছুন', guard(async () => { if (!confirm('একেবারে মুছে যাবে। নিশ্চিত?')) return; await api(`${table}/${id}`, 'DELETE'); d.close(); toast('মোছা হয়েছে'); done(); }), 'danger')];
  if (table === 'places') extra.unshift(btn('আজ যাচাই করেছি', () => { $('[name=verified_at]', d).value = dayBD(); }), btn('পেমেন্ট লিখুন', () => { d.close(); dialog('পেমেন্ট খাতা', TABLES.payments.fields, { payer_name: r.name_bn, payer_phone: r.phone, purpose: 'featured', place_id: r.id }, async (v) => { await api('payments', 'POST', v); toast('পেমেন্ট লেখা হয়েছে, পিন ফিচার্ড হয়েছে'); done(); }); }));
  const d = dialog(`${T.title} #${id}`, fields, r, async (v) => { await api(`${table}/${id}`, 'PUT', v); toast('সেভ হয়েছে। সাইটে দেখাতে ৫ মিনিট লাগতে পারে।'); done(); }, extra);
}
// ---- inbox
const KIND = { place: 'সেবা', business: 'ব্যবসা', village: 'গ্রাম', price: 'বাজার দর', notice: 'নোটিশ', donor: 'রক্তদাতা', correction: 'ভুলের খবর', takedown: 'সরানোর আবেদন' };
async function inbox() {
  const s = await api('stats'), box = el('div', {});
  const n = (v, l) => el('div', { className: 'card' }, el('b', { textContent: Number(v).toLocaleString('bn-BD') }), l);
  main.append(el('div', { className: 'nums' }, n(s.waiting, 'দেখা বাকি'), n(s.places, 'প্রকাশিত সেবা'), n(s.verified, 'যাচাই করা'), n(s.featured, 'ফিচার্ড'), n(s.donors, 'রক্তদাতা'), n(s.income, 'টাকা, এই মাসে')));
  if (s.ending.length) main.append(el('div', { className: 'card' }, el('h2', { textContent: '৭ দিনে ফিচার্ড শেষ হবে' }), el('ul', { className: 'steps' }, s.ending.map((p) => el('li', { textContent: `${p.name_bn} (#${p.id}), ${p.featured_until}` })))));
  const st = el('select', { 'aria-label': 'কোনগুলো' }, [['new', 'দেখা বাকি'], ['approved', 'অনুমোদন করা'], ['rejected', 'বাতিল করা']].map(([v, l]) => el('option', { value: v, textContent: l })));
  const load = guard(async () => { const d = await api('submissions?status=' + st.value); box.replaceChildren(...(d.rows.length ? d.rows.map((r) => entry(r, load)) : [el('p', { className: 'card', textContent: 'এখানে কিছু নেই' })])); });
  st.onchange = load; main.append(el('div', { className: 'tools' }, st), box); await load();
}
function entry(r, load) {
  const p = r.payload, labels = [...(FORMS[r.kind] ? TABLES[FORMS[r.kind].table].fields : CORRECTION)], name = { area_text: 'লেখা এলাকা', link: 'লিংক', reason: 'কারণ', name: 'নাম', place_id: 'সেবার আইডি' };
  const rows = Object.entries(p).filter(([k, v]) => v !== '' && v != null && k !== 'area_id' && k !== 'parent_id').map(([k, v]) => { const f = labels.find((x) => x.k === k); return el('div', {}, el('dt', { textContent: f?.t === 'bool' ? k === 'consent' ? 'সম্মতি' : f.l[0] : f?.l[0] || name[k] || k }), el('dd', { className: 'pre', textContent: f?.t === 'bool' ? 'হ্যাঁ' : f?.t === 'select' ? f.o.find((o) => o[0] === v)?.[1] || v : v })); });
  const act = (a, row) => api(`submissions/${r.id}/${a}`, 'POST', { row });
  const approve = () => {
    if (r.kind === 'takedown') return act('approve').then(() => { toast('শেষ হয়েছে বলে রাখা হলো। তথ্যটি নিজে মুছে বা লুকিয়ে দিন।'); load(); });
    const fields = r.kind === 'correction' ? CORRECTION.slice(1) : TABLES[FORMS[r.kind].table].fields.filter((f) => !['featured_until'].includes(f.k));
    dialog('দেখে নিন, দরকারে ঠিক করুন', fields, { ...p, ...(FORMS[r.kind]?.set || {}), area_name: r.area_name || '' }, async (v) => { await act('approve', v); toast('প্রকাশ হয়েছে'); load(); });
  };
  return el('article', { className: 'card sub' }, el('p', { className: 'small', textContent: `#${r.id}, ${KIND[r.kind]}, ${r.created_at} (UTC)${r.sender ? ', পাঠিয়েছেন ' + r.sender : ''}` }), r.place && el('p', {}, 'এখন আছে: ', el('b', { textContent: r.place.name_bn }), ` ${r.place.phone} ${r.place.address_bn}`), el('dl', { className: 'facts' }, rows, r.area_name && el('div', {}, el('dt', { textContent: 'এলাকা' }), el('dd', { textContent: `${r.area_name} (${r.area_path})` }))),
    r.status === 'new' && el('div', { className: 'acts' }, btn(r.kind === 'takedown' ? 'কাজ শেষ' : 'দেখে প্রকাশ করুন', guard(async () => approve()), ''), btn('বাতিল', guard(async () => { await act('reject'); toast('বাতিল করা হয়েছে'); load(); }), 'danger')));
}
// ---- files
const csvCell = (v) => { let s = v == null ? '' : String(v); if (/^[=@\t\r]/.test(s) || /^[+-](?![\d.]+$)/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const toCsv = (rows) => { const k = Object.keys(rows[0] || {}); return '\ufeff' + [k.join(','), ...rows.map((r) => k.map((x) => csvCell(r[x])).join(','))].join('\r\n'); };
export function parseCsv(s) {
  const out = []; let row = [], cell = '', q = false; s = s.replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (q) { if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; } else cell += c; }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); out.push(row); }
  const [head, ...rest] = out.filter((r) => r.some((x) => x.trim())); return rest.map((r) => Object.fromEntries((head || []).map((h, i) => [h.trim(), (r[i] || '').replace(/^'(?=[=@+\-])/, '')])));
}
const down = (name, text, type) => { const a = el('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4); };
async function dump(table) { const rows = []; let after = 0; do { const d = await api(`export/${table}?after=${after}`); rows.push(...d.rows); after = d.next; } while (after); return rows; }
async function bulk(table, rows, say) {
  const total = { added: 0, skipped: 0, errors: [] };
  for (let i = 0; i < rows.length; i += 20) { say(`${i} / ${rows.length}`); const d = await api('import/' + table, 'POST', { rows: rows.slice(i, i + 20) }); total.added += d.added; total.skipped += d.skipped; total.errors.push(...d.errors.map((e) => e.replace(/সারি (\d+)/, (_, n) => `সারি ${+n + i + 1}`))); }
  say(`যোগ হয়েছে ${total.added}, আগে থেকেই ছিল ${total.skipped}, ভুল ${total.errors.length}${total.errors.length ? '\n' + total.errors.slice(0, 20).join('\n') : ''}`); return total;
}
async function data() {
  const T = { places: 'সেবা ও ব্যবসা', areas: 'সব এলাকা', notices: 'নোটিশ', prices: 'বাজার দর', donors: 'রক্তদাতা', sponsors: 'বিজ্ঞাপন', payments: 'পেমেন্ট', submissions: 'জমা পড়া ফর্ম' }, day = dayBD(), msg = el('p', { className: 'pre', role: 'status' });
  main.append(el('section', { className: 'card' }, el('h2', { textContent: 'পুরো ব্যাকআপ' }), el('p', { textContent: 'সব টেবিল এক ফাইলে। সপ্তাহে একবার নামিয়ে নিজের কাছে রাখুন। ফাইলে মানুষের ফোন নম্বর আছে, কাউকে দেবেন না।' }), el('div', { className: 'acts', style: 'margin-top:16px' }, btn('সব তথ্য নামান (JSON)', guard(async () => { const all = { made_at: new Date().toISOString(), tables: {} }; for (const t of [...Object.keys(T), 'settings']) all.tables[t] = await dump(t); down(`village-backup-${day}.json`, JSON.stringify(all), 'application/json'); }), ''))),
    el('section', { className: 'card' }, el('h2', { textContent: 'আলাদা টেবিল' }), Object.entries(T).map(([k, l]) => el('div', { className: 'tools', style: 'margin-bottom:8px' }, el('span', { textContent: l, style: 'flex:1 1 120px' }), btn('CSV', guard(async () => down(`${k}-${day}.csv`, toCsv(await dump(k)), 'text/csv'))), btn('JSON', guard(async () => down(`${k}-${day}.json`, JSON.stringify(await dump(k), null, 1), 'application/json')))))),
    el('section', { className: 'card' }, el('h2', { textContent: 'CSV থেকে একসঙ্গে যোগ' }), el('p', { textContent: 'গ্রামের জন্য কলাম: name_bn, name_en, area_path। সেবার জন্য: category, name_bn, name_en, phone, address_bn, lat, lon, area_path। area_path হলো পেজের লিংকের অংশ, যেমন feni/feni-sadar/sarishadi।' }), el('div', { className: 'tools', style: 'margin-block:16px' }, ...['areas', 'places'].map((t) => { const i = el('input', { type: 'file', accept: '.csv,text/csv', hidden: true }); i.onchange = guard(async () => { if (i.files[0]) await bulk(t, parseCsv(await i.files[0].text()), (m) => { msg.textContent = m; }); i.value = ''; }); return el('span', {}, i, btn(t === 'areas' ? 'গ্রামের CSV দিন' : 'সেবার CSV দিন', () => i.click())); })), msg));
}
async function settingsTab() {
  const s = await api('settings'), f = el('form', { className: 'card form' }, el('div', { className: 'two' }, SETTINGS.map((x) => input(x, s[x.k]))), el('button', { className: 'btn', textContent: 'সেভ করুন' })); f.noValidate = true;
  f.onsubmit = async (e) => { e.preventDefault(); try { await api('settings', 'POST', read(f, SETTINGS)); toast('সেভ হয়েছে। সাইটে দেখাতে ৫ মিনিট লাগতে পারে।'); } catch (x) { toast(x.message); } };
  main.append(f);
}
// ---- OpenStreetMap: asks the free Overpass server from this browser, then you choose what to publish
const TAGS = { hospital: ['amenity', /^(hospital|clinic|doctors)$/], pharmacy: ['amenity', /^pharmacy$/], school: ['amenity', /^(school|college|university|kindergarten)$/], police: ['amenity', /^(police|fire_station)$/], bank: ['amenity', /^(bank|atm)$/], post: ['amenity', /^post_office$/], market: ['amenity', /^marketplace$/], office: ['amenity', /^townhall$/] };
export function fromOsm(e) {
  const g = e.tags || {}, c = e.center || e; let cat = Object.keys(TAGS).find((k) => TAGS[k][1].test(g[TAGS[k][0]] || ''));
  if (!cat && (/^(station|halt)$/.test(g.railway || '') || g.amenity === 'bus_station')) cat = 'transport'; if (!cat && g.office === 'government') cat = /agri|কৃষি/i.test(g.name || '') ? 'agriculture' : 'office';
  if (/union (parishad|council)|ইউনিয়ন পরিষদ/i.test((g.name || '') + (g['name:en'] || ''))) cat = 'union_parishad';
  const bnName = g['name:bn'] || g.name; if (!cat || !bnName || c.lat == null) return null;
  return { category: cat, name_bn: bnName.slice(0, 120), name_en: (g['name:en'] || (/^[\x20-\x7e]+$/.test(g.name || '') ? g.name : '')).slice(0, 120), phone: (g.phone || g['contact:phone'] || '').split(/[;,]/)[0], address_bn: [g['addr:street'], g['addr:city']].filter(Boolean).join(', '), lat: +c.lat.toFixed(5), lon: +c.lon.toFixed(5), source: 'osm', source_id: `${e.type}/${e.id}` };
}
async function osm() {
  const f = { k: 'area_id', l: ['উপজেলা বা ইউনিয়ন'], t: 'area', req: 1 }, r = el('select', { 'aria-label': 'কত দূর' }, [3, 5, 8, 12].map((x) => el('option', { value: x, textContent: `${x} কিমি`, selected: x === 5 }))), out = el('div', {}), form = el('form', { className: 'card form' }, el('p', { textContent: 'ওপেনস্ট্রিটম্যাপের খোলা তথ্য থেকে সেবা খুঁজে আনে। আপনি যেগুলো টিক দেবেন, শুধু সেগুলো প্রকাশ হবে। পাশের উপজেলার জায়গাও আসতে পারে, দেখে নিন।' }), input(f), el('div', { className: 'tools' }, r, el('button', { className: 'btn', textContent: 'খুঁজুন' })));
  form.onsubmit = async (e) => {
    e.preventDefault(); const b = $('.btn', form); b.disabled = true; out.replaceChildren(el('p', { textContent: 'খোঁজা হচ্ছে, এক মিনিট লাগতে পারে…' }));
    try {
      const id = form.elements.area_id.value; if (!id) throw new Error('তালিকা থেকে এলাকা বেছে নিন');
      const a = await api('areas/' + id); if (a.level < 3) throw new Error('উপজেলা বা ইউনিয়ন বেছে নিন'); if (a.lat == null) throw new Error('এই এলাকার অবস্থান দেওয়া নেই');
      const at = `(around:${r.value * 1000},${a.lat},${a.lon})`, q = `[out:json][timeout:50];(nwr[amenity~"^(hospital|clinic|doctors|pharmacy|school|college|university|kindergarten|police|fire_station|bank|atm|post_office|marketplace|townhall|bus_station)$"][name]${at};nwr[office=government][name]${at};nwr[railway~"^(station|halt)$"][name]${at};);out center 400;`;
      let d; for (const h of ['https://overpass-api.de', 'https://overpass.kumi.systems']) { try { const x = await fetch(h + '/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }) }); if (x.ok) { d = await x.json(); break; } } catch {} }
      if (!d) throw new Error('Overpass সার্ভার এখন ব্যস্ত। একটু পর আবার চেষ্টা করুন।');
      const rows = d.elements.map(fromOsm).filter(Boolean).map((x) => ({ ...x, area_path: a.path })), msg = el('p', { className: 'pre', role: 'status' });
      const picks = rows.map((x) => { const i = el('input', { type: 'checkbox', id: 'o' + x.source_id }); return [x, i, el('div', { className: 'pick' }, i, el('label', { htmlFor: 'o' + x.source_id }, el('b', { textContent: x.name_bn }), el('br'), el('span', { className: 'small', textContent: `${CATEGORIES[x.category][0]} ${x.phone} ${x.address_bn}` }), ' ', el('a', { href: `https://www.openstreetmap.org/${x.source_id}`, target: '_blank', rel: 'noopener', textContent: 'OSM-এ দেখুন' })))]; });
      out.replaceChildren(rows.length ? el('div', { className: 'card' }, el('h2', { textContent: `${rows.length}টি পাওয়া গেছে` }), el('div', { className: 'acts' }, btn('সব টিক দিন', () => picks.forEach((p) => { p[1].checked = true; })), btn('টিক দেওয়াগুলো প্রকাশ করুন', guard(async () => { const s = picks.filter((p) => p[1].checked).map((p) => p[0]); if (!s.length) throw new Error('আগে টিক দিন'); await bulk('places', s, (m) => { msg.textContent = m; }); }), '')), msg, picks.map((p) => p[2])) : el('p', { className: 'card', textContent: 'এই এলাকায় নামসহ কিছু পাওয়া যায়নি' }));
    } catch (x) { out.replaceChildren(el('p', { className: 'err', textContent: x.message })); }
    b.disabled = false;
  };
  main.append(form, out);
}
if (app) start();
