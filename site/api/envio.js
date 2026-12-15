/* Simulador de envío: el carrito y la página de envíos preguntan aquí con el código postal.
   El cálculo real se vuelve a hacer en /api/checkout con los precios del servidor. */
const { CATALOG, json, guard } = require('./_lib');
const { quote } = require('./_envios');
const { lookup } = require('./_cupones');

module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 40, name: 'envio' });
  if (!b) return;
  const items = (Array.isArray(b.items) ? b.items : []).filter((i) => CATALOG[i.id] && Number(i.qty) > 0).slice(0, 20);
  const bottles = items.reduce((n, i) => n + Math.min(24, Math.floor(Number(i.qty))), 0) || 1;
  const subtotal = items.length ? items.reduce((s, i) => s + Number(process.env[CATALOG[i.id].env] || CATALOG[i.id].price) /* cerámica: precio desde (Espadín) */ * Math.min(24, Math.floor(Number(i.qty))), 0) : Number(b.subtotal || 0);
  const d = b.code ? await lookup(b.code) : { pct: 0 };
  const q = quote({ cp: b.cp, subtotal: Math.round(subtotal * (100 - d.pct)) / 100, bottles });
  return json(res, q.ok ? 200 : 400, q);
};
