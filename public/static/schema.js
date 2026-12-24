// One definition of every form and table. Used by the server (validation) and the admin panel (forms).
export const CATEGORIES = {
  hospital: ['হাসপাতাল ও ক্লিনিক', 'Hospitals & clinics', 'hospital'],
  pharmacy: ['ফার্মেসি', 'Pharmacies', 'pill'],
  school: ['স্কুল, কলেজ, মাদ্রাসা', 'Schools & colleges', 'school'],
  agriculture: ['কৃষি ও প্রাণিসম্পদ অফিস', 'Agriculture & livestock', 'sprout'],
  union_parishad: ['ইউনিয়ন পরিষদ', 'Union parishad', 'landmark'],
  police: ['থানা ও ফায়ার সার্ভিস', 'Police & fire service', 'shield'],
  bank: ['ব্যাংক ও এটিএম', 'Banks & ATMs', 'banknote'],
  post: ['ডাকঘর', 'Post offices', 'mail'],
  market: ['হাট-বাজার', 'Markets', 'store'],
  transport: ['বাস ও রেল', 'Bus & rail', 'bus'],
  office: ['অন্যান্য সরকারি অফিস', 'Other government offices', 'building-2'],
  business: ['স্থানীয় ব্যবসা', 'Local businesses', 'briefcase'],
};
export const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const LEVELS = { 1: ['বিভাগ', 'Division'], 2: ['জেলা', 'District'], 3: ['উপজেলা', 'Upazila'], 4: ['ইউনিয়ন', 'Union'], 5: ['গ্রাম', 'Village'] };
export const KINDS = {
  division: LEVELS[1], district: LEVELS[2], upazila: LEVELS[3], union: LEVELS[4],
  pourashava: ['পৌরসভা', 'Municipality'], village: LEVELS[5],
};
const catOptions = Object.entries(CATEGORIES).map(([k, v]) => [k, v[0], v[1]]);
const opt = (...a) => a.map((x) => (Array.isArray(x) ? x : [x, x, x]));

