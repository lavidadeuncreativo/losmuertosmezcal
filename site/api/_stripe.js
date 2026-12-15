/* Stripe sin librerías: llamadas directas a su API (formularios) y verificación de la firma de los avisos (webhooks).
   Las llaves viven solo en Vercel: STRIPE_SECRET_KEY y STRIPE_WEBHOOK_SECRET. Nunca en el código ni en el navegador. */
const crypto = require('crypto');

/* convierte {a:{b:[1,2]}} en a[b][0]=1&a[b][1]=2, como lo pide la API de Stripe */
const form = (obj, prefix = '', out = []) => {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') form(v, key, out);
    else out.push(encodeURIComponent(key) + '=' + encodeURIComponent(String(v)));
  }
  return out.join('&');
};

const stripe = async (path, { method = 'GET', body, query } = {}) => {
  const key = String(process.env.STRIPE_SECRET_KEY || '').trim();
  const url = `https://api.stripe.com/v1/${path}${query ? '?' + form(query) : ''}`;
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/x-www-form-urlencoded', 'Stripe-Version': '2024-06-20' },
    body: body ? form(body) : undefined
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, data: j };
};

/* Firma "Stripe-Signature: t=...,v1=..." = HMAC-SHA256 de "t.cuerpo" con el secreto del webhook. Tolerancia de 5 minutos. */
const verify = (raw, header, secret, tolerance = 300) => {
  if (!header || !secret) return false;
  const parts = String(header).split(',').map((x) => x.trim().split('='));
  const t = (parts.find(([k]) => k === 't') || [])[1];
  const sigs = parts.filter(([k]) => k === 'v1').map(([, v]) => v);
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > tolerance) return false;
  const calc = crypto.createHmac('sha256', secret).update(`${t}.${raw}`, 'utf8').digest('hex');
  return sigs.some((s) => s.length === calc.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(calc)));
};

const rawBody = (req, limit = 256 * 1024) => new Promise((ok, bad) => {
  let size = 0; const chunks = [];
  req.on('data', (c) => { size += c.length; if (size > limit) { bad(new Error('grande')); req.destroy(); } else chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)); });
  req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')));
  req.on('error', bad);
});

module.exports = { stripe, verify, rawBody, form };
