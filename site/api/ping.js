/* Vercel lo llama una vez al día (vercel.json → crons). Supabase gratis pausa proyectos con poca actividad en 7 días;
   unas cuantas consultas diarias bastan para mantenerlo activo. */
const { json, sb } = require('./_lib');
module.exports = async (req, res) => {
  const out = [];
  for (const t of ['orders', 'cupones', 'subscribers']) out.push((await sb(`${t}?select=*&limit=1`, { prefer: '' })).status || 0);
  return json(res, 200, { ok: true, db: out });
};
