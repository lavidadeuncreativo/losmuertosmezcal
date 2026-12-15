/* La página de gracias pregunta aquí cómo quedó el pago. Si está pagado, guarda el pedido y activa el cupón de próxima compra
   (por si el aviso de Stripe todavía no llega). Solo devuelve el estado, el número de pedido y el cupón; nunca datos personales. */
const { json, guard } = require('./_lib');
const { stripe } = require('./_stripe');
const { finalize, NEXT_PCT } = require('./_cupones');

module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 30, name: 'estado' });
  if (!b) return;
  const id = String(b.session_id || '');
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id) || !process.env.STRIPE_SECRET_KEY) return json(res, 400, { error: 'Sin datos' });
  const r = await stripe(`checkout/sessions/${id}`, { query: { expand: ['payment_intent'] } });
  if (!r.ok) return json(res, 404, { error: 'No encontrado' });
  const s = r.data, paid = s.payment_status === 'paid', md = s.metadata || {};
  let saved = false;
  if (paid) saved = (await finalize(s).catch(() => ({ ok: false }))).ok;
  return json(res, 200, {
    paid, pending: s.payment_status === 'unpaid' && s.status === 'complete', reference: s.client_reference_id || null,
    next_code: paid && md.cupon_siguiente ? md.cupon_siguiente : null, next_pct: NEXT_PCT, saved
  });
};
