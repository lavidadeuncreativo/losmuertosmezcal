/* Panel de pedidos: sesión, estados, paqueterías y fotos de envío.
   - Entrada con la contraseña PANEL_PASSWORD (Secret en Cloudflare). Nunca está en el código.
   - La sesión es una cookie HttpOnly firmada con HMAC; si cambias la contraseña, todas las sesiones se cierran.
   - Las fotos viven en Supabase Storage, en un bucket privado "envios". Solo se ven a través de /api/foto. */
const crypto = require('crypto');
const { sb, sbHeaders } = require('./_lib');

const DAYS = 30;
const pass = () => String(process.env.PANEL_PASSWORD || '').trim();
const skey = () => crypto.createHash('sha256').update('lm-panel|' + pass() + '|' + String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()).digest();
const sign = (v) => crypto.createHmac('sha256', skey()).update(v).digest('hex').slice(0, 40);
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

const cookies = (req) => Object.fromEntries(String(req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((p) => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const session = (req) => {
  if (!pass()) return false;
  const c = cookies(req).lm_panel || '';
  const [exp, sig] = c.split('.');
  return !!(exp && sig && Number(exp) > Date.now() / 1000 && eq(sig, sign(exp)));
};
const setSession = (res) => {
  const exp = String(Math.floor(Date.now() / 1000) + DAYS * 86400);
  res.setHeader('Set-Cookie', `lm_panel=${exp}.${sign(exp)}; Path=/api; Max-Age=${DAYS * 86400}; HttpOnly; Secure; SameSite=Strict`);
};
const clearSession = (res) => res.setHeader('Set-Cookie', 'lm_panel=; Path=/api; Max-Age=0; HttpOnly; Secure; SameSite=Strict');
const checkPassword = (p) => !!pass() && pass().length >= 10 && eq(crypto.createHash('sha256').update(String(p || '')).digest('hex'), crypto.createHash('sha256').update(pass()).digest('hex'));

/* Estados que maneja el panel. Las etiquetas "cliente" son las que ve el comprador en su página de seguimiento. */
const STATUS = {
  pendiente_pago: { panel: 'Sin pagar', cliente: 'Esperando tu pago' },
  nuevo: { panel: 'Nuevo', cliente: 'Recibimos tu pedido' },
  preparando: { panel: 'Preparando', cliente: 'Estamos preparando tu pedido' },
  enviado: { panel: 'Enviado', cliente: 'Va en camino' },
  entregado: { panel: 'Entregado', cliente: 'Entregado' },
  cancelado: { panel: 'Cancelado', cliente: 'Pedido cancelado' },
  pago_rechazado: { panel: 'Pago rechazado', cliente: 'El pago no pasó' },
  expirado: { panel: 'Pago vencido', cliente: 'El pago venció' }
};
const SETTABLE = ['nuevo', 'preparando', 'enviado', 'entregado', 'cancelado'];
/* Inventario: lo que se cuenta en bodega. Precio = el sugerido para una venta manual (se puede cambiar en cada venta). */
const SKUS = {
  negra: { name: 'Etiqueta Negra · Espadín', note: 'con marbete', price: 680 },
  blanca: { name: 'Etiqueta Blanca · Cuishé', note: 'con marbete', price: 1100 },
  espadin_sin: { name: 'Espadín sin marbete', note: 'solo conocidos, nunca en la página', price: 500 },
  ceramica: { name: 'Botella de cerámica', note: 'pintada a mano', price: 1350 }
};
const PAID = ['nuevo', 'preparando', 'enviado', 'entregado', 'confirmado', 'programado'];

/* Paqueterías. Solo se arma liga directa cuando el formato es conocido; si no, se muestra el número para copiarlo
   o la liga que pegues a mano en el panel. */
const CARRIERS = {
  Tresguerras: null,
  Estafeta: null,
  Paquetexpress: null,
  DHL: (n) => `https://www.dhl.com/mx-es/home/rastreo.html?tracking-id=${encodeURIComponent(n)}`,
  FedEx: (n) => `https://www.fedex.com/fedextrack/?trknbr=${encodeURIComponent(n)}`,
  'Entrega personal': null,
  Otra: null
};
const trackUrl = (o) => {
  if (o.tracking_url && /^https:\/\//.test(o.tracking_url)) return o.tracking_url;
  const f = CARRIERS[o.carrier]; return f && o.tracking_number ? f(o.tracking_number) : '';
};

const REF = /^LM-[A-Z0-9]{4,20}$/;
const TOKEN = /^[A-Za-z0-9_-]{20,40}$/;
const newToken = () => crypto.randomBytes(18).toString('base64url');

const getOrder = async (ref, select = '*') => {
  if (!REF.test(ref)) return null;
  const r = await sb(`orders?reference=eq.${encodeURIComponent(ref)}&select=${select}&limit=1`, { prefer: '' });
  return r.ok && Array.isArray(r.data) ? r.data[0] || null : null;
};
const byToken = async (t, select = '*') => {
  if (!TOKEN.test(t)) return null;
  const r = await sb(`orders?track_token=eq.${encodeURIComponent(t)}&select=${select}&limit=1`, { prefer: '' });
  return r.ok && Array.isArray(r.data) ? r.data[0] || null : null;
};
const patchOrder = (ref, body) => sb(`orders?reference=eq.${encodeURIComponent(ref)}`, { method: 'PATCH', body, prefer: 'return=representation' });

/* ---- Supabase Storage (bucket privado "envios") ---- */
const BUCKET = 'envios';
const stBase = () => String(process.env.SUPABASE_URL || '').trim().replace(/\/$/, '') + '/storage/v1';
const stKey = () => String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
const ensureBucket = async () => {
  await fetch(`${stBase()}/bucket`, { method: 'POST', headers: sbHeaders(stKey(), { 'Content-Type': 'application/json' }), body: JSON.stringify({ id: BUCKET, name: BUCKET, public: false, file_size_limit: 3 * 1024 * 1024, allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp'] }) }).catch(() => null);
};
const upload = async (path, bytes, type) => {
  const put = () => fetch(`${stBase()}/object/${BUCKET}/${path}`, { method: 'POST', headers: sbHeaders(stKey(), { 'Content-Type': type, 'x-upsert': 'true', 'Cache-Control': '3600' }), body: bytes }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));
  let r = await put();
  if (!r.ok) { await ensureBucket(); r = await put(); }
  return { ok: r.ok, status: r.status, text: r.ok ? '' : (await r.text()).slice(0, 200) };
};
const download = async (path) => {
  const r = await fetch(`${stBase()}/object/${BUCKET}/${path}`, { headers: sbHeaders(stKey()) }).catch(() => null);
  if (!r || !r.ok) return null;
  return { type: r.headers.get('content-type') || 'image/jpeg', bytes: new Uint8Array(await r.arrayBuffer()) };
};
const remove = (path) => fetch(`${stBase()}/object/${BUCKET}`, { method: 'DELETE', headers: sbHeaders(stKey(), { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: [path] }) }).catch(() => null);

module.exports = { SKUS, PAID, session, setSession, clearSession, checkPassword, pass, STATUS, SETTABLE, CARRIERS, trackUrl, REF, TOKEN, newToken, getOrder, byToken, patchOrder, upload, download, remove, cookies };