// field: k key, l [bn, en] label, t type, req, max, o options, pub shown on the public form, h [bn, en] hint
const F = {
  name_bn: { k: 'name_bn', l: ['নাম (বাংলায়)', 'Name in Bangla'], t: 'text', req: 1, max: 120, pub: 1 },
  name_en: { k: 'name_en', l: ['নাম (ইংরেজিতে)', 'Name in English'], t: 'text', max: 120, pub: 1 },
  area: { k: 'area_id', l: ['এলাকা', 'Area'], t: 'area', req: 1, pub: 1 },
  phone: { k: 'phone', l: ['ফোন নম্বর', 'Phone number'], t: 'tel', max: 20, pub: 1 },
  lat: { k: 'lat', l: ['অক্ষাংশ (lat)', 'Latitude'], t: 'num', min: 20, maxv: 27, pub: 1 },
  lon: { k: 'lon', l: ['দ্রাঘিমাংশ (lon)', 'Longitude'], t: 'num', min: 87, maxv: 93, pub: 1 },
  status: { k: 'status', l: ['অবস্থা', 'Status'], t: 'select', req: 1, o: opt(['live', 'প্রকাশিত', 'Live'], ['hidden', 'লুকানো', 'Hidden']), d: 'live' },
};
export const TABLES = {
  places: {
    title: 'সেবা ও ব্যবসা', list: ['name_bn', 'category', 'phone', 'area_path', 'status', 'source'], find: ['name_bn', 'name_en', 'phone'],
    fields: [
      F.name_bn, F.name_en,
      { k: 'category', l: ['ধরন', 'Type'], t: 'select', req: 1, o: catOptions, pub: 1 },
      F.area, F.phone,
      { k: 'address_bn', l: ['ঠিকানা', 'Address'], t: 'text', max: 200, pub: 1, h: ['রাস্তা, বাজার বা পরিচিত জায়গার নাম লিখুন', 'Road, market or a known landmark'] },
      { k: 'hours', l: ['খোলা থাকে', 'Opening hours'], t: 'text', max: 100, pub: 1, h: ['যেমন: সকাল ৯টা থেকে রাত ৮টা', 'For example: 9am to 8pm'] },
      { k: 'details', l: ['আরও তথ্য', 'More details'], t: 'long', max: 600, pub: 1 },
      { k: 'website', l: ['ওয়েবসাইট বা ফেসবুক পেজ', 'Website or Facebook page'], t: 'url', max: 200, pub: 1 },
      F.lat, F.lon,
      { k: 'approx', l: ['অবস্থান আনুমানিক', 'Position is approximate'], t: 'bool' },
      { k: 'verified_at', l: ['যাচাইয়ের তারিখ', 'Checked on'], t: 'date' },
      { k: 'featured_until', l: ['ফিচার্ড থাকবে (তারিখ পর্যন্ত)', 'Featured until'], t: 'date' },
      F.status,
    ],
  },
  areas: {
    title: 'গ্রাম ও এলাকা', list: ['name_bn', 'name_en', 'kind', 'path'], find: ['name_bn', 'name_en', 'path'],
    fields: [
      F.name_bn, { ...F.name_en, req: 1, h: ['পেজের লিংক এই নাম দিয়ে হবে', 'Used for the page link'] },
      { k: 'kind', l: ['ধরন', 'Type'], t: 'select', req: 1, o: opt(['village', 'গ্রাম', 'Village'], ['pourashava', 'পৌরসভা', 'Municipality'], ['union', 'ইউনিয়ন', 'Union']), d: 'village', once: 1 },
      { k: 'parent_id', l: ['কোন ইউনিয়ন / উপজেলার ভেতরে', 'Inside which union / upazila'], t: 'area', req: 1, pub: 1, once: 1 },
      F.lat, F.lon, { k: 'url', l: ['সরকারি ওয়েবসাইট', 'Official website'], t: 'url', max: 200 },
    ],
  },
  notices: {
    title: 'গ্রামের নোটিশ', list: ['title', 'area_path', 'date', 'expires_at', 'status'], find: ['title'],
    fields: [
      { k: 'title', l: ['নোটিশের শিরোনাম', 'Notice title'], t: 'text', req: 1, max: 120, pub: 1 },
      { k: 'body', l: ['বিস্তারিত', 'Details'], t: 'long', max: 1000, pub: 1 }, F.area,
      { k: 'contact', l: ['যোগাযোগের নম্বর', 'Contact number'], t: 'tel', max: 20, pub: 1 },
      { k: 'date', l: ['তারিখ', 'Date'], t: 'date', req: 1, d: 'today', pub: 1 },
      { k: 'expires_at', l: ['কত তারিখ পর্যন্ত দেখাবে', 'Show until'], t: 'date', req: 1, d: '+14', pub: 1 }, F.status,
    ],
  },
  prices: {
    title: 'বাজার দর', list: ['item', 'price', 'unit', 'market', 'date', 'status'], find: ['item', 'market'],
    fields: [
      { k: 'item', l: ['পণ্য', 'Item'], t: 'text', req: 1, max: 60, pub: 1, h: ['যেমন: মোটা চাল', 'For example: coarse rice'] },
      { k: 'price', l: ['দাম (টাকা)', 'Price (Taka)'], t: 'num', req: 1, min: 0.5, maxv: 1000000, pub: 1 },
      { k: 'price_max', l: ['সর্বোচ্চ দাম (থাকলে)', 'Highest price (if a range)'], t: 'num', min: 0.5, maxv: 1000000, pub: 1 },
      { k: 'unit', l: ['একক', 'Unit'], t: 'select', req: 1, o: opt(['কেজি', 'কেজি', 'kg'], ['লিটার', 'লিটার', 'litre'], ['ডজন', 'ডজন', 'dozen'], ['হালি', 'হালি', '4 pieces'], ['পিস', 'পিস', 'piece'], ['মণ', 'মণ', 'maund']), pub: 1 },
      { k: 'market', l: ['কোন বাজার', 'Market'], t: 'text', req: 1, max: 80, pub: 1 }, F.area,
      { k: 'date', l: ['কোন দিনের দাম', 'Price date'], t: 'date', req: 1, d: 'today', pub: 1 }, F.status,
    ],
  },
  donors: {
    title: 'রক্তদাতা', list: ['name', 'blood_group', 'phone', 'area_path', 'last_donated', 'status'], find: ['name', 'phone'],
    fields: [
      { k: 'name', l: ['নাম', 'Name'], t: 'text', req: 1, max: 80, pub: 1 },
      { k: 'blood_group', l: ['রক্তের গ্রুপ', 'Blood group'], t: 'select', req: 1, o: opt(...BLOOD), pub: 1 },
      { ...F.phone, req: 1 }, F.area,
      { k: 'last_donated', l: ['শেষ কবে রক্ত দিয়েছেন', 'Last donated on'], t: 'date', pub: 1 },
      { k: 'consent', l: ['আমার বয়স ১৮ বা বেশি। আমার নাম ও নম্বর এই সাইটে দেখাতে আমি রাজি।', 'I am 18 or older and agree to show my name and number on this site.'], t: 'bool', req: 1, pub: 1 }, F.status,
    ],
  },
  sponsors: {
    title: 'স্পনসর বিজ্ঞাপন', list: ['title', 'area_path', 'starts_at', 'ends_at', 'status'], find: ['title'],
    fields: [
      { k: 'title', l: ['বিজ্ঞাপনের শিরোনাম', 'Ad title'], t: 'text', req: 1, max: 80 },
      { k: 'body', l: ['এক-দুই লাইনের লেখা', 'Short text'], t: 'long', max: 200 }, F.phone,
      { k: 'link', l: ['লিংক', 'Link'], t: 'url', max: 200 },
      { ...F.area, l: ['কোন এলাকায় দেখাবে (ভেতরের সব পেজসহ)', 'Shown in this area and everything inside it'] },
      { k: 'starts_at', l: ['শুরু', 'Starts'], t: 'date', req: 1, d: 'today' },
      { k: 'ends_at', l: ['শেষ', 'Ends'], t: 'date', req: 1, d: '+30' }, F.status,
    ],
  },
  payments: {
    title: 'পেমেন্ট খাতা', list: ['paid_at', 'payer_name', 'method', 'amount', 'purpose', 'valid_until'], find: ['payer_name', 'payer_phone', 'trxid'],
    fields: [
      { k: 'payer_name', l: ['কে দিয়েছেন', 'Paid by'], t: 'text', req: 1, max: 80 },
      { k: 'payer_phone', l: ['তার নম্বর', 'Payer phone'], t: 'tel', max: 20 },
      { k: 'method', l: ['মাধ্যম', 'Method'], t: 'select', req: 1, o: opt(['bkash', 'bKash', 'bKash'], ['nagad', 'Nagad', 'Nagad'], ['cash', 'নগদ টাকা', 'Cash']) },
      { k: 'trxid', l: ['ট্রানজেকশন আইডি (TrxID)', 'TrxID'], t: 'text', max: 40, h: ['একই TrxID দুইবার নেওয়া হবে না', 'The same TrxID cannot be used twice'] },
      { k: 'amount', l: ['টাকা', 'Amount'], t: 'num', req: 1, min: 1, maxv: 10000000 },
      { k: 'purpose', l: ['কীসের জন্য', 'For'], t: 'select', req: 1, o: opt(['featured', 'ফিচার্ড পিন', 'Featured pin'], ['sponsor', 'স্পনসর বিজ্ঞাপন', 'Sponsor slot'], ['other', 'অন্যান্য', 'Other']) },
      { k: 'place_id', l: ['ব্যবসার আইডি', 'Place ID'], t: 'int', h: ['দিলে "মেয়াদ শেষ" তারিখ পর্যন্ত ব্যবসাটি নিজে থেকেই ফিচার্ড হবে', 'If given, the place is featured until the end date'] },
      { k: 'sponsor_id', l: ['বিজ্ঞাপনের আইডি', 'Sponsor ID'], t: 'int' },
      { k: 'paid_at', l: ['তারিখ', 'Date'], t: 'date', req: 1, d: 'today' },
      { k: 'valid_until', l: ['মেয়াদ শেষ', 'Valid until'], t: 'date', d: '+30' },
      { k: 'note', l: ['নোট', 'Note'], t: 'long', max: 300 },
    ],
  },
};
export const SETTINGS = [
  { k: 'owner_name', l: ['সাইটের মালিকের নাম', 'Site owner'], t: 'text', max: 80 },
  { k: 'contact_phone', l: ['যোগাযোগের নম্বর', 'Contact phone'], t: 'tel', max: 20 },
  { k: 'contact_email', l: ['যোগাযোগের ইমেইল', 'Contact email'], t: 'text', max: 100 },
  { k: 'bkash_number', l: ['বিকাশ নম্বর', 'bKash number'], t: 'tel', max: 20 },
  { k: 'nagad_number', l: ['নগদ নম্বর', 'Nagad number'], t: 'tel', max: 20 },
  { k: 'price_featured', l: ['ফিচার্ড পিন: মাসে কত টাকা', 'Featured pin, Taka per month'], t: 'num', min: 0, maxv: 1000000 },
  { k: 'price_sponsor', l: ['স্পনসর বিজ্ঞাপন: মাসে কত টাকা', 'Sponsor slot, Taka per month'], t: 'num', min: 0, maxv: 1000000 },
  { k: 'site_notice', l: ['সব পেজের ওপরে জরুরি ঘোষণা', 'Urgent notice on every page'], t: 'text', max: 200 },
];
// Public forms. table = where an approved entry goes.
export const FORMS = {
  place: { table: 'places', title: ['সেবা বা প্রতিষ্ঠান যোগ করুন', 'Add a service'], hide: ['name_en', 'website'] },
  business: { table: 'places', title: ['আপনার ব্যবসা যোগ করুন, ফ্রি', 'List your business, free'], hide: ['category', 'name_en'], set: { category: 'business' } },
  village: { table: 'areas', title: ['গ্রামের নাম যোগ করুন', 'Add a village'], set: { kind: 'village' } },
  price: { table: 'prices', title: ['বাজার দর জানান', 'Report a market price'] },
  notice: { table: 'notices', title: ['গ্রামের নোটিশ দিন', 'Post a village notice'] },
  donor: { table: 'donors', title: ['রক্তদাতা হিসেবে নাম দিন', 'Register as a blood donor'] },
};
export const CORRECTION = [
  { k: 'message', l: ['কী ভুল আছে?', 'What is wrong?'], t: 'long', req: 1, max: 600 },
  { ...F.name_bn, req: 0, l: ['সঠিক নাম (জানা থাকলে)', 'Correct name'] },
  { ...F.phone, l: ['সঠিক ফোন নম্বর', 'Correct phone'] },
  { k: 'address_bn', l: ['সঠিক ঠিকানা', 'Correct address'], t: 'text', max: 200 }, F.lat, F.lon,
];
export const TAKEDOWN = [
  { k: 'link', l: ['কোন পেজ বা তথ্য সরাতে চান (লিংক)', 'Which page or information (link)'], t: 'text', req: 1, max: 300 },
  { k: 'reason', l: ['কেন সরানো দরকার', 'Why it should be removed'], t: 'long', req: 1, max: 1000 },
  { k: 'name', l: ['আপনার নাম', 'Your name'], t: 'text', req: 1, max: 80 },
];

