/* El carrito pregunta aquí si un código de descuento vale. El cobro lo vuelve a validar en /api/checkout. */
const { json, guard } = require('./_lib');
const { lookup } = require('./_cupones');
module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 15, name: 'cupon' });
  if (!b) return;
  const r = await lookup(b.code);
  if (!r.pct) return json(res, 404, { error: 'Ese código no existe, ya se usó o todavía no está activo.' });
  return json(res, 200, { ok: true, code: r.code, pct: r.pct });
};
