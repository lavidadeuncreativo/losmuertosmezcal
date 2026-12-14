/* Stripe avisa aquí cuando un pago se completa, queda pendiente (OXXO), se acredita o falla.
   Se valida la firma con STRIPE_WEBHOOK_SECRET y se actualiza el pedido en Supabase con los datos de entrega.
   En Stripe → Developers → Webhooks, el destino es https://losmuertosmezcal.mx/api/stripe-webhook con los eventos:
   checkout.session.completed, checkout.session.async_payment_succeeded, checkout.session.async_payment_failed, checkout.session.expired */
const { json } = require('./_lib');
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
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!ref || !url || !key) return json(res, 200, { ok: true });
  const cd = s.customer_details || {};
  const sd = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || {};
  const status = fn(s);
  const patch = {
    status,
    stripe_session_id: s.id,
    stripe_payment_intent: typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent && s.payment_intent.id) || null,
    total: typeof s.amount_total === 'number' ? s.amount_total / 100 : undefined,
    customer_name: sd.name || cd.name || undefined,
    customer_email: cd.email || undefined,
    customer_phone: cd.phone || undefined,
    shipping_address: sd.address ? { nombre: sd.name || cd.name || '', ...sd.address } : undefined,
    paid_at: status === 'nuevo' ? new Date((ev.created || Date.now() / 1000) * 1000).toISOString() : undefined
  };
  /* si cobramos envío para un CP y la dirección final tiene otro, se marca para revisarlo antes de enviar */
  const cpq = s.metadata && s.metadata.cp_cotizado, cpr = sd.address && sd.address.postal_code;
  if (cpq && cpr && String(cpr).replace(/\D/g, '') !== cpq && Number((s.metadata || {}).envio || 0) > 0) patch.notes = `Revisar envío: se cotizó para CP ${cpq} y la dirección tiene CP ${cpr}.`;
  Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k]);
  const r = await fetch(`${url}/rest/v1/orders?reference=eq.${encodeURIComponent(ref)}`, {
    method: 'PATCH', headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(patch)
  }).catch(() => null);
  /* si Supabase falla, respondemos 500 para que Stripe reintente el aviso más tarde */
  if (!r || !r.ok) return json(res, 500, { error: 'No se pudo guardar' });
  return json(res, 200, { ok: true });
};
