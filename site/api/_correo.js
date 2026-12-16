/* Correos automáticos con Resend (plan gratis: 100 al día, 3,000 al mes).
   - Al cliente: confirmación de pedido al pagar y aviso cuando sale el envío.
   - A ti: aviso de pedido nuevo con botón directo al panel.
   Todos salen de MAIL_FROM (por defecto hola@losmuertosmezcal.mx) y las respuestas llegan a MAIL_REPLY_TO.
   Si falta RESEND_API_KEY (Secret en Cloudflare) no se manda nada y la tienda sigue funcionando igual. */
const SITE = 'https://losmuertosmezcal.mx';
const WA = '525522026291';
const env = (k, d) => String(process.env[k] || d || '').trim();
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { maximumFractionDigits: 0 }) + ' MXN';
const first = (n) => { const f = String(n || '').trim().split(/\s+/)[0] || ''; return f ? f.charAt(0).toUpperCase() + f.slice(1).toLowerCase() : ''; };
const clean = (t) => String(t || '').replace(/^Los Muertos Mezcal · /, '');
const admins = () => env('ADMIN_EMAIL').split(',').map((x) => x.trim()).filter((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));

async function send({ to, subject, html, text, key }) {
  const api = env('RESEND_API_KEY');
  const list = [].concat(to || []).filter(Boolean);
  if (!api || !list.length) return { ok: false, skipped: true };
  const headers = { Authorization: 'Bearer ' + api, 'Content-Type': 'application/json' };
  if (key) headers['Idempotency-Key'] = key.slice(0, 250);
  const body = { from: env('MAIL_FROM', 'Los Muertos Mezcal <hola@losmuertosmezcal.mx>'), to: list, subject, html, text };
  const rt = env('MAIL_REPLY_TO'); if (rt) body.reply_to = rt.split(',').map((x) => x.trim()).filter(Boolean);
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    const r = await fetch(env('RESEND_API_URL', 'https://api.resend.com') + '/emails', { method: 'POST', headers, body: JSON.stringify(body), signal: ctl.signal });
    clearTimeout(t);
    return { ok: r.ok, status: r.status };
  } catch (e) { return { ok: false, error: 'red' }; }
}

/* ---------- diseño: tabla simple, se ve bien en Gmail, Outlook y el celular ---------- */
const shell = (pre, inner) => `<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Los Muertos Mezcal</title></head>
<body style="margin:0;padding:0;background:#F4F1EC;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;color:#17161A">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(pre)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4F1EC"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td align="center" style="padding:0 0 20px"><a href="${SITE}" style="text-decoration:none"><img src="${SITE}/assets/img/icon-192.png?v=sello" width="72" height="72" alt="Los Muertos Mezcal" style="display:block;border:0"></a></td></tr>
<tr><td style="background:#ffffff;border-radius:20px;padding:30px 28px">${inner}</td></tr>
<tr><td align="center" style="padding:20px 10px 0;font-size:12px;line-height:1.6;color:#6B675F">Los Muertos Mezcal · Mezcal artesanal 100% oaxaqueño<br>Por los que ya no están, y por los que un día no estaremos.<br>Venta solo a mayores de 18 años. El abuso en el consumo de este producto es nocivo para la salud.</td></tr>
</table></td></tr></table></body></html>`;
const h1 = (t) => `<h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:32px;line-height:1.1;color:#17161A">${t}</h1>`;
const p = (t, s = '') => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:#33312D;${s}">${t}</p>`;
const btn = (href, t, bg = '#17161A') => `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td style="border-radius:999px;background:${bg}"><a href="${esc(href)}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:999px">${t}</a></td></tr></table>`;
const items = (o) => {
  const rows = (o.items || []).map((i) => `<tr><td style="padding:8px 0;font-size:15px;color:#33312D">${esc((i.quantity || 1) + ' × ' + clean(i.title))}${i.custom ? `<br><span style="font-size:13px;color:#6B675F">${esc([i.custom.l1, i.custom.l2, i.custom.l3].filter(Boolean).join(' · '))}</span>` : ''}</td><td align="right" style="padding:8px 0;font-size:15px;color:#33312D;white-space:nowrap">${money((i.unit_price || 0) * (i.quantity || 1))}</td></tr>`).join('');
  const ship = o.shipping_cost != null ? `<tr><td style="padding:8px 0;font-size:15px;color:#6B675F">Envío</td><td align="right" style="padding:8px 0;font-size:15px;color:#6B675F">${Number(o.shipping_cost) ? money(o.shipping_cost) : 'Gratis'}</td></tr>` : '';
  const disc = o.discount_code ? `<tr><td colspan="2" style="padding:4px 0;font-size:13px;color:#6B675F">Usaste el código ${esc(o.discount_code)}</td></tr>` : '';
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #EAE5DC;border-bottom:1px solid #EAE5DC;margin:8px 0 20px">${rows}${ship}${disc}<tr><td style="padding:10px 0;font-size:16px;font-weight:600">Total</td><td align="right" style="padding:10px 0;font-size:16px;font-weight:600">${money(o.total)}</td></tr></table>`;
};
const itemsTxt = (o) => (o.items || []).map((i) => `${i.quantity || 1} × ${clean(i.title)}`).join(', ');
const track = (o) => (o.track_token ? `${SITE}/pedido?t=${o.track_token}` : '');
const waHelp = (ref) => `https://wa.me/${WA}?text=${encodeURIComponent('Hola, tengo una pregunta sobre mi pedido ' + ref)}`;

