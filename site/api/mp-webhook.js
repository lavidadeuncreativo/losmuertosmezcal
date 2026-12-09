const crypto = require('crypto');
const { json, readBody } = require('./_lib');
// Mercado Pago avisa aquí cada cambio de pago. Consultamos el pago y actualizamos el pedido en Supabase.
module.exports = async (req, res) => {
  const body = await readBody(req).catch(() => ({}));
  const id = (body.data && body.data.id) || (req.query && (req.query['data.id'] || req.query.id));
  const type = body.type || (req.query && req.query.type) || body.topic;
  const token = process.env.MP_ACCESS_TOKEN, url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!id || type !== 'payment' || !token || !/^\d{1,20}$/.test(String(id))) return json(res, 200, { ok: true });
  /* Firma de Mercado Pago (x-signature). Si configuras MP_WEBHOOK_SECRET en Vercel, se rechaza todo aviso que no venga firmado por Mercado Pago. */
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (secret) {
    const sig = String(req.headers['x-signature'] || ''), rid = String(req.headers['x-request-id'] || '');
    const parts = Object.fromEntries(sig.split(',').map((x) => x.trim().split('=')));
    const manifest = `id:${String(id).toLowerCase()};request-id:${rid};ts:${parts.ts};`;
    const calc = crypto.createHmac('sha256', secret).update(manifest).digest('hex');
    const ok = parts.v1 && parts.v1.length === calc.length && crypto.timingSafeEqual(Buffer.from(parts.v1), Buffer.from(calc));
    if (!ok) return json(res, 401, { error: 'Firma no válida' });
  }
  const r = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } });
  const p = await r.json().catch(() => ({}));
  if (p.external_reference && url && key) {
    const status = p.status === 'approved' ? 'nuevo' : p.status === 'rejected' ? 'pago_rechazado' : 'pendiente_pago';
    await fetch(`${url}/rest/v1/orders?reference=eq.${encodeURIComponent(p.external_reference)}`, { method: 'PATCH', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, mp_payment_id: String(p.id), total: p.transaction_amount, customer_email: p.payer && p.payer.email, paid_at: p.date_approved || null }) }).catch(() => {});
  }
  return json(res, 200, { ok: true });
};
