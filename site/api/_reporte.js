/* Reporte semanal: números de la semana contra la anterior, pendientes, bodega y recomendaciones.
   Todo sale de Supabase (pedidos, ventas manuales, inventario, reseñas, cotizaciones, suscriptores, cupones).
   Las recomendaciones son reglas simples sobre esos datos; no se inventa nada que no esté ahí. */
const { sb } = require('./_lib');
const P = require('./_panel');
const correo = require('./_correo');
const SITE = 'https://losmuertosmezcal.mx';
const DAY = 864e5;
const PAID = ['nuevo', 'preparando', 'enviado', 'entregado', 'confirmado', 'programado'];
const SKU_OF = { negra: 'negra', blanca: 'blanca', ceramica: 'ceramica' };
const NAME = { negra: 'Etiqueta Negra', blanca: 'Etiqueta Blanca', espadin_sin: 'Espadín sin marbete', ceramica: 'Cerámica' };
const LOW = 5;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '$' + Math.round(Number(n || 0)).toLocaleString('es-MX');
const day = (d) => new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', timeZone: 'America/Mexico_City' });
const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;
const get = async (path) => { const r = await sb(path, { prefer: '' }).catch(() => null); return r && r.ok && Array.isArray(r.data) ? r.data : []; };
const cnt = async (table, col, since) => (await get(`${table}?select=${col}&${col}=gte.${since}&limit=5000`)).length;

function occasion(now) {
  const y = new Date(now).getFullYear();
  const sun3 = (yy) => { const d = new Date(yy, 5, 1); d.setDate(1 + ((7 - d.getDay()) % 7) + 14); return d; };
  const list = [];
  [y, y + 1].forEach((yy) => list.push(['San Valentín', new Date(yy, 1, 14)], ['Día de las Madres', new Date(yy, 4, 10)], ['Día del Padre', sun3(yy)], ['Día de Muertos', new Date(yy, 10, 2)], ['Navidad', new Date(yy, 11, 24)], ['Año Nuevo', new Date(yy, 11, 31)]));
  return list.map(([n, d]) => ({ n, d, days: Math.ceil((d - now) / DAY) })).filter((o) => o.days >= 0).sort((a, b) => a.days - b.days)[0];
}

async function datos(now = Date.now()) {
  const a = new Date(now - 7 * DAY).toISOString(), b = new Date(now - 14 * DAY).toISOString();
  const [orders, ventas, movs, revs, cups] = await Promise.all([
    get(`orders?select=reference,status,paid_at,shipped_at,delivered_at,created_at,total,items,customer_name,customer_email,customer_phone&paid_at=gte.${b}&order=paid_at.desc&limit=3000`),
    get(`ventas_manuales?select=fecha,sku,qty,total,cliente,telefono,anulada&fecha=gte.${b.slice(0, 10)}&limit=3000`),
    get('inventario_movs?select=sku,qty,tipo&limit=5000'),
    get('reviews?select=status,stars,created_at&limit=2000'),
    get(`cupones?select=status,created_at,used_at&created_at=gte.${b}&limit=3000`)
  ]);
  const open = await get('orders?select=reference,status,paid_at,shipped_at,customer_name&status=in.(nuevo,preparando,enviado)&order=paid_at.asc&limit=200');
  const [cot, subs, exps, cotPend] = await Promise.all([cnt('cotizaciones', 'created_at', a), cnt('subscribers', 'created_at', a), cnt('expedientes', 'created_at', a), get('cotizaciones?select=id&status=eq.nueva&limit=500').then((x) => x.length)]);
  const ev = [];
  orders.filter((o) => PAID.includes(o.status) && o.paid_at).forEach((o) => { const u = {}; (o.items || []).forEach((i) => { const s = SKU_OF[i.id]; if (s) u[s] = (u[s] || 0) + (Number(i.quantity) || 1); }); ev.push({ at: Date.parse(o.paid_at), ch: 'web', total: Number(o.total || 0), u, who: String(o.customer_phone || o.customer_email || o.customer_name || '').toLowerCase() }); });
  ventas.filter((v) => !v.anulada).forEach((v) => ev.push({ at: Date.parse(v.fecha + 'T12:00:00-06:00'), ch: 'man', total: Number(v.total || 0), u: { [v.sku]: Number(v.qty) || 0 }, who: String(v.telefono || v.cliente || '').toLowerCase() }));
  const now7 = ev.filter((e) => e.at >= Date.parse(a)), prev7 = ev.filter((e) => e.at < Date.parse(a));
  const sum = (es) => es.reduce((s, e) => s + e.total, 0), units = (es) => es.reduce((s, e) => s + Object.values(e.u).reduce((x, y) => x + y, 0), 0);
  const bySku = {}; now7.forEach((e) => Object.entries(e.u).forEach(([s, q]) => { bySku[s] = (bySku[s] || 0) + q; }));
  const stock = Object.fromEntries(Object.keys(P.SKUS).map((k) => [k, 0])); movs.forEach((m) => { if (m.sku in stock) stock[m.sku] += Number(m.qty) || 0; });
  const web = now7.filter((e) => e.ch === 'web');
  return {
    desde: a, hasta: new Date(now).toISOString(),
    venta: sum(now7), ventaAnt: sum(prev7), n: now7.length, nAnt: prev7.length, botellas: units(now7), web: sum(web), man: sum(now7.filter((e) => e.ch === 'man')),
    ticket: web.length ? sum(web) / web.length : 0, bySku, clientes: new Set(now7.map((e) => e.who).filter(Boolean)).size,
    nuevos: open.filter((o) => o.status === 'nuevo'), prep: open.filter((o) => o.status === 'preparando' && Date.now() - Date.parse(o.paid_at) > 2 * DAY), camino: open.filter((o) => o.status === 'enviado' && o.shipped_at && Date.now() - Date.parse(o.shipped_at) > 7 * DAY),
    revPend: revs.filter((r) => r.status === 'pendiente').length, revNew: revs.filter((r) => Date.parse(r.created_at) >= Date.parse(a)).length,
    cupNew: cups.filter((c) => c.status !== 'pendiente' && Date.parse(c.created_at) >= Date.parse(a)).length, cupUsed: cups.filter((c) => c.used_at && Date.parse(c.used_at) >= Date.parse(a)).length,
    cot, subs, exps, cotPend, stock, invOn: movs.some((m) => m.tipo === 'entrada' || m.tipo === 'ajuste'), occ: occasion(now)
  };
}

