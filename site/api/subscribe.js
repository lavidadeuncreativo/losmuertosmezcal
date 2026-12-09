const { json, readBody, supa, clean, guard } = require('./_lib');
module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 6, name: 'subscribe' });
  if (!b) return;
  const email = clean(b.email, 120).toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return json(res, 400, { error: 'Ese correo no se ve bien.' });
  const r = await supa('subscribers', { email, source: b.source === 'edad' ? 'edad-bienvenida-10' : 'web' });
  if (r.missing) return json(res, 503, { error: 'El registro todavía no está conectado. Vuelve muy pronto.' });
  if (!r.ok && r.status !== 409) return json(res, 500, { error: 'No pudimos registrarte. Intenta de nuevo.' });
  return json(res, 200, { ok: true });
};
