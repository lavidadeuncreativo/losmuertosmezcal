/* Vercel lo llama una vez al día (vercel.json → crons) para que la base de datos gratis de Supabase no se pause por inactividad. */
const { json, sb } = require('./_lib');
module.exports = async (req, res) => {
  const r = await sb('orders?select=id&limit=1', { prefer: '' });
  return json(res, 200, { ok: r.ok, db: r.missing ? 'sin-conectar' : r.status });
};
