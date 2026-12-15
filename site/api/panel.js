/* API del panel de pedidos (losmuertosmezcal.mx/panel). Todo entra por POST { action, ... }.
   Solo responde con sesión válida, salvo "login". */
const { json, sb, sameSite, limited, ipOf, clean } = require('./_lib');
const P = require('./_panel');

const readBig = async (req, max) => {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = ''; for await (const c of req) { raw += c; if (raw.length > max) throw new Error('too big'); }
  try { return JSON.parse(raw || '{}'); } catch (e) { return null; }
};

const LIST_FIELDS = 'reference,status,created_at,paid_at,total,shipping_cost,customer_name,customer_phone,items,carrier,tracking_number,shipped_at,delivered_at,notes,internal_note';
const nowIso = () => new Date().toISOString();
const addHistory = (o, entry) => [...(Array.isArray(o.history) ? o.history : []), { at: nowIso(), ...entry }].slice(-60);

/* lo que el panel recibe de un pedido (sin datos internos de Stripe que no se usan) */
const view = (o) => {
  const photos = (Array.isArray(o.photos) ? o.photos : []).map((p, i) => ({ i, kind: p.kind || 'paquete', at: p.at }));
  return {
    reference: o.reference, status: o.status, created_at: o.created_at, paid_at: o.paid_at, total: o.total, shipping_cost: o.shipping_cost,
    items: o.items || [], discount_code: o.discount_code, next_coupon: o.next_coupon,
    customer_name: o.customer_name, customer_email: o.customer_email, customer_phone: o.customer_phone, shipping_address: o.shipping_address,
    notes: o.notes, internal_note: o.internal_note || '', carrier: o.carrier || '', tracking_number: o.tracking_number || '', tracking_url: o.tracking_url || '',
    tracking_link: P.trackUrl(o), shipped_at: o.shipped_at, delivered_at: o.delivered_at, stripe_payment_intent: o.stripe_payment_intent,
    track_token: o.track_token || '', photos, history: Array.isArray(o.history) ? o.history : []
  };
};

/* se asegura de que el pedido tenga su liga privada de seguimiento */
const withToken = async (o) => {
  if (o.track_token) return o;
  const t = P.newToken();
  const r = await P.patchOrder(o.reference, { track_token: t });
  return r.ok && Array.isArray(r.data) && r.data[0] ? r.data[0] : { ...o, track_token: '' };
};

