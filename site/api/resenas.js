/* Reseñas aprobadas para mostrarlas en la página. Solo las que se publicaron desde el panel. */
const { json, guard, sb } = require('./_lib');
module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 40, name: 'resenas' });
  if (!b) return;
  const r = await sb('reviews?select=id,created_at,product,stars,name,title,body&status=eq.publicada&order=created_at.desc&limit=60', { prefer: '' });
  if (!r.ok) return json(res, 200, { ok: true, resenas: [] });
  return json(res, 200, { ok: true, resenas: r.data || [] });
};
