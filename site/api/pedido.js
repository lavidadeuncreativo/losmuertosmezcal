/* Seguimiento público de un pedido: /pedido?t=TOKEN
   Solo devuelve lo que el cliente necesita: estado, paquetería, guía y cuántas fotos hay.
   Nunca dirección, correo, teléfono ni datos de pago. */
const { json, guard, clean } = require('./_lib');
const P = require('./_panel');

module.exports = async (req, res) => {
  const body = await guard(req, res, { max: 60, name: 'pedido' });
  if (!body) return;
  const o = await P.byToken(clean(body.t, 40), 'reference,status,created_at,paid_at,items,carrier,tracking_number,tracking_url,shipped_at,delivered_at,customer_name,photos');
  if (!o || o.status === 'pendiente_pago') return json(res, 404, { error: 'No encontramos este pedido. Revisa que la liga esté completa o escríbenos por WhatsApp.' });
  const f0 = String(o.customer_name || '').trim().split(/\s+/)[0] || '';
  const first = f0 ? f0.charAt(0).toUpperCase() + f0.slice(1).toLowerCase() : '';
  return json(res, 200, {
    ok: true, reference: o.reference, status: o.status, label: (P.STATUS[o.status] || {}).cliente || 'En proceso', name: first.slice(0, 30),
    items: (o.items || []).map((i) => ({ title: String(i.title || '').replace(/^Los Muertos Mezcal · /, ''), qty: i.quantity || 1 })),
    paid_at: o.paid_at, shipped_at: o.shipped_at, delivered_at: o.delivered_at,
    carrier: o.status === 'enviado' || o.status === 'entregado' ? o.carrier || '' : '', tracking_number: o.status === 'enviado' || o.status === 'entregado' ? o.tracking_number || '' : '',
    tracking_link: o.status === 'enviado' || o.status === 'entregado' ? P.trackUrl(o) : '',
    photos: (Array.isArray(o.photos) ? o.photos : []).map((p, i) => ({ i, kind: p.kind || 'paquete' }))
  });
};
