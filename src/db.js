import { words, normal } from './text.js';
export const all = async (s) => (await s.all()).results;

// Matches rows that sit on `path`, above it, or inside it. Used for notices, prices, donors and sponsors.
export const inside = (path) => [path, path + '/', path + '0'];           // '0' is the character right after '/'
export const INSIDE = '(area_path = ? OR (area_path >= ? AND area_path < ?))';
export function around(path) {
  const up = path.split('/').map((_, i, a) => a.slice(0, i + 1).join('/'));
  return { sql: `(area_path IN (${up.map(() => '?').join(',')}) OR (area_path >= ? AND area_path < ?))`, args: [...up, path + '/', path + '0'] };
}
export async function areaByPath(db, path) {
  const up = path.split('/').map((_, i, a) => a.slice(0, i + 1).join('/'));
  if (up.length > 4) return null;
  const rows = await all(db.prepare(`SELECT * FROM areas WHERE path IN (${up.map(() => '?').join(',')}) ORDER BY level`).bind(...up));
  if (rows.length !== up.length) return null;
  const area = rows.pop();
  return { ...area, up: rows };
}
const chain = `SELECT a.id, a.level, a.kind, a.path, a.name_bn, a.name_en, a.lat, a.lon, p.name_bn p_bn, p.name_en p_en, g.name_bn g_bn, g.name_en g_en
  FROM areas a LEFT JOIN areas p ON p.id = a.parent_id AND a.level > 2 LEFT JOIN areas g ON g.id = p.parent_id AND p.level > 2`;

export async function search(db, q, limit = 10, placesToo = true) {
  const w = words(q).slice(0, 4);
  if (!w.length) return { areas: [], places: [] };
  const hit = (kind) => w.map(() => `SELECT ref FROM terms WHERE kind = ${kind} AND term >= ? AND term < ?`).join(' INTERSECT ');
  const args = w.flatMap((x) => [x, x + '\uffff']);
  const [a, p] = await db.batch([
    db.prepare(`${chain} WHERE a.id IN (${hit(1)}) ORDER BY a.level, length(a.name_bn) LIMIT ?`).bind(...args, limit),
    placesToo ? db.prepare(`SELECT id, category, name_bn, name_en, phone, address_bn, area_path, lat, lon, approx, verified_at, featured_until FROM places WHERE id IN (${hit(2)}) AND status = 'live' LIMIT ?`).bind(...args, limit) : db.prepare('SELECT 1 WHERE 0'),
  ]);
  const exact = normal(q);
  a.results.sort((x, y) => (normal(y.name_bn) === exact || normal(y.name_en) === exact) - (normal(x.name_bn) === exact || normal(x.name_en) === exact) || x.level - y.level);
  return { areas: a.results, places: p.results };
}
export async function nearest(db, lat, lon) {
  const d = 0.2, k = Math.cos((lat * Math.PI) / 180) ** 2;
  return all(db.prepare(`${chain} WHERE a.level = 4 AND a.lat BETWEEN ? AND ? AND a.lon BETWEEN ? AND ?
    ORDER BY (a.lat - ?) * (a.lat - ?) + (a.lon - ?) * (a.lon - ?) * ? LIMIT 3`).bind(lat - d, lat + d, lon - d, lon + d, lat, lat, lon, lon, k));
}
export const settings = async (db) => Object.fromEntries((await all(db.prepare('SELECT key, value FROM settings'))).map((r) => [r.key, r.value]));

export function indexTerms(db, kind, id, old, now) {
  const a = old ? words(old.name_bn, old.name_en) : [], b = now ? words(now.name_bn, now.name_en) : [], out = [];
  const gone = a.filter((x) => !b.includes(x)), fresh = b.filter((x) => !a.includes(x));
  if (gone.length) out.push(db.prepare('DELETE FROM terms WHERE kind = ? AND ref = ? AND term IN (SELECT value FROM json_each(?))').bind(kind, id, JSON.stringify(gone)));
  if (fresh.length) out.push(db.prepare('INSERT OR IGNORE INTO terms (kind, term, ref) SELECT ?, value, ? FROM json_each(?)').bind(kind, id, JSON.stringify(fresh)));
  return out;
}
const enc = new TextEncoder();
export const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
// Counts one hit for this visitor today. The IP itself is never stored, only a salted daily hash.
export async function overLimit(env, req, what, max) {
  const day = new Date().toISOString().slice(0, 10), ip = req.headers.get('cf-connecting-ip') || 'local';
  const key = what + ':' + (await sha(`${env.SESSION_SECRET || ''}|${day}|${ip}`)).slice(0, 32);
  const [r] = await env.DB.batch([
    env.DB.prepare('INSERT INTO rate (key, day, n) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET n = n + 1 RETURNING n').bind(key, day),
    env.DB.prepare('DELETE FROM rate WHERE day < ?').bind(day),
  ]);
  return r.results[0].n > max;
}