/* ---------- al cliente: pedido confirmado ---------- */
function pedidoCliente(o) {
  const n = first(o.customer_name), cer = (o.items || []).some((i) => i.id === 'ceramica' || i.custom), t = track(o);
  const cup = o.next_coupon ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px"><tr><td style="border:1px dashed #C9C2B6;border-radius:14px;padding:16px 18px">
<p style="margin:0 0 4px;font-size:13px;color:#6B675F">Tu regalo para la próxima</p><p style="margin:0 0 4px;font-family:'Courier New',monospace;font-size:22px;letter-spacing:2px;color:#17161A">${esc(o.next_coupon)}</p>
<p style="margin:0;font-size:13px;line-height:1.5;color:#6B675F">10% de descuento en tu siguiente compra en losmuertosmezcal.mx. Un solo uso.</p></td></tr></table>` : '';
  const html = shell(`Ya recibimos tu pago. Pedido ${o.reference}.`,
    h1(`Gracias${n ? ', ' + esc(n) : ''}. Ya estamos en ello.`) +
    p(`Recibimos tu pago y tu pedido <b>${esc(o.reference)}</b> ya está con nosotros. ${cer ? 'Como pediste cerámica, antes de pintarla te mandamos una prueba por WhatsApp para que la apruebes.' : 'Lo empacamos con cuidado y en cuanto salga te mandamos tu número de guía.'}`) +
    items(o) + (t ? btn(t, 'Ver cómo va mi pedido') : '') + cup +
    p(`¿Alguna duda? Responde este correo o <a href="${waHelp(o.reference)}" style="color:#C0180F">escríbenos por WhatsApp</a>.`, 'font-size:14px;color:#6B675F') +
    p('Que el primer trago sea para los que ya no están.', "font-family:Georgia,serif;font-style:italic;font-size:18px;color:#17161A;margin:6px 0 0"));
  const text = `Gracias${n ? ', ' + n : ''}. Recibimos tu pago y tu pedido ${o.reference} ya está con nosotros.\n\n${itemsTxt(o)}\nTotal: ${money(o.total)}\n\n${t ? 'Ver cómo va: ' + t + '\n\n' : ''}${o.next_coupon ? `Tu regalo para la próxima: ${o.next_coupon} (10% en tu siguiente compra).\n\n` : ''}¿Dudas? Responde este correo o escríbenos por WhatsApp: https://wa.me/${WA}`;
  return { subject: `Tu pedido ${o.reference} ya está con nosotros`, html, text };
}

/* ---------- al cliente: ya va en camino ---------- */
function envioCliente(o, link) {
  const n = first(o.customer_name), t = track(o);
  const g = o.tracking_number ? `Salió por <b>${esc(o.carrier || 'paquetería')}</b> con la guía <b style="font-family:'Courier New',monospace">${esc(o.tracking_number)}</b>.` : 'Ya salió por paquetería.';
  const html = shell(`Tu pedido ${o.reference} ya salió.`,
    h1(`${n ? esc(n) + ', tu' : 'Tu'} mezcal ya va en camino.`) + p(g) +
    (link ? btn(link, 'Rastrear con la paquetería') : '') + (t ? btn(t, 'Ver foto del paquete y estado', link ? '#6B675F' : '#17161A') : '') +
    p('Si algo llega golpeado, mándanos una foto en cuanto lo recibas y lo resolvemos contigo. Al recibir te pueden pedir identificación.', 'font-size:14px;color:#6B675F') +
    p(`<a href="${waHelp(o.reference)}" style="color:#C0180F">Escríbenos por WhatsApp</a> o responde este correo.`, 'font-size:14px;color:#6B675F;margin:0'));
  const text = `${n ? n + ', tu' : 'Tu'} mezcal ya va en camino. ${o.tracking_number ? `Paquetería: ${o.carrier || ''}. Guía: ${o.tracking_number}.` : ''}\n${link ? 'Rastrear: ' + link + '\n' : ''}${t ? 'Estado y foto del paquete: ' + t + '\n' : ''}\nSi algo llega golpeado, mándanos foto: https://wa.me/${WA}`;
  return { subject: `Tu pedido ${o.reference} ya va en camino`, html, text };
}

