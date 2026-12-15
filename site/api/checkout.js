/* Crea el pago. Usa Stripe si existe STRIPE_SECRET_KEY; si no, Mercado Pago (MP_ACCESS_TOKEN) como respaldo.
   Con Stripe, la página de pago pide nombre, correo, teléfono y dirección de entrega, y acepta solo tarjeta de crédito o débito
   (OXXO queda apagado a propósito; para cambiarlo, edita payment_method_types). */
const { CATALOG, LIMITS, json, supa, sb, clean, guard } = require('./_lib');
const { stripe } = require('./_stripe');
const { quote } = require('./_envios');
const { lookup, reserve, NEXT_PCT } = require('./_cupones');

const lineItems = (body) => {
  const raw = (Array.isArray(body.items) ? body.items : []).filter((i) => CATALOG[i.id] && Number(i.qty) > 0).slice(0, 20);
  let customErr = false;
  const lines = raw.map((i) => {
    const c = CATALOG[i.id];
    let custom = null;
    if (c.custom) {
      const k = i.custom || {};
      custom = { mezcal: k.mezcal === 'cuishe' ? 'cuishe' : 'espadin', color: k.color === 'negra' ? 'negra' : 'blanca', l1: clean(k.l1, LIMITS.l1), l2: clean(k.l2, LIMITS.l2), l3: clean(k.l3, LIMITS.l3), nota: clean(k.nota, LIMITS.nota) };
      if (!custom.l1) customErr = true;
    }
    const v = custom && c.variants ? c.variants[custom.mezcal] : c; // la cerámica cuesta según el mezcal que lleva
    const price = Number(process.env[v.env] || v.price); // la variable de Vercel manda; si no existe, se usa el precio del catálogo
    const extra = custom ? ` (${custom.mezcal === 'cuishe' ? 'Cuishé' : 'Espadín'}, ${custom.color}, "${custom.l1}")` : '';
    return { id: i.id, title: (c.title + extra).slice(0, 250), quantity: Math.min(24, Math.floor(Number(i.qty))), unit_price: price, custom };
  });
  return { lines, customErr };
};

const viaStripe = async (req, res, site, ref, lines, pct, code, cp, kind) => {
  /* Envío: tabla por estado (api/_envios.js) con el código postal que la persona puso en el carrito.
     Gratis desde SHIPPING_FREE_FROM; estados bloqueados no pueden pagar en línea; si no hay precio, se confirma después. */
  const subtotal = lines.reduce((s, l) => s + l.unit_price * l.quantity, 0);
  const bottles = lines.reduce((n, l) => n + l.quantity, 0);
  const q = quote({ cp: cp, subtotal, bottles });
  if (q.ok && q.blocked) return json(res, 400, { error: q.message, blocked: true });
  const freeFrom = q.freeFrom || Number(process.env.SHIPPING_FREE_FROM || 1250);
  const isFree = subtotal >= freeFrom;
  const shipCost = isFree ? 0 : (q.ok && q.cost > 0 ? q.cost : 0);
  const shipOption = isFree || shipCost > 0;
  /* código de 10% que recibe esta persona para su próxima compra (se activa solo si el pago se confirma) */
  const next = await reserve({ reference: ref });
  const body = {
    mode: 'payment', locale: 'es-419', client_reference_id: ref,
    success_url: `${site}/gracias?status=approved&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${site}/?carrito=1`,
    line_items: lines.map((l) => ({ quantity: l.quantity, price_data: { currency: 'mxn', unit_amount: Math.round(l.unit_price * 100), product_data: { name: l.title, metadata: { id: l.id } } } })),
    shipping_address_collection: { allowed_countries: ['MX'] },
    phone_number_collection: { enabled: true },
    billing_address_collection: 'auto',
    shipping_options: shipOption ? [{ shipping_rate_data: { type: 'fixed_amount', display_name: isFree ? 'Envío gratis' : `Envío por paquetería a ${q.state}`, fixed_amount: { amount: Math.round(shipCost * 100), currency: 'mxn' } } }] : undefined,
    payment_method_types: ['card'],
    custom_text: { submit: { message: 'Solo vendemos a mayores de edad. Al pagar confirmas que tienes 18 años o más.' + (next ? ` Con esta compra te llevas ${NEXT_PCT}% de descuento para la siguiente.` : '') }, shipping_address: { message: isFree ? 'Tu envío es gratis. Enviamos a todo México por paquetería.' : (shipCost > 0 ? `El envío se calculó para el código postal ${q.cp}. Usa una dirección con ese código postal.` : `Enviamos a todo México por paquetería. El costo de envío depende de tu código postal y te lo confirmamos antes de enviar. Gratis en compras desde $${freeFrom.toLocaleString('es-MX')}.`) } },
    /* lo que va pintado en cada cerámica queda visible en el pago dentro de Stripe, aunque la base de datos no esté conectada */
    metadata: Object.assign({ reference: ref, discount: pct ? code : '', cupon_usado: pct && kind === 'cupon' ? code : '', cupon_siguiente: next, cp_cotizado: q.ok ? q.cp : '', envio: String(shipCost) }, ...lines.filter((l) => l.custom).map((l, k) => ({ [`ceramica_${k + 1}`]: [l.custom.mezcal, l.custom.color, l.custom.l1, l.custom.l2, l.custom.l3, l.custom.nota].filter(Boolean).join(' | ').slice(0, 480) }))),
    payment_intent_data: { metadata: { reference: ref }, description: `Pedido ${ref}` }
  };
  const r = await stripe('checkout/sessions', { method: 'POST', body });
  if (!r.ok || !r.data.url) { console.error('stripe', r.status, JSON.stringify(r.data.error || {}).slice(0, 300)); return json(res, 502, { error: 'El pago no respondió. Intenta de nuevo en un momento.' }); }
  await supa('orders', { reference: ref, status: 'pendiente_pago', items: lines, discount_code: pct ? code : null, next_coupon: next || null, channel: 'web', stripe_session_id: r.data.id, total: subtotal + shipCost, shipping_cost: shipCost }).catch(() => {});
  if (next) await sb(`cupones?code=eq.${next}`, { method: 'PATCH', body: { stripe_session_id: r.data.id } });
  return json(res, 200, { url: r.data.url, reference: ref });
};

