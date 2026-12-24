// Runs the real server on the real Workers runtime with a fresh local D1 database.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const PORT = 8799, B = `http://localhost:${PORT}`, dir = mkdtempSync(join(tmpdir(), 'vsm-')), PW = 'test-password-123';
const wr = (...a) => execFileSync('npx', ['wrangler', ...a, '--persist-to', dir], { stdio: 'pipe', env: { ...process.env, CI: '1' } });
let srv, cookie = '';
const get = async (p, o) => { const r = await fetch(B + p, { redirect: 'manual', ...o }); return { s: r.status, h: r.headers, t: await r.text() }; };
const adm = async (p, method = 'GET', body, extra = {}) => { const r = await fetch(`${B}/api/admin/${p}`, { method, headers: { cookie, origin: B, 'content-type': 'application/json', ...extra }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) }); return { s: r.status, d: await r.json(), h: r.headers }; };
const send = (o, h = {}) => fetch(B + '/api/submit', { method: 'POST', headers: { accept: 'application/json', origin: B, ...h }, body: new URLSearchParams(o) }).then(async (r) => ({ s: r.status, d: await r.json() }));
before(async () => {
  wr('d1', 'migrations', 'apply', 'DB', '--local'); wr('d1', 'execute', 'DB', '--local', '--file', 'seed/01_areas.sql'); wr('d1', 'execute', 'DB', '--local', '--file', 'seed/02_feni-sadar.sql');
  srv = spawn('npx', ['wrangler', 'pages', 'dev', '--port', String(PORT), '--persist-to', dir, '-b', `ADMIN_PASSWORD=${PW}`, '-b', 'SESSION_SECRET=' + 'a'.repeat(64), '-b', 'EDGE_CACHE=off'], { stdio: 'ignore', detached: true, env: { ...process.env, CI: '1' } });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(B + '/offline')).ok) return; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  throw new Error('server did not start');
}, { timeout: 90000 });
after(() => { try { process.kill(-srv.pid); } catch {} rmSync(dir, { recursive: true, force: true }); });

