const { json, readBody, supa, clean, guard } = require('./_lib');
const correo = require('./_correo');
/* Solicitud de cotización: paquetes de botellas de cerámica (eventos, empresas, bodas) o kits personalizados. */
module.exports = async (req, res) => {
  const b = await guard(req, res, { max: 5, name: 'cotizacion' });
  if (!b) return;
  const row = {
    tipo: b.qtipo === 'kit' ? 'kit' : 'ceramica', qty: clean(b.qty, 8), color: clean(b.qcolor, 12), mode: clean(b.qmode, 12), occasion: clean(b.occ, 60),
    event_date: /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') ? b.date : null,
    name: clean(b.name, 80), company: clean(b.company, 80), phone: clean(b.phone, 20).replace(/[^\d+ ]/g, ''),
    email: clean(b.email, 120).toLowerCase(), message: clean(b.msg, 500)
  };
  if (!row.name) return json(res, 400, { error: 'Escribe tu nombre.' });
  if (row.phone.replace(/\D/g, '').length < 10) return json(res, 400, { error: 'Escribe tu WhatsApp a 10 dígitos.' });
  if (row.email && !/^\S+@\S+\.\S+$/.test(row.email)) return json(res, 400, { error: 'Ese correo no se ve bien.' });
  const r = await supa('cotizaciones', row);
  if (r.missing) return json(res, 503, { error: 'Las cotizaciones todavía no están conectadas.' });
  if (!r.ok) return json(res, 500, { error: 'No pudimos guardar tu solicitud. Intenta de nuevo.' });
  const stamp = Date.now();
  await Promise.all([correo.toAdmins(correo.cotizacionAdmin(row), 'cot-admin-' + stamp), row.email ? correo.send({ to: row.email, ...correo.cotizacionCliente(row), key: 'cot-' + stamp }) : null].map((x) => Promise.resolve(x).catch(() => null)));
  return json(res, 200, { ok: true });
};
