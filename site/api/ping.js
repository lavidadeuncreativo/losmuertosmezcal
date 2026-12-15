/* Vercel lo llama una vez al día (vercel.json → crons). Supabase gratis pausa proyectos con poca actividad en 7 días;
   unas cuantas consultas diarias bastan para mantenerlo activo. */
const { json, sb } = require('./_lib');
module.exports = async (req, res) => {
  const out = [];
  let err = '';
  for (const t of ['orders', 'cupones', 'subscribers']) { const r = await sb(`${t}?select=*&limit=1`, { prefer: '' }); out.push(r.status || 0); if (!r.status && r.error) err = r.error; }
  const k = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
  return json(res, 200, { ok: true, db: out, error: err || undefined, clave: !k ? 'falta' : /^sb_publishable_/.test(k) ? 'equivocada (es la pública, usa la secret)' : 'ok' });
};
