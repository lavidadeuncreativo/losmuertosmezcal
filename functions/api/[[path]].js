// Cloudflare Pages Functions: corre las mismas funciones de site/api (escritas para Vercel/Node)
// con un pequeño adaptador req/res. Así hay un solo código para las dos plataformas.
import asistente from '../../site/api/asistente.js';
import checkout from '../../site/api/checkout.js';
import cotizacion from '../../site/api/cotizacion.js';
import cupon from '../../site/api/cupon.js';
import envio from '../../site/api/envio.js';
import estado from '../../site/api/estado.js';
import expediente from '../../site/api/expediente.js';
import foto from '../../site/api/foto.js';
import mpWebhook from '../../site/api/mp-webhook.js';
import panel from '../../site/api/panel.js';
import pedido from '../../site/api/pedido.js';
import resenas from '../../site/api/resenas.js';
import ping from '../../site/api/ping.js';
import reporte from '../../site/api/reporte.js';
import review from '../../site/api/review.js';
import stripeWebhook from '../../site/api/stripe-webhook.js';
import subscribe from '../../site/api/subscribe.js';

const H = { asistente, checkout, cotizacion, cupon, envio, estado, expediente, foto, 'mp-webhook': mpWebhook, panel, pedido, ping, resenas, reporte, review, 'stripe-webhook': stripeWebhook, subscribe };

export async function onRequest({ request, env, params }) {
  const name = [].concat(params.path || []).join('/');
  const h = H[name];
  if (!h) return new Response(JSON.stringify({ error: 'No existe' }), { status: 404, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  // variables de Cloudflare → process.env (como en Vercel)
  globalThis.process = globalThis.process || { env: {} };
  process.env = process.env || {};
  // se limpian espacios o saltos de línea que a veces se pegan junto con las claves
  for (const [k, val] of Object.entries(env || {})) if (typeof val === 'string') process.env[k] = val.trim();
  const url = new URL(request.url);
  const raw = request.method === 'GET' || request.method === 'HEAD' ? '' : await request.text();
  const headers = {}; request.headers.forEach((val, k) => { headers[k] = val; });
  const ip = request.headers.get('cf-connecting-ip') || '';
  headers['x-forwarded-for'] = ip; headers.host = url.host; headers['x-forwarded-host'] = url.host;
  const ev = {}; let started = false;
  const start = () => { if (started) return; started = true; Promise.resolve().then(() => { if (raw && ev.data) ev.data(new TextEncoder().encode(raw)); if (ev.end) ev.end(); }); };
  const req = {
    method: request.method, url: url.pathname + url.search, headers, query: Object.fromEntries(url.searchParams), socket: { remoteAddress: ip },
    on(e, cb) { ev[e] = cb; start(); return req; }, destroy() {},
    async *[Symbol.asyncIterator]() { if (raw) yield raw; }
  };
  let status = 200, done; const out = new Headers(); const p = new Promise((r) => { done = r; });
  const res = {
    get statusCode() { return status; }, set statusCode(v) { status = v; },
    setHeader(k, val) { out.set(k, String(val)); }, getHeader(k) { return out.get(k); },
    end(b) { done(new Response(b == null ? null : b, { status, headers: out })); }
  };
  try { await h(req, res); } catch (e) { return new Response(JSON.stringify({ error: 'Error del servidor' }), { status: 500, headers: { 'Content-Type': 'application/json' } }); }
  return Promise.race([p, new Promise((r) => setTimeout(() => r(new Response(JSON.stringify({ error: 'Sin respuesta' }), { status: 504 })), 25000))]);
}