const viaMercadoPago = async (req, res, site, ref, lines, pct, code) => {
  const token = process.env.MP_ACCESS_TOKEN;
  const pref = {
    items: lines.map((l) => ({ id: l.id, title: l.title, quantity: l.quantity, unit_price: l.unit_price, currency_id: 'MXN' })), external_reference: ref, statement_descriptor: 'LOS MUERTOS',
    back_urls: { success: `${site}/gracias?status=approved`, pending: `${site}/gracias?status=pending`, failure: `${site}/gracias?status=failure` },
    auto_return: 'approved', notification_url: `${site}/api/mp-webhook`, shipments: { mode: 'not_specified' }
  };
  const r = await fetch('https://api.mercadopago.com/checkout/preferences', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(pref) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.init_point) return json(res, 502, { error: 'Mercado Pago no respondió. Intenta de nuevo en un momento.' });
  await supa('orders', { reference: ref, status: 'pendiente_pago', items: lines, discount_code: pct ? code : null, channel: 'web', mp_preference_id: j.id }).catch(() => {});
  return json(res, 200, { url: j.init_point, reference: ref });
};

module.exports = async (req, res) => {
  const useStripe = !!process.env.STRIPE_SECRET_KEY, useMP = !!process.env.MP_ACCESS_TOKEN;
  if (!useStripe && !useMP) return json(res, 503, { error: 'Los pagos en línea se están configurando. Mientras, puedes pedir por WhatsApp.' });
  const body = await guard(req, res, { max: 20, name: 'checkout' });
  if (!body) return;
  /* Modo pedido por WhatsApp: si CHECKOUT_MODE=whatsapp, o si en el dominio real todavía hay una llave de PRUEBA de Stripe,
     no se cobra en línea (evita pagos de prueba con clientes reales) y el carrito manda el pedido por WhatsApp. */
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  const testKeyOnLive = useStripe && /^sk_test_/.test(process.env.STRIPE_SECRET_KEY) && /(^|\.)losmuertosmezcal\.mx$/.test(host);
  if (process.env.CHECKOUT_MODE === 'whatsapp' || testKeyOnLive) return json(res, 409, { whatsapp: true, error: 'Por ahora tomamos los pedidos por WhatsApp: te confirmamos tu pedido y te mandamos tu liga de pago.' });
  const { lines, customErr } = lineItems(body);
  /* descuento: cupón de próxima compra (de un solo uso) o promoción manual; se valida aquí, nunca en el navegador */
  const d = await lookup(body.code), pct = d.pct, code = d.code;
  if (pct) lines.forEach((l) => { l.unit_price = Math.round(l.unit_price * (100 - pct)) / 100; });
  if (customErr) return json(res, 400, { error: 'A tu cerámica le falta el nombre o la palabra principal.' });
  if (!lines.length) return json(res, 400, { error: 'Tu carrito está vacío.' });
  if (lines.some((l) => !(l.unit_price > 0))) return json(res, 503, { error: 'Falta configurar el precio de un producto. Pide por WhatsApp mientras.' });
  const site = process.env.SITE_URL || `https://${req.headers.host}`;
  const ref = 'LM-' + Date.now().toString(36).toUpperCase() + crypto_suffix();
  const cp = String(body.cp || '').replace(/\D/g, '').slice(0, 5);
  return useStripe ? viaStripe(req, res, site, ref, lines, pct, code, cp, d.kind) : viaMercadoPago(req, res, site, ref, lines, pct, code);
};

function crypto_suffix() { return require('crypto').randomBytes(2).toString('hex').toUpperCase(); }
