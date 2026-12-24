// Search normalisation: people type ফেনি / ফেনী, শ / স / ষ, ন / ণ interchangeably, so the index treats them as equal.
const SAME = { 'ণ': 'ন', 'শ': 'স', 'ষ': 'স', 'ী': 'ি', 'ঈ': 'ই', 'ূ': 'ু', 'ঊ': 'উ', 'য': 'জ', 'ৎ': 'ত', 'ঁ': '', 'ঃ': '', 'ঙ': 'ং', '়': '' };
export function normal(s) {
  return String(s || '').normalize('NFD').toLowerCase().replace(/[\u200b-\u200d\u0300-\u036f]/g, '')
    .replace(/[ণশষীঈূঊযৎঁঃঙ়]/g, (c) => SAME[c]).normalize('NFC');
}
export function words(...parts) {
  const out = new Set();
  for (const w of normal(parts.join(' ')).split(/[^\p{L}\p{M}\p{N}]+/u)) if (w.length > 1) out.add(w.slice(0, 40));
  return [...out];
}
export const slugify = (s) => String(s).normalize('NFKD').toLowerCase().replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
export function km(aLat, aLon, bLat, bLon) {
  const r = Math.PI / 180, x = (bLon - aLon) * r * Math.cos(((aLat + bLat) / 2) * r), y = (bLat - aLat) * r;
  return Math.sqrt(x * x + y * y) * 6371;
}
