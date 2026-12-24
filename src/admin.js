import { json, csp } from './html.js';
import { V } from './version.js';
import { all, hex, indexTerms, overLimit, sha } from './db.js';
import { TABLES, SETTINGS, FORMS, cleanAll, dayBD } from '../public/static/schema.js';
import { slugify } from './text.js';

const COOKIE = '__Host-vsm', DAYS = 14, enc = new TextEncoder();
const ready = (env) => (env.ADMIN_PASSWORD || '').length >= 12 && (env.SESSION_SECRET || '').length >= 32;
// The password is part of the key, so changing it signs every device out.
async function sign(env, exp) {
  const k = await crypto.subtle.importKey('raw', enc.encode(env.SESSION_SECRET + '|' + env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, enc.encode('admin|' + exp)));
}
function same(a, b) { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; }
async function isAdmin(req, env) {
  const m = (req.headers.get('cookie') || '').match(new RegExp(`(?:^|; )${COOKIE}=(\\d+)\\.([0-9a-f]{64})`));
  return !!m && ready(env) && Number(m[1]) > Date.now() && same(m[2], await sign(env, m[1]));
}
const cookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

export function adminPage(req, env) {
  return new Response(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>অ্যাডমিন</title><link rel="icon" href="/static/icon.svg"><link rel="stylesheet" href="/static/app.css?v=${V}"><link rel="stylesheet" href="/static/admin.css?v=${V}"><script type="module" src="/static/admin.js?v=${V}"></script></head><body class="admin"><div id="app"><p class="wrap">লোড হচ্ছে…</p></div><noscript>অ্যাডমিন চালাতে JavaScript লাগবে।</noscript></body></html>`,
    { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': csp(env, true) } });
}
class Bad extends Error { constructor(m, status = 400) { super(m); this.status = status; } }
const EXPORT = ['places', 'areas', 'notices', 'prices', 'donors', 'sponsors', 'payments', 'submissions', 'settings'];

export async function adminApi(req, env, url) {
  const db = env.DB, parts = url.pathname.slice('/api/admin/'.length).split('/'), [what, id, act] = parts, write = req.method !== 'GET';
  try {
    if (write) {
      if (req.headers.get('origin') !== url.origin) throw new Bad('অন্য সাইট থেকে অনুরোধ এসেছে', 403);
      if (!(req.headers.get('content-type') || '').startsWith('application/json')) throw new Bad('JSON লাগবে', 415);
    }
    if (!ready(env)) return json({ error: 'setup', message: 'ADMIN_PASSWORD (কমপক্ষে ১২ অক্ষর) ও SESSION_SECRET (কমপক্ষে ৩২ অক্ষর) সেট করা হয়নি। docs/ADMIN.md দেখুন।' }, 503);
    const body = write ? await req.json().catch(() => { throw new Bad('তথ্য পড়া যায়নি'); }) : null;
    if (what === 'login' && write) {
      if (await overLimit(env, req, 'login', 20)) throw new Bad('অনেকবার ভুল হয়েছে। কাল আবার চেষ্টা করুন, অথবা পাসওয়ার্ড বদলান।', 429);
      if (!same(await sha(String(body.password || '')), await sha(env.ADMIN_PASSWORD))) throw new Bad('পাসওয়ার্ড ঠিক নেই', 401);
      const exp = Date.now() + DAYS * 864e5, r = json({ ok: true });
      r.headers.set('set-cookie', cookie(`${exp}.${await sign(env, String(exp))}`, DAYS * 86400));
      return r;
    }
    if (!(await isAdmin(req, env))) return json({ error: 'login' }, 401);
    if (what === 'logout') { const r = json({ ok: true }); r.headers.set('set-cookie', cookie('', 0)); return r; }
    if (what === 'stats') return json(await stats(db));
    if (what === 'submissions') return json(write ? await decide(db, Number(id), act, body) : await inbox(db, url));
    if (what === 'settings') return json(write ? await saveSettings(db, body) : Object.fromEntries((await all(db.prepare('SELECT * FROM settings'))).map((r) => [r.key, r.value])));
    if (what === 'import' && write) return json(await importRows(db, id, body.rows));
    if (what === 'export') return json(await exportRows(db, id, url));
    if (TABLES[what]) {
      if (!write) return json(id ? await one(db, what, Number(id)) : await list(db, what, url));
      if (req.method === 'DELETE') return json(await remove(db, what, Number(id)));
      return json(await save(db, what, id ? Number(id) : null, body));
    }
    throw new Bad('পাওয়া যায়নি', 404);
  } catch (e) {
    if (e instanceof Bad) return json({ error: 'bad', message: e.message }, e.status);
    if (/UNIQUE/.test(e?.message)) return json({ error: 'dup', message: /payments/.test(e.message) ? 'এই TrxID আগে একবার লেখা হয়েছে' : 'এটি আগে থেকেই আছে' }, 409);
    throw e;
  }
}
async function stats(db) {
  const t = dayBD(), m = t.slice(0, 7) + '-01', r = await db.batch([
    db.prepare("SELECT COUNT(*) n FROM submissions WHERE status = 'new'"),
    db.prepare("SELECT COUNT(*) n, SUM(verified_at <> '') v, SUM(featured_until >= ?) f FROM places WHERE status = 'live'").bind(t),
    db.prepare("SELECT COUNT(*) n FROM donors WHERE status = 'live'"),
    db.prepare("SELECT COUNT(*) n FROM sponsors WHERE status = 'live' AND ends_at >= ?").bind(t),
    db.prepare('SELECT COALESCE(SUM(amount), 0) n FROM payments WHERE paid_at >= ?').bind(m),
    db.prepare("SELECT id, name_bn, featured_until FROM places WHERE featured_until >= ? AND featured_until <= ? ORDER BY featured_until LIMIT 20").bind(t, dayBD(7)),
  ]);
  const x = r.map((q) => q.results[0]);
  return { waiting: x[0].n, places: x[1].n, verified: x[1].v || 0, featured: x[1].f || 0, donors: x[2].n, sponsors: x[3].n, income: x[4].n, ending: r[5].results };
}
async function areaOf(db, id, min = 2) {
  const a = await db.prepare('SELECT id, path, level, lat, lon FROM areas WHERE id = ?').bind(id || 0).first();
  if (!a) throw new Bad('এলাকা তালিকা থেকে বেছে নিন');
  if (a.level < min) throw new Bad('আরও ছোট এলাকা বেছে নিন');
  return a;
}
const check = (table, body) => { const { values, errors } = cleanAll(TABLES[table].fields, body); if (errors.length) throw new Bad(errors.map((e) => e[0]).join('। ')); return values; };
const upsert = (db, table, id, row) => {
  const k = Object.keys(row);
  return id ? db.prepare(`UPDATE ${table} SET ${k.map((x) => x + ' = ?').join(', ')} WHERE id = ? RETURNING id`).bind(...Object.values(row), id)
    : db.prepare(`INSERT INTO ${table} (${k.join(', ')}) VALUES (${k.map(() => '?').join(', ')}) RETURNING id`).bind(...Object.values(row));
};
async function prepare(db, table, id, body, source) {
  const old = id ? await db.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id).first() : null;
  if (id && !old) throw new Bad('পাওয়া যায়নি', 404);
  const row = check(table, { ...old, ...body });
  if (table === 'areas') {
    if (old) { delete row.kind; delete row.parent_id; } // links must not break, so these never change after creation
    else {
      const p = await areaOf(db, row.parent_id, 3), level = row.kind === 'village' ? 5 : 4;
      if (p.level !== level - 1) throw new Bad(level === 5 ? 'গ্রাম যোগ করতে ইউনিয়ন বা পৌরসভা বেছে নিন' : 'ইউনিয়ন যোগ করতে উপজেলা বেছে নিন');
      const base = slugify(row.name_en); if (!base) throw new Bad('ইংরেজি নামটি ইংরেজি অক্ষরে লিখুন');
      const used = new Set((await all(db.prepare('SELECT slug FROM areas WHERE parent_id = ?').bind(p.id))).map((r) => r.slug));
      let slug = base; for (let i = 2; used.has(slug); i++) slug = `${base}-${i}`;
      Object.assign(row, { level, slug, path: `${p.path}/${slug}`, source: source || 'admin' });
    }
  } else if ('area_id' in row) row.area_path = (await areaOf(db, row.area_id)).path;
  if (table === 'places') {
    if ((row.lat == null) !== (row.lon == null)) throw new Bad('অক্ষাংশ ও দ্রাঘিমাংশ দুটোই দিন, অথবা দুটোই ফাঁকা রাখুন');
    if (row.lat == null) { const a = await areaOf(db, row.area_id); Object.assign(row, { lat: a.lat, lon: a.lon, approx: 1 }); }
    if (!old) row.source = source || 'admin';
    row.updated_at = new Date().toISOString().slice(0, 19).replace('T', ' ');
  }
  if (table === 'notices' && row.expires_at < row.date) throw new Bad('শেষ তারিখ নোটিশের তারিখের আগে হতে পারে না');
  if (table === 'sponsors' && row.ends_at < row.starts_at) throw new Bad('শেষ তারিখ শুরুর আগে হতে পারে না');
  if (table === 'prices' && row.price_max != null && row.price_max < row.price) throw new Bad('সর্বোচ্চ দাম কম হয়ে গেছে');
  return { old, row };
}
async function save(db, table, id, body, source) {
  const { old, row } = await prepare(db, table, id, body, source);
  if (table === 'payments') {
    if (row.method !== 'cash' && !row.trxid) throw new Bad('bKash বা Nagad হলে TrxID লিখুন');
    row.trxid = row.trxid.toUpperCase();
    if (row.purpose === 'featured' && row.place_id && row.valid_until) {
      const [p] = await db.batch([db.prepare('SELECT id FROM places WHERE id = ?').bind(row.place_id)]);
      if (!p.results.length) throw new Bad('এই আইডির কোনো ব্যবসা নেই');
      // payment and featured date change together or not at all
      const [r] = await db.batch([upsert(db, table, id, row), db.prepare('UPDATE places SET featured_until = ? WHERE id = ? AND featured_until < ?').bind(row.valid_until, row.place_id, row.valid_until)]);
      return { id: r.results[0].id };
    }
  }
  const newId = (await upsert(db, table, id, row).first()).id;
  if (table === 'places' || table === 'areas') { const q = indexTerms(db, table === 'areas' ? 1 : 2, newId, old, row); if (q.length) await db.batch(q); }
  return { id: newId };
}
async function remove(db, table, id) {
  const old = await db.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(id || 0).first();
  if (!old) throw new Bad('পাওয়া যায়নি', 404);
  if (table === 'areas') {
    if (old.level < 4) throw new Bad('জেলা বা উপজেলা মোছা যায় না');
    const [, k] = [0, await db.batch([db.prepare('SELECT 1 FROM areas WHERE parent_id = ? LIMIT 1').bind(id), ...['places', 'notices', 'prices', 'donors', 'sponsors'].map((t) => db.prepare(`SELECT 1 FROM ${t} WHERE area_id = ? LIMIT 1`).bind(id))])];
    if (k.some((r) => r.results.length)) throw new Bad('এই এলাকার ভেতরে তথ্য আছে। আগে সেগুলো সরান বা মুছুন।');
  }
  await db.batch([db.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(id), ...(table === 'places' || table === 'areas' ? indexTerms(db, table === 'areas' ? 1 : 2, id, old, null) : [])]);
  return { ok: true };
}
const withArea = (table) => ('area_id' === (TABLES[table].fields.find((f) => f.t === 'area') || {}).k ? ', (SELECT name_bn FROM areas WHERE id = t.area_id) area_name' : table === 'areas' ? ', (SELECT name_bn FROM areas WHERE id = t.parent_id) area_name' : '');
async function one(db, table, id) {
  const r = await db.prepare(`SELECT t.*${withArea(table)} FROM ${table} t WHERE id = ?`).bind(id || 0).first();
  if (!r) throw new Bad('পাওয়া যায়নি', 404);
  return r;
}
async function list(db, table, url) {
  const q = (url.searchParams.get('q') || '').trim().slice(0, 16), page = Math.max(0, Number(url.searchParams.get('page')) || 0), size = 50;
  const cat = url.searchParams.get('category'), w = [], a = [];
  if (q) { w.push('(' + TABLES[table].find.map((k) => `${k} LIKE ?`).join(' OR ') + ')'); a.push(...TABLES[table].find.map(() => `%${q.replace(/[%_]/g, '')}%`)); }
  if (table === 'areas' && !q) w.push('level = 5');
  if (table === 'places' && cat) { w.push('category = ?'); a.push(cat); }
  if (table === 'places' && url.searchParams.get('check')) w.push("verified_at = ''");
  const rows = await all(db.prepare(`SELECT * FROM ${table} ${w.length ? 'WHERE ' + w.join(' AND ') : ''} ORDER BY id DESC LIMIT ? OFFSET ?`).bind(...a, size + 1, page * size));
  return { rows: rows.slice(0, size), more: rows.length > size };
}
async function inbox(db, url) {
  const s = ['new', 'approved', 'rejected'].includes(url.searchParams.get('status')) ? url.searchParams.get('status') : 'new';
  const rows = await all(db.prepare('SELECT s.*, a.name_bn area_name, a.path area_path FROM submissions s LEFT JOIN areas a ON a.id = s.area_id WHERE s.status = ? ORDER BY s.id DESC LIMIT 50').bind(s));
  const ids = rows.filter((r) => r.kind === 'correction').map((r) => JSON.parse(r.payload).place_id);
  const pl = ids.length ? await all(db.prepare('SELECT * FROM places WHERE id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids))) : [];
  return { rows: rows.map((r) => { const payload = JSON.parse(r.payload); return { ...r, payload, place: pl.find((p) => p.id === payload.place_id) }; }) };
}
async function decide(db, id, act, body) {
  const s = await db.prepare("SELECT * FROM submissions WHERE id = ? AND status = 'new'").bind(id || 0).first();
  if (!s) throw new Bad('এটি আগেই দেখা হয়েছে', 409);
  if (!['approve', 'reject'].includes(act)) throw new Bad('পাওয়া যায়নি', 404);
  const status = act === 'approve' ? 'approved' : 'rejected';
  // Claim it first, so a double tap cannot publish the same entry twice. Give it back if saving fails.
  const c = await db.prepare("UPDATE submissions SET status = ?, decided_at = datetime('now') WHERE id = ? AND status = 'new' RETURNING id").bind(status, id).first();
  if (!c) throw new Bad('এটি আগেই দেখা হয়েছে', 409);
  if (act === 'reject') return { ok: true };
  try {
    const p = JSON.parse(s.payload);
    if (s.kind === 'takedown') return { ok: true };
    if (s.kind === 'correction') {
      const change = {}; for (const k of ['name_bn', 'phone', 'address_bn', 'lat', 'lon']) if (body.row?.[k]) change[k] = body.row[k];
      if (change.lat && change.lon) change.approx = 0;
      return Object.keys(change).length ? await save(db, 'places', p.place_id, change) : { ok: true };
    }
    const f = FORMS[s.kind];
    return await save(db, f.table, null, { status: 'live', ...p, ...body.row, ...(f.set || {}) }, 'user');
  } catch (e) { await db.prepare("UPDATE submissions SET status = 'new', decided_at = '' WHERE id = ?").bind(id).run(); throw e; }
}
async function saveSettings(db, body) {
  const { values, errors } = cleanAll(SETTINGS, body);
  if (errors.length) throw new Bad(errors.map((e) => e[0]).join('। '));
  await db.prepare('INSERT INTO settings (key, value) SELECT key, value FROM json_each(?) WHERE 1 ON CONFLICT(key) DO UPDATE SET value = excluded.value').bind(JSON.stringify(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v == null ? '' : String(v)])))).run();
  return { ok: true };
}
// Bulk import: at most 20 rows a call (the admin panel splits the file), each row validated like a typed form.
async function importRows(db, table, rows) {
  if (!['places', 'areas'].includes(table) || !Array.isArray(rows) || rows.length > 20) throw new Bad('একবারে ২০টির বেশি নয়');
  const out = { added: 0, skipped: 0, errors: [] };
  for (const [i, r] of rows.entries()) {
    try {
      const src = ['osm', 'overture', 'gov', 'admin'].includes(r.source) ? r.source : 'admin', sid = String(r.source_id || '').slice(0, 80);
      if (sid && (await db.prepare('SELECT 1 FROM places WHERE source = ? AND source_id = ?').bind(src, sid).first())) { out.skipped++; continue; }
      const a = r.area_path && (await db.prepare('SELECT id FROM areas WHERE path = ?').bind(String(r.area_path)).first());
      if (r.area_path && !a) throw new Bad(`এলাকা নেই: ${String(r.area_path).slice(0, 60)}`);
      const row = { status: 'live', kind: 'village', ...r }; if (a) row[table === 'areas' ? 'parent_id' : 'area_id'] = a.id;
      if (table === 'areas') {
        const dup = await db.prepare('SELECT 1 FROM areas WHERE parent_id = ? AND name_bn = ?').bind(row.parent_id || 0, String(row.name_bn || '').normalize('NFC').trim()).first();
        if (dup) { out.skipped++; continue; }
      }
      const saved = await save(db, table, null, row, src);
      if (sid && table === 'places') await db.prepare('UPDATE places SET source_id = ? WHERE id = ?').bind(sid, saved.id).run();
      out.added++;
    } catch (e) { if (!(e instanceof Bad)) throw e; out.errors.push(`সারি ${i + 1}: ${e.message}`); }
  }
  return out;
}
async function exportRows(db, table, url) {
  if (!EXPORT.includes(table)) throw new Bad('পাওয়া যায়নি', 404);
  if (table === 'settings') return { rows: await all(db.prepare('SELECT * FROM settings')), next: null };
  const after = Number(url.searchParams.get('after')) || 0, size = 1000, rows = await all(db.prepare(`SELECT * FROM ${table} WHERE id > ? ORDER BY id LIMIT ?`).bind(after, size));
  return { rows, next: rows.length === size ? rows[size - 1].id : null };
}
