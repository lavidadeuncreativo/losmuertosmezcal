const { CATALOG, LIMITS, json, readBody, supa, clean, guard } = require('./_lib');
module.exports = async (req, res) => {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) return json(res, 503, { error: 'Los pagos en línea se están configurando. Mientras, puedes pedir por WhatsApp.' });
  const body = await guard(req, res, { max: 20, name: 'checkout' });
  if (!body) return;
  const raw = (Array.isArray(body.items) ? body.items : []).filter((i) => CATALOG[i.id] && Number(i.qty) > 0).slice(0, 20);
  let customErr = false;
  const lines = raw.map((i) => {
    const c = CATALOG[i.id];
    let custom = null;
    if (c.custom) {
      const k = i.custom || {};
      custom = { color: k.color === 'negra' ? 'negra' : 'blanca', l1: clean(k.l1, LIMITS.l1), l2: clean(k.l2, LIMITS.l2), l3: clean(k.l3, LIMITS.l3), nota: clean(k.nota, LIMITS.nota) };
      if (!custom.l1) customErr = true;
    }
    const price = Number(process.env[c.env] || c.price); // la variable de Vercel manda; si no existe, se usa el precio del catálogo
    const extra = custom ? ` (${custom.color}, "${custom.l1}")` : '';
    return { mp: { id: i.id, title: (c.title + extra).slice(0, 250), quantity: Math.min(24, Math.floor(Number(i.qty))), unit_price: price, currency_id: 'MXN' }, custom };
  });
  if (customErr) return json(res, 400, { error: 'A tu cerámica le falta el nombre o la palabra principal.' });
  /* código de descuento: DISCOUNT_CODES="BIENVENIDO10:10,OTRO:15" en Vercel; si no existe, solo BIENVENIDO10 al 10% */
  const codes = Object.fromEntries(String(process.env.DISCOUNT_CODES || 'BIENVENIDO10:10').split(',').map((x) => x.trim().split(':')).filter((x) => x[0] && Number(x[1]) > 0).map(([k, v]) => [k.toUpperCase(), Math.min(50, Number(v))]));
  const code = String(body.code || '').trim().toUpperCase(), pct = codes[code] || 0;
  if (pct) lines.forEach((l) => { l.mp.unit_price = Math.round(l.mp.unit_price * (100 - pct)) / 100; });
  const items = lines.map((l) => l.mp);
  if (!items.length) return json(res, 400, { error: 'Tu carrito está vacío.' });
  if (items.some((i) => !(i.unit_price > 0))) return json(res, 503, { error: 'Falta configurar el precio de un producto. Pide por WhatsApp mientras.' });
  const site = process.env.SITE_URL || `https://${req.headers.host}`;
  const ref = 'LM-' + Date.now().toString(36).toUpperCase();
  const pref = {
    items, external_reference: ref, statement_descriptor: 'LOS MUERTOS',
    back_urls: { success: `${site}/gracias?status=approved`, pending: `${site}/gracias?status=pending`, failure: `${site}/gracias?status=failure` },
    auto_return: 'approved', notification_url: `${site}/api/mp-webhook`,
    shipments: { mode: 'not_specified' }
  };
  const r = await fetch('https://api.mercadopago.com/checkout/preferences', { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(pref) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.init_point) return json(res, 502, { error: 'Mercado Pago no respondió. Intenta de nuevo en un momento.' });
  await supa('orders', { reference: ref, status: 'pendiente_pago', items: lines.map((l) => ({ ...l.mp, custom: l.custom })), discount_code: pct ? code : null, channel: 'web', mp_preference_id: j.id }).catch(() => {});
  return json(res, 200, { url: j.init_point, reference: ref });
};
