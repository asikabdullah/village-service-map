import test from 'node:test';
import assert from 'node:assert/strict';
import { words, normal, slugify, km } from '../src/text.js';
import { clean, TABLES, publicFields, FORMS } from '../public/static/schema.js';
import { h, raw } from '../src/html.js';
import { parseCsv, fromOsm } from '../public/static/admin.js';
const f = (t, k) => TABLES[t].fields.find((x) => x.k === k);

test('Bangla spelling variants search the same', () => {
  assert.equal(normal('ফেনী'), normal('ফেনি'));
  assert.equal(normal('শর্শদি'), normal('সর্সদী'));
  assert.deepEqual(words('ব\u09be\u09a1\u09bc\u09bf'), words('বা\u09dc\u09bf')); // one letter or letter + dot
  assert.equal(words('ফেনী সদর').length, 2);
});
test('html escapes everything that is not marked raw', () => {
  assert.equal(String(h`<b title="${'"x'}">${'<script>'}</b>${raw('<i>')}`), '<b title="&#34;x">&#60;script&#62;</b><i>');
});
test('phone cleaning', () => {
  const p = f('places', 'phone');
  for (const [i, o] of [['+880 1711-345799', '01711345799'], ['০১৭১১৩৪৫৭৯৯', '01711345799'], ['033163186', '033163186'], ['999', '999'], ['8801711345799', '01711345799']]) assert.equal(clean(p, i).value, o);
  assert.ok(clean(p, 'abc').error); assert.ok(clean(p, '12').error);
});
test('dates, numbers and links are checked', () => {
  assert.ok(clean(f('notices', 'date'), '2026-02-31').error); assert.equal(clean(f('notices', 'date'), '2026-02-28').value, '2026-02-28');
  assert.ok(clean(f('places', 'website'), 'javascript:alert(1)').error); assert.equal(clean(f('places', 'website'), 'feni.gov.bd').value, 'https://feni.gov.bd/');
  assert.equal(clean(f('prices', 'price'), '৬৫.৫').value, 65.5); assert.ok(clean(f('places', 'lat'), '80').error);
});
test('public forms never offer owner-only fields', () => {
  for (const k of Object.keys(FORMS)) for (const x of publicFields(k)) assert.ok(!['status', 'featured_until', 'verified_at', 'approx'].includes(x.k), k + '.' + x.k);
});
test('distance and slug', () => { assert.ok(Math.abs(km(23.0131, 91.40318, 23.05845, 91.33937) - 8.25) < 0.2); assert.equal(slugify("Cox's Bazar"), 'coxs-bazar'); });
test('CSV with quotes, commas and line breaks', () => {
  assert.deepEqual(parseCsv('\ufeffname_bn,phone\r\n"দোকান, ""নতুন""\nরোড",\'+88017\r\n'), [{ name_bn: 'দোকান, "নতুন"\nরোড', phone: '+88017' }]);
});
test('OSM elements become places', () => {
  const r = fromOsm({ type: 'way', id: 5, center: { lat: 23.1, lon: 91.4 }, tags: { amenity: 'post_office', name: 'Feni Head Post Office', 'name:bn': 'ফেনী প্রধান ডাকঘর' } });
  assert.equal(r.category, 'post'); assert.equal(r.source_id, 'way/5'); assert.equal(r.name_bn, 'ফেনী প্রধান ডাকঘর');
  assert.equal(fromOsm({ type: 'node', id: 1, lat: 1, lon: 1, tags: { amenity: 'bench', name: 'x' } }), null);
});
