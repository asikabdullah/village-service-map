import { context, json, page, layout, h } from './html.js';
import { sentPage } from './pages.js';
import { overLimit } from './db.js';
import { FORMS, CORRECTION, TAKEDOWN, publicFields, cleanAll, clean, dayBD } from '../public/static/schema.js';

const MAX = 20000;
export async function readForm(req) {
  if (Number(req.headers.get('content-length') || 0) > MAX) return null;
  const body = await req.text();
  if (body.length > MAX) return null;
  return Object.fromEntries(new URLSearchParams(body));
}
export async function submit(req, env, url) {
  const d = await readForm(req), js = req.headers.get('accept')?.includes('application/json');
  const c = context(req, env, new URL(d?.lang === 'en' ? '/en/add' : '/add', url));
  const reply = (errors) => (js ? json(errors ? { errors: errors.map(c.p) } : { ok: true }, errors ? 400 : 200) : sentPage(c, errors));
  if (!d) return reply([['লেখা বেশি বড় হয়ে গেছে', 'The text is too long']]);
  // Bots fill the hidden field, or send within two seconds of opening the page. They get a normal looking answer.
  if (d.homepage || (d.started && Date.now() - Number(d.started) < 2000)) return reply();
  const form = d.form;
  const fields = form === 'correction' ? CORRECTION : form === 'takedown' ? TAKEDOWN : FORMS[form] ? publicFields(form) : null;
  if (!fields) return reply([['ফর্মটি ঠিক নেই', 'Unknown form']]);
  const { values, errors } = cleanAll(fields.map((f) => (f.t === 'area' ? { ...f, req: 0 } : f)), d);
  const areaKey = fields.find((f) => f.t === 'area')?.k;
  if (areaKey) {
    values.area_text = String(d.area_text || '').slice(0, 120).trim();
    if (!values[areaKey] && !values.area_text) errors.push(['এলাকা: লিখতে হবে', 'Area: is required']);
    if (values[areaKey] && !(await env.DB.prepare('SELECT 1 FROM areas WHERE id = ? AND level > 1').bind(values[areaKey]).first())) values[areaKey] = null;
  }
  if (form === 'correction') {
    values.place_id = Number(d.place_id);
    if (!(await env.DB.prepare('SELECT 1 FROM places WHERE id = ?').bind(values.place_id || 0).first())) errors.push(['সেবাটি পাওয়া যায়নি', 'Service not found']);
  }
  if ((values.lat == null) !== (values.lon == null)) values.lat = values.lon = null;
  if (form === 'price' && values.date > dayBD()) errors.push(['আগামী দিনের দাম দেওয়া যাবে না', 'The price date cannot be in the future']);
  const s = clean({ k: 'sender', l: ['আপনার নম্বর', 'Your number'], t: 'tel', max: 20 }, d.sender);
  if (s.error) errors.push(s.error);
  if (errors.length) return reply(errors);
  if (await overLimit(env, req, 'submit', 15)) return reply([['আজ অনেকগুলো পাঠিয়েছেন। কাল আবার চেষ্টা করুন।', 'You have sent many entries today. Please try again tomorrow.']]);
  await env.DB.prepare('INSERT INTO submissions (kind, area_id, payload, sender) VALUES (?, ?, ?, ?)').bind(form, areaKey ? values[areaKey] ?? null : null, JSON.stringify(values), s.value).run();
  return reply();
}
export async function donorPhone(req, env, url, id) {
  const js = req.headers.get('accept')?.includes('application/json'), c = context(req, env, new URL('/', url));
  const say = (status, data, text) => (js ? json(data, status) : page(c, layout(c, { title: c.t('রক্তদাতার নম্বর', 'Donor number'), noindex: true, alt: false, body: h`<div class="wrap stack narrow"><h1>${text}</h1></div>` }), { status, cache: 0 }));
  if (await overLimit(env, req, 'donor', 12)) return say(429, { error: 'limit' }, c.t('আজ অনেক নম্বর দেখেছেন। জরুরি হলে ৯৯৯ বা কাছের হাসপাতালে ফোন করুন।', 'Daily limit reached. In an emergency call 999 or the nearest hospital.'));
  const d = await env.DB.prepare("SELECT phone FROM donors WHERE id = ? AND status = 'live' AND consent = 1").bind(id).first();
  return d ? say(200, { phone: d.phone }, h`<a href="tel:${d.phone}">${d.phone}</a>`) : say(404, { error: 'gone' }, c.t('নম্বরটি আর নেই', 'This number is no longer listed'));
}
