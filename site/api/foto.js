/* Muestra una foto de envío: GET /api/foto?t=TOKEN&i=0
   El TOKEN es la liga privada del pedido; sin él no se puede ver ninguna foto. */
const P = require('./_panel');

const fail = (res, code) => { res.statusCode = code; res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(code === 404 ? 'No existe' : 'Error'); };

module.exports = async (req, res) => {
  if (req.method !== 'GET') return fail(res, 405);
  const q = req.query || Object.fromEntries(new URL(req.url, 'https://x').searchParams);
  const o = await P.byToken(String(q.t || ''), 'reference,photos');
  const i = Number(q.i), p = o && Array.isArray(o.photos) && Number.isInteger(i) ? o.photos[i] : null;
  if (!p || !String(p.path || '').startsWith(o.reference + '/')) return fail(res, 404);
  const f = await P.download(p.path);
  if (!f) return fail(res, 404);
  res.statusCode = 200;
  res.setHeader('Content-Type', /^image\/(jpeg|png|webp)$/.test(f.type) ? f.type : 'image/jpeg');
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(f.bytes);
};
