const { json, readBody, supa, clean, guard } = require('./_lib');
const correo = require('./_correo');
/* Reseñas nuevas: se guardan como "pendiente" y solo se publican cuando alguien de la marca las aprueba. */
module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 4, name: 'review' });
  if (!b) return;
  const pid = ['blanca', 'negra', 'ceramica'].includes(b.pid) ? b.pid : null;
  const stars = Math.round(Number(b.stars));
  const name = clean(b.name, 40), title = clean(b.title, 80), text = clean(b.text, 800);
  if (!pid || !(stars >= 1 && stars <= 5)) return json(res, 400, { error: 'Elige el producto y la calificación.' });
  if (name.length < 2 || text.length < 10) return json(res, 400, { error: 'Escribe tu nombre y al menos una frase.' });
  const r = await supa('reviews', { product: pid, stars, name, title, body: text, status: 'pendiente' });
  if (r.missing) return json(res, 503, { error: 'Las reseñas todavía no están conectadas. Mándanos la tuya por WhatsApp.' });
  if (!r.ok) return json(res, 500, { error: 'No pudimos guardar tu reseña. Intenta de nuevo.' });
  await correo.toAdmins(correo.resenaAdmin({ product: pid, stars, name, title, body: text }), 'res-' + Date.now()).catch(() => null);
  return json(res, 200, { ok: true });
};