const bn2en = (s) => s.replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d));
export const dayBD = (add = 0) => new Date(Date.now() + 6 * 3600e3 + add * 864e5).toISOString().slice(0, 10);
export const defaultOf = (f) => (f.d === 'today' ? dayBD() : /^\+\d+$/.test(f.d || '') ? dayBD(+f.d) : f.d ?? '');

// Returns { value } or { error: [bn, en] }
export function clean(f, raw) {
  let v = raw == null ? '' : String(raw).normalize('NFC').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim();
  const bad = (bn, en) => ({ error: [`${f.l[0]}: ${bn}`, `${f.l[1]}: ${en}`] });
  if (f.t === 'bool') {
    const on = ['1', 'true', 'on'].includes(v) ? 1 : 0;
    return f.req && !on ? bad('টিক দিতে হবে', 'must be ticked') : { value: on };
  }
  if (!v) return f.req ? bad('লিখতে হবে', 'is required') : { value: ['num', 'int', 'area'].includes(f.t) ? null : '' };
  if (f.max && v.length > f.max) return bad(`${f.max} অক্ষরের বেশি হবে না`, `must be under ${f.max} characters`);
  if (['num', 'int', 'area'].includes(f.t)) {
    const n = Number(bn2en(v).replace(/,/g, ''));
    if (!Number.isFinite(n) || (f.t !== 'num' && (!Number.isInteger(n) || n < 1))) return bad('সংখ্যা ঠিক নেই', 'is not a valid number');
    if ((f.min != null && n < f.min) || (f.maxv != null && n > f.maxv)) return bad('সংখ্যাটি সীমার বাইরে', 'is out of range');
    return { value: n };
  }
  if (f.t === 'tel') {
    v = bn2en(v).replace(/[^\d+]/g, '').replace(/^(\+?88)(?=0)/, '');
    return /^(\d{3,5}|0\d{8,10}|\+\d{8,15})$/.test(v) ? { value: v } : bad('নম্বরটি ঠিক নেই', 'is not a valid phone number');
  }
  if (f.t === 'date') {
    v = bn2en(v);
    return /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v) ? { value: v } : bad('তারিখ ঠিক নেই', 'is not a valid date');
  }
  if (f.t === 'select') return f.o.some((o) => o[0] === v) ? { value: v } : bad('তালিকা থেকে বেছে নিন', 'choose from the list');
  if (f.t === 'url') {
    if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
    try { const u = new URL(v); if (/^https?:$/.test(u.protocol) && u.hostname.includes('.')) return { value: u.href }; } catch {}
    return bad('লিংক ঠিক নেই', 'is not a valid link');
  }
  return { value: v };
}
export function cleanAll(fields, data) {
  const values = {}, errors = [];
  for (const f of fields) { const r = clean(f, data[f.k]); if (r.error) errors.push(r.error); else values[f.k] = r.value; }
  return { values, errors };
}
export const publicFields = (kind) => {
  const s = FORMS[kind];
  return TABLES[s.table].fields.filter((f) => f.pub && !(s.hide || []).includes(f.k));
};
