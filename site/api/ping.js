/* Vercel lo llama una vez al día (vercel.json → crons). Supabase gratis pausa proyectos con poca actividad en 7 días;
   unas cuantas consultas diarias bastan para mantenerlo activo. */
const { json, sb } = require('./_lib');
const { stripe } = require('./_stripe');
module.exports = async (req, res) => {
  const out = [];
  let err = '';
  for (const t of ['orders', 'cupones', 'subscribers']) { const r = await sb(`${t}?select=*&limit=1`, { prefer: '' }); out.push(r.status || 0); if (!r.status && r.error) err = r.error; }
  const k = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
  /* diagnóstico sin secretos: qué variables existen y qué responde Stripe (solo el tipo de error) */
  const has = (v) => (process.env[v] ? 'si' : 'no');
  const sk = String(process.env.STRIPE_SECRET_KEY || '').trim();
  let st = 'sin-clave';
  if (sk) { const r = await stripe('balance').catch((e) => ({ ok: false, status: 0, data: { error: { type: 'fetch', message: String(e && e.message || e).slice(0, 80) } } })); st = r.ok ? 'ok' : `${r.status} ${(r.data && r.data.error && (r.data.error.code || r.data.error.type)) || ''}`; }
  const vars = { SUPABASE_URL: has('SUPABASE_URL'), SUPABASE_SERVICE_ROLE_KEY: has('SUPABASE_SERVICE_ROLE_KEY'), STRIPE_SECRET_KEY: has('STRIPE_SECRET_KEY'), STRIPE_WEBHOOK_SECRET: has('STRIPE_WEBHOOK_SECRET'), tipo_stripe: sk ? sk.slice(0, 8) : '', tipo_webhook: String(process.env.STRIPE_WEBHOOK_SECRET || '').trim().slice(0, 6), tipo_supabase: String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim().slice(0, 10) };
  return json(res, 200, { ok: true, db: out, error: err || undefined, vars, stripe: st, clave: !k ? 'falta' : /^sb_publishable_/.test(k) ? 'equivocada (es la pública, usa la secret)' : 'ok' });
};