const A = {
  async login(body, req, res) {
    if (!P.pass()) return json(res, 503, { error: 'Falta configurar la contraseña del panel (PANEL_PASSWORD en Cloudflare).' });
    if (limited('panel-login:' + ipOf(req), 6, 15 * 60 * 1000)) return json(res, 429, { error: 'Demasiados intentos. Espera 15 minutos.' });
    if (!P.checkPassword(body.password)) return json(res, 401, { error: 'Contraseña incorrecta.' });
    P.setSession(res); return json(res, 200, { ok: true });
  },
  async logout(body, req, res) { P.clearSession(res); return json(res, 200, { ok: true }); },
  async me(body, req, res) { return json(res, 200, { ok: true, carriers: Object.keys(P.CARRIERS), status: P.STATUS, settable: P.SETTABLE }); },

  async list(body, req, res) {
    const r = await sb(`orders?select=${LIST_FIELDS}&order=created_at.desc&limit=500`, { prefer: '' });
    if (r.missing) return json(res, 503, { error: 'La base de datos no está conectada.' });
    if (!r.ok) return json(res, 502, { error: 'No se pudieron leer los pedidos.', detail: r.status });
    return json(res, 200, { ok: true, orders: r.data || [] });
  },

  async get(body, req, res) {
    let o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    o = await withToken(o);
    return json(res, 200, { ok: true, order: view(o) });
  },

  async status(body, req, res) {
    const st = clean(body.status, 20);
    if (!P.SETTABLE.includes(st)) return json(res, 400, { error: 'Estado no válido.' });
    const o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    if (o.status === 'pendiente_pago' && st !== 'cancelado') return json(res, 409, { error: 'Este pedido no está pagado. Revisa en Stripe antes de moverlo.' });
    const patch = { status: st, history: addHistory(o, { status: st }) };
    if (st === 'enviado' && !o.shipped_at) patch.shipped_at = nowIso();
    if (st === 'entregado' && !o.delivered_at) patch.delivered_at = nowIso();
    const r = await P.patchOrder(o.reference, patch);
    if (!r.ok) return json(res, 502, { error: 'No se guardó el cambio.' });
    return json(res, 200, { ok: true, order: view(r.data[0]) });
  },

  async envio(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    const carrier = clean(body.carrier, 40), url = clean(body.tracking_url, 400);
    if (url && !/^https:\/\/[^\s]+$/.test(url)) return json(res, 400, { error: 'La liga de rastreo debe empezar con https://' });
    const patch = { carrier: carrier || null, tracking_number: clean(body.tracking_number, 60).replace(/\s+/g, '') || null, tracking_url: url || null };
    if (patch.tracking_number && patch.tracking_number !== o.tracking_number) patch.history = addHistory(o, { guia: `${carrier} ${patch.tracking_number}` });
    const r = await P.patchOrder(o.reference, patch);
    if (!r.ok) return json(res, 502, { error: 'No se guardó la guía.' });
    return json(res, 200, { ok: true, order: view(r.data[0]) });
  },

  async nota(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30), 'reference');
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    const r = await P.patchOrder(o.reference, { internal_note: clean(body.note, 1000) || null });
    if (!r.ok) return json(res, 502, { error: 'No se guardó la nota.' });
    return json(res, 200, { ok: true, order: view(r.data[0]) });
  },

  async foto(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
    if (!m) return json(res, 400, { error: 'La foto no se pudo leer. Intenta con otra.' });
    const bytes = Buffer.from(m[3], 'base64');
    if (bytes.length > 3 * 1024 * 1024) return json(res, 413, { error: 'La foto pesa demasiado.' });
    const photos = Array.isArray(o.photos) ? o.photos : [];
    if (photos.length >= 8) return json(res, 400, { error: 'Máximo 8 fotos por pedido.' });
    const kind = body.kind === 'guia' ? 'guia' : 'paquete';
    const path = `${o.reference}/${Date.now()}-${kind}.${m[2] === 'jpeg' ? 'jpg' : m[2]}`;
    const up = await P.upload(path, bytes, m[1]);
    if (!up.ok) return json(res, 502, { error: 'No se pudo guardar la foto.', detail: up.status });
    const r = await P.patchOrder(o.reference, { photos: [...photos, { path, kind, at: nowIso() }] });
    if (!r.ok) { await P.remove(path); return json(res, 502, { error: 'La foto subió pero no quedó ligada al pedido.' }); }
    return json(res, 200, { ok: true, order: view(await withToken(r.data[0])) });
  },

  async borrar_foto(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    const photos = Array.isArray(o.photos) ? o.photos : [], i = Number(body.i);
    if (!Number.isInteger(i) || !photos[i]) return json(res, 404, { error: 'Esa foto ya no existe.' });
    const r = await P.patchOrder(o.reference, { photos: photos.filter((_, k) => k !== i) });
    if (!r.ok) return json(res, 502, { error: 'No se borró la foto.' });
    await P.remove(photos[i].path);
    return json(res, 200, { ok: true, order: view(r.data[0]) });
  },

  async wa(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30), 'reference,history');
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    await P.patchOrder(o.reference, { history: addHistory(o, { wa: clean(body.kind, 20) }) });
    return json(res, 200, { ok: true });
  }
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  if (!sameSite(req)) return json(res, 403, { error: 'Petición no permitida.' });
  if (limited('panel:' + ipOf(req), 400, 10 * 60 * 1000)) return json(res, 429, { error: 'Demasiadas peticiones. Espera un momento.' });
  const body = await readBig(req, 4.5 * 1024 * 1024).catch(() => null);
  if (!body || typeof body !== 'object') return json(res, 400, { error: 'Datos no válidos.' });
  const fn = A[body.action];
  if (!fn) return json(res, 400, { error: 'Acción no válida.' });
  if (body.action !== 'login' && !P.session(req)) return json(res, 401, { error: 'Tu sesión terminó. Vuelve a entrar.', login: true });
  try { return await fn(body, req, res); } catch (e) { return json(res, 500, { error: 'Algo falló en el servidor.' }); }
};
