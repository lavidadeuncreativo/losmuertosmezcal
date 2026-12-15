/* Stripe avisa aquí cuando un pago se completa, queda pendiente (OXXO), se acredita o falla.
   Se valida la firma con STRIPE_WEBHOOK_SECRET y se actualiza el pedido en Supabase con los datos de entrega.
   En Stripe → Developers → Webhooks, el destino es https://losmuertosmezcal.mx/api/stripe-webhook con los eventos:
   checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired */
const { json, sb } = require('./_lib');
const { finalize } = require('./_cupones');
const { verify, rawBody } = require('./_stripe');

const STATUS = {
  'checkout.session.completed': (s) => (s.payment_status === 'paid' ? 'nuevo' : 'pendiente_pago'),
  'checkout.session.async_payment_succeeded': () => 'nuevo',
  'checkout.session.async_payment_failed': () => 'pago_rechazado',
  'checkout.session.expired': () => 'cancelado'
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return json(res, 503, { error: 'Falta STRIPE_WEBHOOK_SECRET' });
  let raw;
  try { raw = await rawBody(req); } catch (e) { return json(res, 413, { error: 'Demasiado grande' }); }
  if (!verify(raw, req.headers['stripe-signature'], secret)) return json(res, 400, { error: 'Firma no válida' });
  let ev; try { ev = JSON.parse(raw); } catch (e) { return json(res, 400, { error: 'JSON no válido' }); }
  const fn = STATUS[ev.type];
  if (!fn) return json(res, 200, { ok: true, ignorado: ev.type });
  const s = ev.data && ev.data.object || {};
  const ref = s.client_reference_id || (s.metadata && s.metadata.reference);
  if (!ref || !process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return json(res, 200, { ok: true });
  const status = fn(s);
  let r;
  if (status === 'nuevo') {
    /* pago confirmado: guarda datos del comprador, activa su cupón de próxima compra y marca como usado el que haya aplicado */
    const f = await finalize(s, ev.created).catch(() => ({ ok: false }));
    r = { ok: f.ok };
  } else {
    r = await sb(`orders?reference=eq.${encodeURIComponent(ref)}&status=eq.pendiente_pago`, { method: 'PATCH', body: { status, stripe_session_id: s.id } });
    if (status !== 'pendiente_pago' && s.metadata && s.metadata.cupon_siguiente) await sb(`cupones?code=eq.${encodeURIComponent(s.metadata.cupon_siguiente)}&status=eq.pendiente`, { method: 'PATCH', body: { status: 'anulado' } });
  }
  /* si Supabase falla, respondemos 500 para que Stripe reintente el aviso más tarde */
  if (!r || !r.ok) return json(res, 500, { error: 'No se pudo guardar' });
  return json(res, 200, { ok: true });
};