/* ---------- a ti: pedido nuevo ---------- */
function pedidoAdmin(o) {
  const a = o.shipping_address || {}, lugar = [a.city, a.state, a.postal_code].filter(Boolean).join(', ');
  const panel = `${SITE}/panel?p=${encodeURIComponent(o.reference)}`;
  const html = shell(`${o.customer_name || 'Alguien'} pagó ${money(o.total)}.`,
    `<p style="margin:0 0 6px;font-size:13px;font-weight:600;letter-spacing:.02em;color:#C0180F">Pedido nuevo</p>` + h1(`${esc(o.customer_name || 'Sin nombre')} pagó ${money(o.total)}`) +
    p(`Pedido <b>${esc(o.reference)}</b>${lugar ? ' para ' + esc(lugar) : ''}.${o.customer_phone ? ' WhatsApp: ' + esc(o.customer_phone) + '.' : ''}`) +
    (o.notes ? p(esc(o.notes), 'background:#FFF4DB;border-radius:10px;padding:10px 12px;font-size:14px') : '') +
    items(o) + btn(panel, 'Abrir en el panel', '#C0180F') +
    p('Siguiente paso: mándale el WhatsApp de confirmación desde el panel.', 'font-size:14px;color:#6B675F;margin:0'));
  const text = `Pedido nuevo ${o.reference}: ${o.customer_name || ''} pagó ${money(o.total)}.\n${itemsTxt(o)}\n${lugar}\n${o.notes ? o.notes + '\n' : ''}Abrir: ${panel}`;
  return { subject: `Pedido nuevo ${o.reference} · ${money(o.total)}`, html, text };
}

/* se llaman al confirmar el pago y al marcar Enviado; nunca hacen fallar el pedido */
async function alPagar(o) {
  const out = {};
  if (o.customer_email) { const m = pedidoCliente(o); out.cliente = await send({ to: o.customer_email, ...m, key: 'pedido-' + o.reference }); }
  if (admins().length) { const m = pedidoAdmin(o); out.admin = await send({ to: admins(), ...m, key: 'admin-' + o.reference }); }
  return out;
}
async function alEnviar(o, link) {
  if (!o.customer_email) return { ok: false, skipped: true };
  const m = envioCliente(o, link); return send({ to: o.customer_email, ...m, key: 'envio-' + o.reference + '-' + (o.tracking_number || '') });
}

/* ---------- formularios de la página: suscripción, cotizaciones, Expedientes y reseñas ---------- */
const kv = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #EAE5DC;margin:8px 0 18px">${rows.filter((r) => r[1]).map(([k, v]) => `<tr><td valign="top" style="padding:8px 12px 8px 0;font-size:14px;color:#6B675F;white-space:nowrap">${esc(k)}</td><td style="padding:8px 0;font-size:15px;color:#33312D">${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>`;
const kvTxt = (rows) => rows.filter((r) => r[1]).map(([k, v]) => `${k}: ${v}`).join('\n');
const waTo = (ph, msg) => { const d = String(ph || '').replace(/\D/g, ''); const n = d.length === 10 ? '52' + d : d; return n.length >= 11 ? `https://wa.me/${n}?text=${encodeURIComponent(msg)}` : ''; };

