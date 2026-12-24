// Copies vendor files, builds the icon sprite and stamps a content hash. Everything is self-hosted: no CDN.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
const nm = 'node_modules/', out = 'public/static/';
mkdirSync(out + 'fonts', { recursive: true }); mkdirSync(out + 'leaflet', { recursive: true });
for (const w of [400, 600]) {
  copyFileSync(`${nm}@fontsource/hind-siliguri/files/hind-siliguri-bengali-${w}-normal.woff2`, `${out}fonts/hind-bn-${w}.woff2`);
  copyFileSync(`${nm}@fontsource/inter/files/inter-latin-${w}-normal.woff2`, `${out}fonts/inter-${w}.woff2`);
}
for (const f of ['leaflet.js', 'leaflet.css']) copyFileSync(`${nm}leaflet/dist/${f}`, `${out}leaflet/${f}`);
writeFileSync(out + 'leaflet/leaflet.js', readFileSync(out + 'leaflet/leaflet.js', 'utf8').replace(/\/\/# sourceMappingURL=.*/, ''));
const names = ['hospital', 'pill', 'school', 'sprout', 'landmark', 'shield', 'banknote', 'mail', 'store', 'bus', 'building-2', 'briefcase', 'phone', 'navigation', 'map', 'map-pin', 'search', 'locate', 'plus', 'check', 'pencil', 'share-2', 'droplet', 'megaphone', 'scale', 'house', 'arrow-right', 'layout-grid'];
const mark = '<symbol id="mark" viewBox="0 0 32 32"><path fill="#FFF8E7" d="M16 1C9.4 1 4 6.300 4 12.900 4 21.500 16 31 16 31s12-9.500 12-18.100C28 6.300 22.600 1 16 1z"/><path fill="#14532D" d="M16 6.500 7.500 12.800h2.700v6h11.600v-6h2.700z"/><path fill="#D97706" d="M14.300 14h3.400v4.800h-3.400z"/></symbol>';
writeFileSync(out + 'icons.svg', `<svg xmlns="http://www.w3.org/2000/svg">${mark}${names.map((n) => { const s = readFileSync(`${nm}lucide-static/icons/${n}.svg`, 'utf8'); return `<symbol id="${n}" viewBox="0 0 24 24">${s.slice(s.indexOf('>', s.indexOf('<svg')) + 1, s.lastIndexOf('</svg>')).replace(/\s+/g, ' ').trim()}</symbol>`; }).join('')}</svg>`);
const hash = createHash('sha256');
for (const f of [...readdirSync(out).filter((f) => /\.(js|css|svg)$/.test(f)).sort().map((f) => out + f), out + 'leaflet/leaflet.js', out + 'fonts/hind-bn-400.woff2']) hash.update(readFileSync(f));
const V = hash.digest('hex').slice(0, 8);
writeFileSync('src/version.js', `export const V = '${V}';\n`);
writeFileSync('public/sw.js', readFileSync('src/sw.template.js', 'utf8').replace('__V__', V));
console.log('built', V);
