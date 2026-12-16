const { json, readBody, supa, clean, guard } = require('./_lib');
const correo = require('./_correo');
module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 4, name: 'expediente' });
  if (!b) return;
  if (b.website) return json(res, 200, { folio: 'EVYM-0000' });
  const row = { nombre: clean(b.nombre, 80), ciudad: clean(b.ciudad, 80), email: clean(b.email, 120), whatsapp: clean(b.whatsapp, 20), cuando: clean(b.cuando, 60), historia: clean(b.historia, 6000), anonimo: b.anonimo === 'si' };
  if (b.adulto !== 'si') return json(res, 400, { error: 'Necesitas confirmar que eres mayor de 18 años.' });
  if (!row.nombre || !row.ciudad || !/^\S+@\S+\.\S+$/.test(row.email)) return json(res, 400, { error: 'Revisa tu nombre, ciudad y correo.' });
  if (row.historia.length < 80) return json(res, 400, { error: 'Tu historia necesita al menos 80 caracteres. Cuéntanos más.' });
  row.folio = 'EVYM-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const r = await supa('expedientes', row);
  if (r.missing) return json(res, 503, { error: 'El archivo todavía no está conectado. Vuelve muy pronto.' });
  if (!r.ok) return json(res, 500, { error: 'No pudimos guardar tu historia. Intenta de nuevo.' });
  await Promise.all([correo.toAdmins(correo.expedienteAdmin(row), 'exp-admin-' + row.folio), correo.send({ to: row.email, ...correo.expedienteCliente(row), key: 'exp-' + row.folio })].map((x) => Promise.resolve(x).catch(() => null)));
  return json(res, 200, { folio: row.folio });
};
