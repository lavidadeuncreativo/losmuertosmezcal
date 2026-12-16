const { json, readBody, supa, clean, guard } = require('./_lib');
const correo = require('./_correo');
module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 6, name: 'subscribe' });
  if (!b) return;
  const email = clean(b.email, 120).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return json(res, 400, { error: 'Ese correo no se ve bien.' });
  const r = await supa('subscribers', { email, source: b.source === 'edad' ? 'edad' : 'web' });
  if (r.missing) return json(res, 503, { error: 'El registro todavía no está conectado. Vuelve muy pronto.' });
  if (!r.ok && r.status !== 409) return json(res, 500, { error: 'No pudimos registrarte. Intenta de nuevo.' });
  /* solo la primera vez (si ya estaba, Supabase responde 409 y no se manda nada) */
  if (r.ok) await correo.send({ to: email, ...correo.bienvenida(), key: 'bienvenida-' + email }).catch(() => null);
  return json(res, 200, { ok: true });
};