test('public pages in both languages', async () => {
  for (const p of ['/', '/en', '/feni', '/feni/feni-sadar', '/en/feni/feni-sadar/sarishadi', '/feni/feni-sadar?cat=hospital', '/feni/feni-sadar?cat=donor', '/p/1', '/add?type=donor', '/fix?id=1', '/business', '/about', '/privacy', '/takedown', '/search?q=ফেনি', '/offline']) {
    const r = await get(p); assert.equal(r.s, 200, p); assert.match(r.t, /<h1/, p); assert.ok(!/undefined|\[object|NaN/.test(r.t), p); assert.match(r.h.get('content-security-policy'), /default-src 'self'/);
  }
  assert.match((await get('/feni/feni-sadar')).t, /ফেনী মডেল থানা|জেনারেল হাসপাতাল/);
  for (const p of ['/nope', '/p/999999', '/feni/nope', '/fix?id=0', '/%E0%A4%A']) assert.equal((await get(p)).s, 404, p);
  assert.equal((await get('/feni/')).h.get('location'), '/feni');
  assert.equal((await get('//evil.example/')).h.get('location')?.startsWith('//') ?? false, false);
});
test('empty areas are helpful and hidden from search engines', async () => {
  const r = await get('/dhaka/savar/savar'); assert.match(r.t, /এই গ্রামে এখনো তথ্য যোগ হয়নি, আপনি যোগ করুন/); assert.match(r.t, /noindex/);
  assert.ok(!(await get('/feni/feni-sadar/sarishadi')).t.includes('noindex'));
});
test('search accepts loose spelling and hostile input', async () => {
  const s = async (q) => JSON.parse((await get('/api/suggest?q=' + encodeURIComponent(q))).t);
  assert.equal((await s('ফেনি সদর')).areas[0].url, '/feni/feni-sadar'); assert.equal((await s('Comilla')).areas[0].name, 'কুমিল্লা');
  assert.deepEqual((await s(`' UNION SELECT 1 --`)).areas, []);
  assert.ok(!(await get('/search?q=' + encodeURIComponent('<script>alert(1)</script>'))).t.includes('<script>alert'));
  assert.equal(JSON.parse((await get('/api/nearest?lat=23.05&lon=91.34')).t).areas[0].name, 'শর্শদি');
});
test('village page: distances named from the union, not indexed until it has its own place', async () => {
  const r = await get('/feni/feni-sadar/motobi/satsati'); assert.equal(r.s ?? r.status ?? 200, 200);
  assert.match(r.t, /ইউনিয়ন থেকে/); assert.match(r.t, /noindex/); assert.ok(!(await get('/sitemap.xml')).t.includes('/motobi/satsati<'));
  assert.ok(!(await get('/feni/feni-sadar/motobi')).t.includes('ইউনিয়ন থেকে'));
});
test('sitemap and robots', async () => { const r = await get('/sitemap.xml'); assert.ok((r.t.match(/<loc>/g) || []).length > 1000); assert.match(r.t, /\/feni\/feni-sadar\/sarishadi</); assert.match((await get('/robots.txt')).t, /Disallow: \/admin/); });
test('admin is closed without the password', async () => {
  for (const p of ['stats', 'places', 'donors', 'export/donors', 'submissions', 'settings']) assert.equal((await adm(p)).s, 401, p);
  cookie = '__Host-vsm=9999999999999.' + 'a'.repeat(64); assert.equal((await adm('stats')).s, 401); cookie = '';
  assert.equal((await adm('login', 'POST', { password: 'wrong' })).s, 401);
  assert.equal((await adm('login', 'POST', { password: PW }, { origin: 'https://evil.example' })).s, 403);
  const r = await adm('login', 'POST', { password: PW }); assert.equal(r.s, 200); const c = r.h.get('set-cookie'); assert.match(c, /HttpOnly; Secure; SameSite=Strict/); cookie = c.split(';')[0];
  assert.equal((await adm('stats')).s, 200);
  assert.equal((await adm('places', 'POST', {}, { origin: 'https://evil.example' })).s, 403);
});
test('a business goes from form to approval to featured', async () => {
  const name = 'পরীক্ষা <b>স্টোর</b>';
  assert.equal((await send({ form: 'business', name_bn: name, area_id: 400198, area_text: 'x', phone: '01700000000', status: 'live', featured_until: '2099-01-01' })).s, 200);
  assert.ok(!(await get('/feni/feni-sadar/sarishadi')).t.includes('পরীক্ষা'), 'not public before approval');
  const s = (await adm('submissions')).d.rows[0]; assert.equal(s.kind, 'business'); assert.equal(s.payload.featured_until, undefined);
  const a = await adm(`submissions/${s.id}/approve`, 'POST', { row: { ...s.payload } }); assert.equal(a.s, 200, JSON.stringify(a.d)); const id = a.d.id;
  assert.equal((await adm(`submissions/${s.id}/approve`, 'POST', {})).s, 409, 'cannot publish twice');
  const pg = (await get('/feni/feni-sadar/sarishadi')).t; assert.ok(pg.includes('পরীক্ষা')); assert.ok(!pg.includes('<b>স্টোর'));
  assert.equal(JSON.parse((await get('/api/suggest?q=' + encodeURIComponent('পরীক্ষা'))).t).places.length, 1);
  const pay = { payer_name: 'ক', method: 'bkash', trxid: 'abc123', amount: 200, purpose: 'featured', place_id: id, paid_at: '2026-12-24', valid_until: '2099-01-01' };
  assert.equal((await adm('payments', 'POST', { ...pay, trxid: '' })).s, 400); assert.equal((await adm('payments', 'POST', pay)).s, 200); assert.equal((await adm('payments', 'POST', { ...pay, trxid: 'ABC123' })).s, 409);
  assert.match((await get('/feni/feni-sadar/sarishadi?cat=business')).t, /class="card place featured"/);
  assert.equal((await adm(`places/${id}`, 'PUT', { name_bn: 'বদলানো নাম' })).s, 200);
  assert.equal(JSON.parse((await get('/api/suggest?q=' + encodeURIComponent('পরীক্ষা'))).t).places.length, 0); assert.equal(JSON.parse((await get('/api/suggest?q=' + encodeURIComponent('বদলানো'))).t).places.length, 1);
  assert.equal((await adm(`places/${id}`, 'DELETE')).s, 200); assert.equal((await get('/p/' + id)).s, 404);
});
test('village, price, notice, sponsor', async () => {
  await send({ form: 'village', name_bn: 'নমুনা গ্রাম', name_en: 'Sample Gram', parent_id: 400198, area_text: 'x' });
  const v = (await adm('submissions')).d.rows[0]; assert.equal((await adm(`submissions/${v.id}/approve`, 'POST', {})).s, 200);
  const page = await get('/feni/feni-sadar/sarishadi/sample-gram'); assert.equal(page.s, 200); assert.match(page.t, /নমুনা গ্রাম/);
  assert.equal((await adm('areas/400198', 'DELETE')).s, 400, 'a union with villages cannot be deleted');
  assert.equal((await send({ form: 'price', item: 'মোটা চাল', price: '৫৫', unit: 'কেজি', market: 'শর্শদি', area_id: 400198, area_text: 'x', date: '2099-01-01' })).s, 400);
  const today = new Date(Date.now() + 6 * 36e5).toISOString().slice(0, 10);
  assert.equal((await adm('prices', 'POST', { item: 'মোটা চাল', price: 55, unit: 'কেজি', market: 'শর্শদি', area_id: 400198, date: today, status: 'live' })).s, 200);
  assert.equal((await adm('notices', 'POST', { title: 'টিকা ক্যাম্প', area_id: 400198, date: today, expires_at: '2099-01-01', status: 'live' })).s, 200);
  assert.equal((await adm('sponsors', 'POST', { title: 'দোকানের বিজ্ঞাপন', area_id: 300019, starts_at: today, ends_at: '2099-01-01', status: 'live' })).s, 200);
  const u = (await get('/feni/feni-sadar/sarishadi/sample-gram')).t; for (const x of ['মোটা চাল', 'টিকা ক্যাম্প', 'দোকানের বিজ্ঞাপন']) assert.ok(u.includes(x), x);
  const other = (await get('/feni/feni-sadar/lemua')).t; assert.ok(!other.includes('টিকা ক্যাম্প'), 'a union notice stays in its union'); assert.ok(other.includes('দোকানের বিজ্ঞাপন'));
});
test('donor numbers need consent, a tap, and stay under a daily limit', async () => {
  const d = { form: 'donor', name: 'রহিম', blood_group: 'O+', phone: '01711111111', area_id: 400198, area_text: 'x' };
  assert.equal((await send(d)).s, 400); assert.equal((await send({ ...d, consent: '1' })).s, 200);
  const s = (await adm('submissions')).d.rows[0], { d: { id } } = await adm(`submissions/${s.id}/approve`, 'POST', {});
  const pg = (await get('/feni/feni-sadar?cat=donor')).t; assert.ok(pg.includes('রহিম')); assert.ok(!pg.includes('01711111111'));
  const tap = () => fetch(`${B}/api/donor/${id}`, { method: 'POST', headers: { accept: 'application/json' } });
  assert.equal((await (await tap()).json()).phone, '01711111111'); let last; for (let i = 0; i < 12; i++) last = await tap(); assert.equal(last.status, 429);
});
test('corrections, takedown, bots and wrong origin', async () => {
  assert.equal((await send({ form: 'correction', place_id: 1, message: 'নম্বর ভুল', phone: '01722222222' })).s, 200);
  const s = (await adm('submissions')).d.rows[0]; assert.equal((await adm(`submissions/${s.id}/approve`, 'POST', { row: s.payload })).s, 200); assert.match((await get('/p/1')).t, /01722222222/);
  assert.equal((await send({ form: 'takedown', link: '/p/2', reason: 'আমার নম্বর', name: 'ক' })).s, 200);
  const n = (await adm('stats')).d.waiting; await send({ form: 'takedown', link: 'x', reason: 'spam', name: 'x', homepage: 'http://spam' }); assert.equal((await adm('stats')).d.waiting, n);
  assert.equal((await send({ form: 'takedown', link: 'x', reason: 'y', name: 'z' }, { origin: 'https://evil.example' })).s, 403);
  assert.equal((await send({ form: 'place', details: 'x'.repeat(30000) })).s, 400);
});
test('bulk import checks each row and skips repeats', async () => {
  const rows = [{ category: 'post', name_bn: 'নমুনা ডাকঘর', area_path: 'feni/feni-sadar/lemua', lat: '22.95', lon: '91.45', source: 'osm', source_id: 'node/77' }, { category: 'nope', name_bn: 'x', area_path: 'feni/feni-sadar' }, { category: 'post', name_bn: 'x', area_path: 'no/where' }];
  const a = await adm('import/places', 'POST', { rows }); assert.equal(a.d.added, 1); assert.equal(a.d.errors.length, 2); assert.equal((await adm('import/places', 'POST', { rows })).d.skipped, 1);
});
test('backup restores into plain SQLite with nothing lost', async () => {
  const tables = {}; for (const t of ['areas', 'places', 'notices', 'prices', 'donors', 'sponsors', 'payments', 'submissions', 'settings']) { tables[t] = []; let after = 0; do { const r = await adm(`export/${t}?after=${after}`); tables[t].push(...r.d.rows); after = r.d.next; } while (after); }
  assert.ok(tables.areas.length > 5100); writeFileSync(join(dir, 'b.json'), JSON.stringify({ tables })); execFileSync('node', ['scripts/restore.mjs', join(dir, 'b.json'), join(dir, 'r.sql')]);
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync('migrations/0001_init.sql', 'utf8')); db.exec(readFileSync(join(dir, 'r.sql'), 'utf8'));
  for (const t of Object.keys(tables)) assert.equal(db.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n, tables[t].length, t);
  assert.deepEqual({ ...db.prepare('SELECT * FROM places WHERE id = 1').get() }, tables.places.find((p) => p.id === 1));
});
test('settings show on the business page; too many wrong logins are blocked', async () => {
  assert.equal((await adm('settings', 'POST', { bkash_number: '01733333333', price_featured: '২০০' })).s, 200); const p = (await get('/business')).t; assert.match(p, /01733333333/); assert.match(p, /২০০/);
  let r; for (let i = 0; i < 21; i++) r = await adm('login', 'POST', { password: 'wrong' }); assert.equal(r.s, 429);
});