function recomendaciones(d) {
  const r = [];
  if (d.nuevos.length) r.push(`Confirma ${pl(d.nuevos.length, 'pedido nuevo', 'pedidos nuevos')} por WhatsApp: ${d.nuevos.slice(0, 3).map((o) => o.reference).join(', ')}.`);
  if (d.prep.length) r.push(`${pl(d.prep.length, 'pedido lleva', 'pedidos llevan')} más de 2 días en Preparando. Si ya salieron, captura la guía para que al cliente le llegue su correo.`);
  if (d.camino.length) r.push(`${pl(d.camino.length, 'envío lleva', 'envíos llevan')} más de una semana en camino. Revisa la guía y márcalos como Entregado.`);
  if (!d.invOn) r.push('Captura el conteo inicial de botellas en Bodega. Sin él, el panel no te puede avisar cuando se esté acabando algo.');
  else { const low = Object.entries(d.stock).filter(([k, v]) => v <= LOW); if (low.length) r.push(`Quedan pocas botellas: ${low.map(([k, v]) => `${NAME[k]} (${v})`).join(', ')}.`); }
  if (d.revPend) r.push(`Publica o descarta ${pl(d.revPend, 'reseña', 'reseñas')} en el panel. Las reseñas publicadas suben la calificación en la página.`);
  if (d.cotPend) r.push(`${d.cotPend === 1 ? 'Hay 1 cotización' : 'Hay ' + d.cotPend + ' cotizaciones'} sin contestar. Ábrela en el panel, en Clientes, y contesta por WhatsApp el mismo día.`);
  if (d.n === 0) r.push('Semana sin ventas. Manda la campaña de temporada desde Clientes y publica una historia con link a la tienda.');
  else if (d.ventaAnt && d.venta < d.ventaAnt * 0.7) r.push(`Vendiste menos que la semana pasada (${money(d.venta)} contra ${money(d.ventaAnt)}). Escríbele a quien ya te compró: en Clientes está la lista de a quién escribirle hoy.`);
  if (d.occ && d.occ.days <= 21) r.push(`Faltan ${pl(d.occ.days, 'día', 'días')} para ${d.occ.n}. Avisa la fecha límite de envío y prepara los mensajes en Clientes, Campaña de temporada.`);
  if (!r.length) r.push('Todo al día. Aprovecha para pedir reseñas a quienes ya recibieron su pedido.');
  return r.slice(0, 6);
}

