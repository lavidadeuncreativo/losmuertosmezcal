/* La página de gracias pregunta aquí cómo quedó el pago (pagado o pendiente en OXXO) para mostrar el mensaje correcto
   y, si es OXXO, el enlace a la ficha de pago. Solo devuelve el estado, nunca datos personales. */
const { json, guard } = require('./_lib');
const { stripe } = require('./_stripe');

module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 30, name: 'estado' });
  if (!b) return;
  const id = String(b.session_id || '');
  if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id) || !process.env.STRIPE_SECRET_KEY) return json(res, 400, { error: 'Sin datos' });
  const r = await stripe(`checkout/sessions/${id}`, { query: { expand: ['payment_intent'] } });
  if (!r.ok) return json(res, 404, { error: 'No encontrado' });
  const s = r.data, pi = s.payment_intent || {};
  const voucher = pi.next_action && pi.next_action.oxxo_display_details && pi.next_action.oxxo_display_details.hosted_voucher_url;
  return json(res, 200, { paid: s.payment_status === 'paid', pending: s.payment_status === 'unpaid', reference: s.client_reference_id || null, voucher: voucher && /^https:\/\/[a-z0-9.-]*stripe\.com\//.test(voucher) ? voucher : null });
};