function bienvenida() {
  const html = shell('Ya quedaste en la lista de Los Muertos.',
    h1('Ya quedaste. Salud.') +
    p('Te vamos a escribir poco y solo cuando valga la pena: lotes nuevos, ediciones de cerámica y fechas para brindar.') +
    p('Y por si no lo sabías: cada compra en la página te deja un código de 10% para la siguiente.') + btn(SITE + '/#tienda', 'Ver las botellas') +
    p('Si no quieres recibir más correos, responde a este con la palabra "baja" y te quitamos.', 'font-size:13px;color:#6B675F;margin:0'));
  return { subject: 'Ya quedaste en la lista de Los Muertos', html, text: `Ya quedaste. Te escribimos solo cuando haya lote nuevo, ediciones de cerámica o fechas para brindar.\nCada compra te deja 10% para la siguiente.\n${SITE}\n\nSi no quieres más correos, responde "baja".` };
}
function cotizacionAdmin(r) {
  const rows = [['Tipo', r.tipo === 'kit' ? 'Kits de regalo' : 'Cerámica para evento'], ['Cuántos', r.qty], ['Ocasión', r.occasion], ['Fecha', r.event_date], ['Color', r.color], ['Frente', r.mode], ['Nombre', r.name], ['Empresa', r.company], ['WhatsApp', r.phone], ['Correo', r.email], ['Mensaje', r.message]];
  const wa = waTo(r.phone, `Hola ${first(r.name)}, soy de Los Muertos Mezcal. Recibimos tu solicitud de cotización${r.qty ? ' de ' + r.qty : ''}. `);
  const html = shell(`${r.name} pidió cotización.`, `<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#C0180F">Cotización nueva</p>` + h1(`${esc(r.name)} quiere cotizar${r.qty ? ' ' + esc(r.qty) : ''}`) + kv(rows) + (wa ? btn(wa, 'Contestar por WhatsApp', '#1c7c43') : ''));
  return { subject: `Cotización nueva · ${r.name}${r.qty ? ' · ' + r.qty : ''}`, html, text: kvTxt(rows) };
}
function cotizacionCliente(r) {
  const html = shell('Recibimos tu solicitud de cotización.', h1(`${esc(first(r.name)) || 'Hola'}, ya tenemos tu solicitud.`) +
    p(`Te mandamos la cotización por WhatsApp${r.phone ? ' al ' + esc(r.phone) : ''}, normalmente el mismo día hábil. Si necesitas algo urgente, ${`<a href="https://wa.me/${WA}" style="color:#C0180F">escríbenos aquí</a>`}.`) +
    kv([['Pediste', r.tipo === 'kit' ? 'Kits de regalo' : 'Botellas de cerámica'], ['Cuántos', r.qty], ['Para cuándo', r.event_date]]));
  return { subject: 'Recibimos tu solicitud de cotización', html, text: `Recibimos tu solicitud. Te mandamos la cotización por WhatsApp. ¿Urgente? https://wa.me/${WA}` };
}
function expedienteAdmin(r) {
  const rows = [['Folio', r.folio], ['Nombre', r.nombre + (r.anonimo ? ' (quiere que sea anónima)' : '')], ['Ciudad', r.ciudad], ['Correo', r.email], ['WhatsApp', r.whatsapp], ['Cuándo pasó', r.cuando], ['Historia', r.historia]];
  const html = shell(`Historia nueva de ${r.nombre}.`, `<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#C0180F">Expedientes</p>` + h1(`Historia nueva de ${esc(r.nombre)}`) + kv(rows));
  return { subject: `Expediente nuevo ${r.folio} · ${r.ciudad}`, html, text: kvTxt(rows) };
}
function expedienteCliente(r) {
  const html = shell(`Tu folio es ${r.folio}.`, h1('Tu historia ya está en el archivo.') + p(`Tu folio es <b style="font-family:'Courier New',monospace">${esc(r.folio)}</b>. La leemos con calma y, si sale elegida para Entre Vivos y Muertos, te escribimos.`) + p('Gracias por confiarnos algo así.', "font-family:Georgia,serif;font-style:italic;font-size:18px;margin:0"));
  return { subject: `Recibimos tu historia · ${r.folio}`, html, text: `Recibimos tu historia. Tu folio es ${r.folio}. Si sale elegida, te escribimos.` };
}
function resenaAdmin(r) {
  const PN = { blanca: 'Etiqueta Blanca', negra: 'Etiqueta Negra', ceramica: 'Cerámica' };
  const html = shell(`${r.name} dejó ${r.stars} estrellas.`, `<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#C0180F">Reseña por revisar</p>` + h1(`${esc(r.name)} dejó ${'★'.repeat(r.stars)}`) +
    kv([['Producto', PN[r.product] || r.product], ['Título', r.title], ['Reseña', r.body]]) + btn(SITE + '/panel?v=res', 'Revisar en el panel') + p('No sale en la página hasta que la publiques.', 'font-size:14px;color:#6B675F;margin:0'));
  return { subject: `Reseña nueva por revisar · ${r.stars} estrellas`, html, text: `${r.name} (${r.stars}/5): ${r.body}\n${SITE}/panel?v=res` };
}
const toAdmins = async (m, key) => (admins().length ? send({ to: admins(), ...m, key }) : { ok: false, skipped: true });

module.exports = { send, alPagar, alEnviar, pedidoCliente, envioCliente, pedidoAdmin, bienvenida, cotizacionAdmin, cotizacionCliente, expedienteAdmin, expedienteCliente, resenaAdmin, toAdmins };
