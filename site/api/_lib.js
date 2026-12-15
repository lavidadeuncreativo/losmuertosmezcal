const CATALOG = {
  blanca: { title: 'Los Muertos Mezcal · Etiqueta Blanca', env: 'PRICE_BLANCA', price: 1100 },
  negra: { title: 'Los Muertos Mezcal · Etiqueta Negra', env: 'PRICE_NEGRA', price: 680 },
  ceramica: { title: 'Los Muertos Mezcal · Cerámica pintada a mano', env: 'PRICE_CERAMICA_ESPADIN', price: 1350, custom: true, variants: { espadin: { env: 'PRICE_CERAMICA_ESPADIN', price: 1350 }, cuishe: { env: 'PRICE_CERAMICA_CUISHE', price: 1750 } } }
};
const LIMITS = { l1: 22, l2: 34, l3: 16, nota: 200 };
const json = (res, code, body) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.end(JSON.stringify(body)); };

/* ---- Seguridad de las APIs ----
   guard() se llama al inicio de cada endpoint público. Revisa:
   1) método POST, 2) que la petición venga de nuestro propio sitio (Origin/Referer),
   3) un límite de intentos por IP (por instancia; para un límite global usa Upstash o el firewall de Vercel),
   4) tamaño del cuerpo y JSON válido, 5) la trampa para bots (campo oculto "website"). */
const HITS = new Map();
const ipOf = (req) => String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim();
const sameSite = (req) => {
  const allowed = String(process.env.ALLOWED_ORIGINS || 'https://losmuertosmezcal.mx,https://www.losmuertosmezcal.mx').split(',').map((x) => x.trim()).filter(Boolean);
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const src = req.headers.origin || req.headers.referer || '';
  if (!src) return false;
  try { const u = new URL(src); return u.host === host || allowed.includes(u.origin) || (process.env.VERCEL_ENV !== 'production' && /\.vercel\.app$/.test(u.host)) || /^([a-z0-9-]+\.)?losmuertosmezcal\.pages\.dev$/.test(u.host); } catch (e) { return false; }
};
const limited = (key, max, windowMs) => {
  const now = Date.now(), arr = (HITS.get(key) || []).filter((t) => now - t < windowMs);
  arr.push(now); HITS.set(key, arr);
  if (HITS.size > 5000) for (const [k, v] of HITS) if (!v.length || now - v[v.length - 1] > windowMs) HITS.delete(k);
  return arr.length > max;
};
const guard = async (req, res, { max = 8, windowMs = 10 * 60 * 1000, name = 'api' } = {}) => {
  if (req.method !== 'POST') { json(res, 405, { error: 'Método no permitido' }); return null; }
  if (!sameSite(req)) { json(res, 403, { error: 'Petición no permitida.' }); return null; }
  if (limited(name + ':' + ipOf(req), max, windowMs)) { res.setHeader('Retry-After', '600'); json(res, 429, { error: 'Demasiados intentos. Espera unos minutos y vuelve a intentar.' }); return null; }
  const body = await readBody(req).catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) { json(res, 400, { error: 'Datos no válidos.' }); return null; }
  if (body.website) { json(res, 200, { ok: true, folio: 'EVYM-0000' }); return null; }
  return body;
};
const readBody = async (req) => {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = ''; for await (const c of req) { raw += c; if (raw.length > 20000) throw new Error('too big'); }
  try { return JSON.parse(raw || '{}'); } catch (e) { return {}; }
};
const supa = async (table, row) => {
  const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/$/, ''), key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key || /^sb_publishable_/.test(key)) return { ok: false, missing: true };
  const r = await fetch(`${url}/rest/v1/${table}`, { method: 'POST', headers: sbHeaders(key, { 'Content-Type': 'application/json', Prefer: 'return=minimal' }), body: JSON.stringify(row) });
  return { ok: r.ok, status: r.status, text: r.ok ? '' : await r.text() };
};
/* petición general a Supabase (GET, PATCH...) con la llave del servidor */
const sb = async (path, { method = 'GET', body, prefer = 'return=minimal' } = {}) => {
  const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/$/, ''), key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !key || /^sb_publishable_/.test(key)) return { ok: false, missing: true, data: null };
  const r = await fetch(`${url}/rest/v1/${path}`, { method, headers: sbHeaders(key, Object.assign({ 'Content-Type': 'application/json' }, prefer ? { Prefer: prefer } : {})), body: body ? JSON.stringify(body) : undefined }).catch((e) => ({ __e: String(e && e.message || e).slice(0, 120) }));
  if (!r || r.__e) return { ok: false, status: 0, data: null, error: r && r.__e };
  const t = await r.text(); let data = null; try { data = t ? JSON.parse(t) : null; } catch (e) {}
  return { ok: r.ok, status: r.status, data };
};
/* headers para Supabase: la clave nueva (sb_secret_...) va solo en apikey; la clásica (JWT eyJ...) también en Authorization */
const sbHeaders = (key, extra) => Object.assign({ apikey: key }, /^eyJ/.test(key) ? { Authorization: `Bearer ${key}` } : {}, extra);
const clean = (v, n) => String(v || '').trim().slice(0, n);
module.exports = { CATALOG, LIMITS, json, readBody, supa, sb, sbHeaders, clean, guard, ipOf, sameSite, limited };
