/* Lo llama cada lunes GitHub Actions (.github/workflows/reporte-semanal.yml).
   No necesita clave: solo manda el reporte a los correos de ADMIN_EMAIL y nunca más de una vez cada 6 días. */
const { json } = require('./_lib');
const R = require('./_reporte');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Solo POST.' });
  if (!process.env.RESEND_API_KEY || !process.env.ADMIN_EMAIL) return json(res, 503, { error: 'Correo no configurado.' });
  const r = await R.mandar().catch(() => ({ ok: false }));
  return json(res, r.ok ? 200 : 502, r.skipped ? { ok: true, skipped: true } : { ok: r.ok });
};
