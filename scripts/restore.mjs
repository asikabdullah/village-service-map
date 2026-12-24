// Turns an admin-panel JSON backup into plain SQL that any SQLite or D1 database can load.
//   node scripts/restore.mjs village-backup-2026-12-24.json restore.sql
import { readFileSync, writeFileSync } from 'node:fs';
import { words } from '../src/text.js';
const [, , file, out = 'restore.sql'] = process.argv;
if (!file) { console.error('Usage: node scripts/restore.mjs backup.json restore.sql'); process.exit(1); }
const TABLES = ['areas', 'places', 'notices', 'prices', 'donors', 'sponsors', 'payments', 'submissions', 'settings'];
const { tables } = JSON.parse(readFileSync(file, 'utf8')), q = (v) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const sql = [], put = (t, cols, rows) => { let cur = ''; for (const r of rows) { const v = `(${r.map(q).join(',')})`; if (cur && Buffer.byteLength(cur + v) > 60000) { sql.push(cur + ';'); cur = ''; } cur = cur ? `${cur},\n${v}` : `INSERT INTO ${t} (${cols.join(',')}) VALUES\n${v}`; } if (cur) sql.push(cur + ';'); };
for (const t of [...TABLES, 'terms']) sql.push(`DELETE FROM ${t};`);
const n = {};
for (const t of TABLES) {
  const rows = tables[t]; if (!Array.isArray(rows)) throw new Error('Backup has no table ' + t);
  n[t] = rows.length; if (!rows.length) continue;
  const cols = Object.keys(rows[0]); if (!cols.every((c) => /^[a-z_]+$/.test(c))) throw new Error('Unexpected column name in ' + t);
  put(t, cols, rows.map((r) => cols.map((c) => r[c])));
}
const terms = new Map(), add = (k, r) => { for (const w of words(r.name_bn, r.name_en)) terms.set(`${k}|${w}|${r.id}`, [k, w, r.id]); };
tables.areas.filter((r) => r.level > 1).forEach((r) => add(1, r)); tables.places.forEach((r) => add(2, r));
put('terms', ['kind', 'term', 'ref'], [...terms.values()]);
writeFileSync(out, sql.join('\n') + '\n'); console.log('Wrote', out, n);