function render(d) {
  const delta = (x, y) => (!y ? (x ? 'primera semana con ventas' : '') : `${x >= y ? '↑' : '↓'} ${Math.abs(Math.round(((x - y) / y) * 100))}% vs. semana anterior`);
  const kpi = (label, val, sub) => `<td width="50%" valign="top" style="padding:14px 16px;border:1px solid #EAE5DC;border-radius:14px"><p style="margin:0;font-size:13px;color:#6B675F">${label}</p><p style="margin:4px 0 0;font-family:Georgia,serif;font-size:30px;line-height:1.1;color:#17161A">${val}</p>${sub ? `<p style="margin:4px 0 0;font-size:12.5px;color:#6B675F">${sub}</p>` : ''}</td>`;
  const row = (k, v) => `<tr><td style="padding:7px 0;font-size:15px;color:#33312D;border-bottom:1px solid #F1ECE4">${k}</td><td align="right" style="padding:7px 0;font-size:15px;color:#17161A;border-bottom:1px solid #F1ECE4;white-space:nowrap"><b>${v}</b></td></tr>`;
  const h3 = (t) => `<h3 style="margin:26px 0 8px;font-size:15px;font-weight:600;color:#17161A">${t}</h3>`;
  const prods = Object.keys(NAME).filter((k) => d.bySku[k]).map((k) => row(NAME[k], pl(d.bySku[k], 'botella', 'botellas'))).join('') || row('Sin botellas vendidas', '');
  const pend = [row('Pedidos por confirmar', d.nuevos.length), row('Cotizaciones sin contestar', d.cotPend), row('Más de 2 días en Preparando', d.prep.length), row('En camino hace más de 7 días', d.camino.length), row('Reseñas por revisar', d.revPend)].join('');
  const entra = [row('Cotizaciones nuevas', d.cot), row('Suscriptores nuevos', d.subs), row('Historias de Expedientes', d.exps), row('Reseñas nuevas', d.revNew), row('Cupones que se usaron', d.cupUsed)].join('');
  const bod = d.invOn ? Object.entries(d.stock).map(([k, v]) => row(NAME[k], `<span style="color:${v <= LOW ? '#C0180F' : '#17161A'}">${v}</span>`)).join('') : row('Falta el conteo inicial', '');
  const recs = recomendaciones(d).map((t) => `<li style="margin:0 0 10px;font-size:15px;line-height:1.5;color:#33312D">${esc(t)}</li>`).join('');
  const html = `<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#F4F1EC;font-family:-apple-system,'Segoe UI',Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:28px 14px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td align="center" style="padding:0 0 18px"><img src="${SITE}/assets/img/icon-192.png?v=sello" width="60" height="60" alt="Los Muertos Mezcal" style="display:block;border:0"></td></tr>
<tr><td style="background:#fff;border-radius:20px;padding:28px 26px">
<p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#C0180F">Reporte semanal</p>
<h1 style="margin:0 0 6px;font-family:Georgia,serif;font-weight:400;font-size:32px;line-height:1.1;color:#17161A">${money(d.venta)} vendidos</h1>
<p style="margin:0 0 18px;font-size:15px;color:#6B675F">Del ${day(d.desde)} al ${day(d.hasta)}. ${esc(delta(d.venta, d.ventaAnt))}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="8" style="margin:0 -8px"><tr>${kpi('Ventas', d.n, delta(d.n, d.nAnt))}${kpi('Botellas', d.botellas, '')}</tr><tr>${kpi('Página / manuales', `${money(d.web)} / ${money(d.man)}`, '')}${kpi('Ticket promedio en la página', d.ticket ? money(d.ticket) : '–', pl(d.clientes, 'cliente', 'clientes') + ' compraron')}</tr></table>
${h3('Qué hacer esta semana')}<ol style="margin:0;padding-left:20px">${recs}</ol>
${h3('Qué se vendió')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${prods}</table>
${h3('Pendientes')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${pend}</table>
${h3('Lo que entró')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${entra}</table>
${h3('En bodega')}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${bod}</table>
${d.occ ? `<p style="margin:22px 0 0;font-size:14px;color:#6B675F">Próxima fecha que vende: <b style="color:#17161A">${d.occ.n}</b>, en ${pl(d.occ.days, 'día', 'días')}.</p>` : ''}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 0"><tr><td style="border-radius:999px;background:#17161A"><a href="${SITE}/panel" style="display:inline-block;padding:13px 22px;font-size:15px;font-weight:600;color:#fff;text-decoration:none">Abrir el panel</a></td><td style="padding-left:14px"><a href="https://dash.cloudflare.com/5ca15f9769fae32aa92f626d38a09794/web-analytics" style="font-size:14px;color:#6B675F">Ver visitas en Cloudflare</a></td></tr></table>
</td></tr><tr><td align="center" style="padding:16px 0 0;font-size:12px;color:#6B675F">Llega cada lunes a las 9 a.m. Se arma solo con los datos de la tienda.</td></tr></table></td></tr></table></body></html>`;
  const text = `Reporte semanal Los Muertos Mezcal\n${money(d.venta)} vendidos (${pl(d.n, 'venta', 'ventas')}, ${pl(d.botellas, 'botella', 'botellas')}). ${delta(d.venta, d.ventaAnt)}\n\nQué hacer:\n${recomendaciones(d).map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\n${SITE}/panel`;
  return { subject: `Reporte semanal · ${money(d.venta)} vendidos · ${day(d.desde)} al ${day(d.hasta)}`, html, text };
}

/* manda el reporte a ADMIN_EMAIL; si no es forzado, solo una vez cada 6 días (lo registra en crm_toques) */
async function mandar({ force = false } = {}) {
  if (!force) {
    const last = await get('crm_toques?select=created_at&tipo=eq.reporte&order=created_at.desc&limit=1');
    if (last[0] && Date.now() - Date.parse(last[0].created_at) < 6 * DAY) return { ok: true, skipped: 'ya se mandó esta semana' };
  }
  const d = await datos();
  const m = render(d);
  const r = await correo.toAdmins(m, 'reporte-' + new Date().toISOString().slice(0, 13));
  if (r && r.ok) await sb('crm_toques', { method: 'POST', body: { cliente: 'nom:__sistema__', tipo: 'reporte', ref: m.subject.slice(0, 60), estado: 'hecho' } }).catch(() => null);
  return { ok: !!(r && r.ok), status: r && r.status, venta: d.venta };
}

module.exports = { datos, render, mandar, recomendaciones };
