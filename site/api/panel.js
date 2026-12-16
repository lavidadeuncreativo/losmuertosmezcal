/* API del panel de pedidos (losmuertosmezcal.mx/panel). Todo entra por POST { action, ... }.
   Solo responde con sesión válida, salvo "login". */
const { json, sb, sameSite, limited, ipOf, clean } = require('./_lib');
const P = require('./_panel');
const { SKU_OF, newCode } = require('./_cupones');
const correo = require('./_correo');
const k = (s) => Object.prototype.hasOwnProperty.call(P.SKUS, s);

const readBig = async (req, max) => {
  if (req.body && typeof req.body === 'object') return req.body;
  let raw = ''; for await (const c of req) { raw += c; if (raw.length > max) throw new Error('too big'); }
  try { return JSON.parse(raw || '{}'); } catch (e) { return null; }
};

const LIST_FIELDS = 'reference,status,created_at,paid_at,total,shipping_cost,customer_name,customer_phone,items,carrier,tracking_number,shipped_at,delivered_at,notes,internal_note';
const nowIso = () => new Date().toISOString();
const addHistory = (o, entry) => [...(Array.isArray(o.history) ? o.history : []), { at: nowIso(), ...entry }].slice(-60);

/* lo que el panel recibe de un pedido (sin datos internos de Stripe que no se usan) */
const view = (o) => {
  const photos = (Array.isArray(o.photos) ? o.photos : []).map((p, i) => ({ i, kind: p.kind || 'paquete', at: p.at }));
  return {
    reference: o.reference, status: o.status, created_at: o.created_at, paid_at: o.paid_at, total: o.total, shipping_cost: o.shipping_cost,
    items: o.items || [], discount_code: o.discount_code, next_coupon: o.next_coupon,
    customer_name: o.customer_name, customer_email: o.customer_email, customer_phone: o.customer_phone, shipping_address: o.shipping_address,
    notes: o.notes, internal_note: o.internal_note || '', carrier: o.carrier || '', tracking_number: o.tracking_number || '', tracking_url: o.tracking_url || '',
    tracking_link: P.trackUrl(o), shipped_at: o.shipped_at, delivered_at: o.delivered_at, stripe_payment_intent: o.stripe_payment_intent,
    track_token: o.track_token || '', photos, history: Array.isArray(o.history) ? o.history : []
  };
};

/* se asegura de que el pedido tenga su liga privada de seguimiento */
const withToken = async (o) => {
  if (o.track_token) return o;
  const t = P.newToken();
  const r = await P.patchOrder(o.reference, { track_token: t });
  return r.ok && Array.isArray(r.data) && r.data[0] ? r.data[0] : { ...o, track_token: '' };
};

const A = {
  async login(body, req, res) {
    if (!P.pass()) return json(res, 503, { error: 'Falta configurar la contraseña del panel (PANEL_PASSWORD en Cloudflare).' });
    if (limited('panel-login:' + ipOf(req), 6, 15 * 60 * 1000)) return json(res, 429, { error: 'Demasiados intentos. Espera 15 minutos.' });
    if (!P.checkPassword(body.password)) return json(res, 401, { error: 'Contraseña incorrecta.' });
    P.setSession(res); return json(res, 200, { ok: true });
  },
  async logout(body, req, res) { P.clearSession(res); return json(res, 200, { ok: true }); },
  async me(body, req, res) { return json(res, 200, { ok: true, carriers: Object.keys(P.CARRIERS), status: P.STATUS, settable: P.SETTABLE, skus: P.SKUS }); },

  async list(body, req, res) {
    const r = await sb(`orders?select=${LIST_FIELDS}&order=created_at.desc&limit=500`, { prefer: '' });
    if (r.missing) return json(res, 503, { error: 'La base de datos no está conectada.' });
    if (!r.ok) return json(res, 502, { error: 'No se pudieron leer los pedidos.', detail: r.status });
    return json(res, 200, { ok: true, orders: r.data || [] });
  },

  async get(body, req, res) {
    let o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    o = await withToken(o);
    return json(res, 200, { ok: true, order: view(o) });
  },

  async status(body, req, res) {
    const st = clean(body.status, 20);
    if (!P.SETTABLE.includes(st)) return json(res, 400, { error: 'Estado no válido.' });
    const o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    if (o.status === 'cancelado' && st !== 'cancelado') return json(res, 409, { error: 'Un pedido cancelado ya no se puede reactivar. Si el cliente sigue interesado, que haga un pedido nuevo.' });
    if (o.status === 'pendiente_pago' && st !== 'cancelado') return json(res, 409, { error: 'Este pedido no está pagado. Revisa en Stripe antes de moverlo.' });
    const patch = { status: st, history: addHistory(o, { status: st }) };
    if (st === 'enviado' && !o.shipped_at) patch.shipped_at = nowIso();
    if (st === 'entregado' && !o.delivered_at) patch.delivered_at = nowIso();
    const r = await P.patchOrder(o.reference, patch);
    if (!r.ok) return json(res, 502, { error: 'No se guardó el cambio.' });
    /* al cancelar un pedido pagado, las botellas regresan al inventario */
    if (st === 'cancelado' && o.paid_at && o.status !== 'cancelado') {
      const back = (o.items || []).filter((i) => SKU_OF[i.id]).map((i) => ({ sku: SKU_OF[i.id], qty: Math.abs(Number(i.quantity) || 1), tipo: 'cancelacion', ref: o.reference }));
      if (back.length) await sb('inventario_movs', { method: 'POST', body: back });
    }
    /* la primera vez que sale, le llega al cliente el correo con su guía */
    let mailed = false;
    if (st === 'enviado' && !o.shipped_at && r.data[0].customer_email) {
      const row = await withToken(r.data[0]);
      const m = await correo.alEnviar(row, P.trackUrl(row)).catch(() => ({ ok: false }));
      mailed = !!(m && m.ok);
      if (mailed) await P.patchOrder(o.reference, { history: addHistory(row, { mail: 'envio' }) });
      return json(res, 200, { ok: true, mailed, order: view(mailed ? { ...row, history: addHistory(row, { mail: 'envio' }) } : row) });
    }
    return json(res, 200, { ok: true, order: view(r.data[0]) });
  },

  /* ---------- inventario ---------- */
  async inv(body, req, res) {
    const r = await sb('inventario_movs?select=id,created_at,sku,qty,tipo,ref,nota&order=created_at.desc&limit=2000', { prefer: '' });
    if (!r.ok) return json(res, r.status === 404 ? 503 : 502, { error: r.status === 404 ? 'Falta crear las tablas de inventario (migración v26).' : 'No se pudo leer el inventario.' });
    const stock = Object.fromEntries(Object.keys(P.SKUS).map((k) => [k, 0]));
    (r.data || []).forEach((m) => { if (k(m.sku)) stock[m.sku] += Number(m.qty) || 0; });
    return json(res, 200, { ok: true, skus: P.SKUS, stock, movs: (r.data || []).slice(0, 150) });
  },
  async inv_mov(body, req, res) {
    const sku = clean(body.sku, 20), tipo = body.tipo === 'ajuste' ? 'ajuste' : 'entrada', qty = Math.trunc(Number(body.qty));
    if (!k(sku)) return json(res, 400, { error: 'Elige el producto.' });
    if (!qty || Math.abs(qty) > 5000 || (tipo === 'entrada' && qty < 0)) return json(res, 400, { error: tipo === 'entrada' ? 'Escribe cuántas botellas entraron.' : 'Escribe cuántas botellas sumar o restar (ej. -2).' });
    const r = await sb('inventario_movs', { method: 'POST', body: { sku, qty, tipo, nota: clean(body.nota, 200) || null } });
    if (!r.ok) return json(res, 502, { error: 'No se guardó el movimiento.' });
    return A.inv(body, req, res);
  },

  /* ---------- ventas manuales (conocidos, eventos, sin marbete) ---------- */
  async ventas(body, req, res) {
    const r = await sb('ventas_manuales?select=*&order=fecha.desc,created_at.desc&limit=500', { prefer: '' });
    if (!r.ok) return json(res, r.status === 404 ? 503 : 502, { error: r.status === 404 ? 'Falta crear las tablas de ventas (migración v26).' : 'No se pudieron leer las ventas.' });
    return json(res, 200, { ok: true, skus: P.SKUS, ventas: r.data || [] });
  },
  async venta(body, req, res) {
    const sku = clean(body.sku, 20), qty = Math.trunc(Number(body.qty)), precio = Math.round(Number(body.precio) * 100) / 100;
    if (!k(sku)) return json(res, 400, { error: 'Elige el producto.' });
    if (!(qty >= 1 && qty <= 500)) return json(res, 400, { error: 'Escribe cuántas botellas vendiste.' });
    if (!(precio >= 0 && precio <= 100000)) return json(res, 400, { error: 'Escribe el precio por botella.' });
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(String(body.fecha || '')) ? body.fecha : new Date(Date.now() - 6 * 3600e3).toISOString().slice(0, 10);
    const pago = ['efectivo', 'transferencia', 'tarjeta', 'otro'].includes(body.pago) ? body.pago : 'efectivo';
    const r = await sb('ventas_manuales', { method: 'POST', prefer: 'return=representation', body: { sku, qty, precio, total: Math.round(precio * qty * 100) / 100, fecha, pago, cliente: clean(body.cliente, 80) || null, telefono: clean(body.telefono, 30) || null, nota: clean(body.nota, 300) || null } });
    if (!r.ok || !Array.isArray(r.data) || !r.data[0]) return json(res, 502, { error: 'No se guardó la venta.' });
    await sb('inventario_movs', { method: 'POST', body: { sku, qty: -qty, tipo: 'venta_manual', ref: 'VM-' + r.data[0].id } });
    return json(res, 200, { ok: true, venta: r.data[0] });
  },
  async anular_venta(body, req, res) {
    const id = Math.trunc(Number(body.id));
    const r = await sb(`ventas_manuales?id=eq.${id}&anulada=eq.false`, { method: 'PATCH', prefer: 'return=representation', body: { anulada: true } });
    if (!r.ok || !Array.isArray(r.data) || !r.data[0]) return json(res, 404, { error: 'Esa venta ya estaba anulada o no existe.' });
    const v = r.data[0];
    await sb('inventario_movs', { method: 'POST', body: { sku: v.sku, qty: v.qty, tipo: 'anulacion', ref: 'VM-' + v.id } });
    return json(res, 200, { ok: true });
  },

  /* ---------- tablero ---------- */
  async resumen(body, req, res) {
    const since = new Date(Date.now() - 400 * 86400e3).toISOString();
    const [o, v, i] = await Promise.all([
      sb(`orders?select=reference,status,created_at,paid_at,shipped_at,delivered_at,total,shipping_cost,items,customer_name,customer_email,customer_phone,discount_code,next_coupon,shipping_address&paid_at=gte.${since}&order=paid_at.desc&limit=3000`, { prefer: '' }),
      sb(`ventas_manuales?select=id,created_at,fecha,sku,qty,precio,total,pago,cliente,telefono,anulada&fecha=gte.${since.slice(0, 10)}&limit=3000`, { prefer: '' }),
      sb('inventario_movs?select=sku,qty&limit=5000', { prefer: '' })
    ]);
    if (!o.ok) return json(res, 502, { error: 'No se pudieron leer los pedidos.' });
    const stock = Object.fromEntries(Object.keys(P.SKUS).map((s) => [s, 0]));
    if (i.ok) (i.data || []).forEach((m) => { if (k(m.sku)) stock[m.sku] += Number(m.qty) || 0; });
    /* de la dirección solo sale el estado (para la gráfica de dónde compran) */
    const orders = (o.data || []).map(({ shipping_address: a, ...x }) => ({ ...x, estado: (a && (a.state || a.estado)) || null }));
    return json(res, 200, { ok: true, skus: P.SKUS, paid: P.PAID, orders, ventas: v.ok ? (v.data || []).filter((x) => !x.anulada) : [], stock, inventario: i.ok });
  },

  /* ---------- clientes y estrategia ---------- */
  async clientes(body, req, res) {
    const [c, t, n] = await Promise.all([
      sb('cupones?select=code,pct,status,order_ref,customer_email,customer_name,customer_phone,created_at,activated_at,used_at,used_order_ref&status=neq.pendiente&order=created_at.desc&limit=3000', { prefer: '' }),
      sb('crm_toques?select=id,created_at,cliente,tipo,ref,estado,texto,hasta&order=created_at.desc&limit=4000', { prefer: '' }),
      sb('crm_notas?select=cliente,nota,updated_at&limit=3000', { prefer: '' })
    ]);
    return json(res, 200, { ok: true, cupones: c.ok ? c.data || [] : [], toques: t.ok ? t.data || [] : [], notas: n.ok ? n.data || [] : [], crm: t.ok && n.ok });
  },
  async toque(body, req, res) {
    const cliente = clean(body.cliente, 120), tipo = clean(body.tipo, 30);
    if (!/^(tel|mail|nom):/.test(cliente) || !tipo) return json(res, 400, { error: 'Datos no válidos.' });
    const estado = body.estado === 'saltado' ? 'saltado' : 'hecho';
    const hasta = /^\d{4}-\d{2}-\d{2}$/.test(String(body.hasta || '')) ? body.hasta : null;
    const r = await sb('crm_toques', { method: 'POST', prefer: 'return=representation', body: { cliente, tipo, ref: clean(body.ref, 60) || null, estado, texto: clean(body.texto, 2000) || null, hasta } });
    if (!r.ok || !Array.isArray(r.data)) return json(res, r.status === 404 ? 503 : 502, { error: r.status === 404 ? 'Falta crear las tablas de clientes (migración v27).' : 'No se guardó.' });
    return json(res, 200, { ok: true, toque: r.data[0] });
  },
  async cupon_nuevo(body, req, res) {
    const pct = Math.trunc(Number(body.pct)) || 10;
    if (pct < 5 || pct > 30) return json(res, 400, { error: 'El descuento va de 5% a 30%.' });
    const name = clean(body.name, 80), phone = clean(body.phone, 30), email = clean(body.email, 120).toLowerCase();
    if (!name && !phone && !email) return json(res, 400, { error: 'Falta saber para quién es el cupón.' });
    for (let i = 0; i < 3; i++) {
      const code = newCode();
      const r = await sb('cupones', { method: 'POST', prefer: 'return=representation', body: { code, pct, status: 'activo', order_ref: clean(body.ref, 30) || null, activated_at: nowIso(), customer_name: name || null, customer_phone: phone || null, customer_email: email || null } });
      if (r.ok && Array.isArray(r.data) && r.data[0]) return json(res, 200, { ok: true, cupon: r.data[0] });
      if (r.missing) break;
    }
    return json(res, 502, { error: 'No se pudo crear el cupón.' });
  },
  async cupon_anular(body, req, res) {
    const code = clean(body.code, 24).toUpperCase();
    if (!/^LM-[A-Z0-9]{6}$/.test(code)) return json(res, 400, { error: 'Código no válido.' });
    const r = await sb(`cupones?code=eq.${code}&status=eq.activo`, { method: 'PATCH', prefer: 'return=representation', body: { status: 'anulado' } });
    if (!r.ok || !Array.isArray(r.data) || !r.data[0]) return json(res, 404, { error: 'Ese cupón ya no está activo.' });
    return json(res, 200, { ok: true, cupon: r.data[0] });
  },
  async nota_cliente(body, req, res) {
    const cliente = clean(body.cliente, 120), nota = clean(body.nota, 2000);
    if (!/^(tel|mail|nom):/.test(cliente)) return json(res, 400, { error: 'Datos no válidos.' });
    const key = encodeURIComponent(cliente);
    let r = await sb(`crm_notas?cliente=eq.${key}`, { method: 'PATCH', prefer: 'return=representation', body: { nota, updated_at: nowIso() } });
    if (r.ok && Array.isArray(r.data) && !r.data.length) r = await sb('crm_notas', { method: 'POST', prefer: 'return=representation', body: { cliente, nota } });
    if (!r.ok) return json(res, r.status === 404 ? 503 : 502, { error: r.status === 404 ? 'Falta crear las tablas de clientes (migración v27).' : 'No se guardó la nota.' });
    return json(res, 200, { ok: true });
  },

  /* ---------- reseñas ---------- */
  async resenas(body, req, res) {
    const r = await sb('reviews?select=*&order=created_at.desc&limit=300', { prefer: '' });
    if (!r.ok) return json(res, 502, { error: 'No se pudieron leer las reseñas.' });
    return json(res, 200, { ok: true, resenas: r.data || [] });
  },
  async resena_estado(body, req, res) {
    const id = Math.trunc(Number(body.id)), st = ['pendiente', 'publicada', 'rechazada'].includes(body.status) ? body.status : null;
    if (!id || !st) return json(res, 400, { error: 'Datos no válidos.' });
    const r = await sb(`reviews?id=eq.${id}`, { method: 'PATCH', prefer: 'return=representation', body: { status: st } });
    if (!r.ok || !Array.isArray(r.data) || !r.data[0]) return json(res, 404, { error: 'No encontré esa reseña.' });
    return json(res, 200, { ok: true, resena: r.data[0] });
  },

  async envio(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    const carrier = clean(body.carrier, 40), url = clean(body.tracking_url, 400);
    if (url && !/^https:\/\/[^\s]+$/.test(url)) return json(res, 400, { error: 'La liga de rastreo debe empezar con https://' });
    const patch = { carrier: carrier || null, tracking_number: clean(body.tracking_number, 60).replace(/\s+/g, '') || null, tracking_url: url || null };
    if (patch.tracking_number && patch.tracking_number !== o.tracking_number) patch.history = addHistory(o, { guia: `${carrier} ${patch.tracking_number}` });
    const r = await P.patchOrder(o.reference, patch);
    if (!r.ok) return json(res, 502, { error: 'No se guardó la guía.' });
    return json(res, 200, { ok: true, order: view(r.data[0]) });
  },

  async nota(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30), 'reference');
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    const r = await P.patchOrder(o.reference, { internal_note: clean(body.note, 1000) || null });
    if (!r.ok) return json(res, 502, { error: 'No se guardó la nota.' });
    return json(res, 200, { ok: true, order: view(r.data[0]) });
  },

  async foto(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
    if (!m) return json(res, 400, { error: 'La foto no se pudo leer. Intenta con otra.' });
    const bytes = Buffer.from(m[3], 'base64');
    if (bytes.length > 3 * 1024 * 1024) return json(res, 413, { error: 'La foto pesa demasiado.' });
    const photos = Array.isArray(o.photos) ? o.photos : [];
    if (photos.length >= 8) return json(res, 400, { error: 'Máximo 8 fotos por pedido.' });
    const kind = body.kind === 'guia' ? 'guia' : 'paquete';
    const path = `${o.reference}/${Date.now()}-${kind}.${m[2] === 'jpeg' ? 'jpg' : m[2]}`;
    const up = await P.upload(path, bytes, m[1]);
    if (!up.ok) return json(res, 502, { error: 'No se pudo guardar la foto.', detail: up.status });
    const r = await P.patchOrder(o.reference, { photos: [...photos, { path, kind, at: nowIso() }] });
    if (!r.ok) { await P.remove(path); return json(res, 502, { error: 'La foto subió pero no quedó ligada al pedido.' }); }
    return json(res, 200, { ok: true, order: view(await withToken(r.data[0])) });
  },

  async borrar_foto(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    const photos = Array.isArray(o.photos) ? o.photos : [], i = Number(body.i);
    if (!Number.isInteger(i) || !photos[i]) return json(res, 404, { error: 'Esa foto ya no existe.' });
    const r = await P.patchOrder(o.reference, { photos: photos.filter((_, k) => k !== i) });
    if (!r.ok) return json(res, 502, { error: 'No se borró la foto.' });
    await P.remove(photos[i].path);
    return json(res, 200, { ok: true, order: view(r.data[0]) });
  },

  /* cotizaciones de kits y cerámica (llegan del formulario de la página) */
  async cotizaciones(body, req, res) {
    const since = new Date(Date.now() - 180 * 864e5).toISOString();
    const r = await sb(`cotizaciones?select=id,created_at,tipo,qty,color,mode,occasion,event_date,name,company,phone,email,message,status&created_at=gte.${since}&order=created_at.desc&limit=500`, { prefer: '' });
    if (!r.ok) return json(res, 502, { error: 'No se pudieron leer las cotizaciones.' });
    return json(res, 200, { ok: true, cotizaciones: r.data || [] });
  },
  async cotizacion_estado(body, req, res) {
    const id = Math.trunc(Number(body.id)), st = ['nueva', 'cotizada', 'ganada', 'perdida'].includes(body.status) ? body.status : '';
    if (!id || !st) return json(res, 400, { error: 'Datos no válidos.' });
    const r = await sb(`cotizaciones?id=eq.${id}`, { method: 'PATCH', prefer: 'return=representation', body: { status: st } });
    if (!r.ok || !Array.isArray(r.data) || !r.data[0]) return json(res, 404, { error: 'No encontré esa cotización.' });
    return json(res, 200, { ok: true, cotizacion: r.data[0] });
  },

  /* reporte semanal a pedido (botón en Inicio): siempre se manda */
  async reporte(body, req, res) {
    if (!process.env.RESEND_API_KEY) return json(res, 503, { error: 'Falta la clave de Resend.' });
    const r = await require('./_reporte').mandar({ force: true }).catch(() => ({ ok: false }));
    return json(res, r.ok ? 200 : 502, r.ok ? { ok: true } : { error: 'No se pudo mandar el reporte.' });
  },

  /* mandar (o volver a mandar) un correo desde la ficha del pedido */
  async correo(body, req, res) {
    const kind = ['pedido', 'envio', 'admin'].includes(body.kind) ? body.kind : '';
    if (!kind) return json(res, 400, { error: 'Correo no válido.' });
    if (!process.env.RESEND_API_KEY) return json(res, 503, { error: 'Falta la clave de Resend (RESEND_API_KEY en Cloudflare).' });
    let o = await P.getOrder(clean(body.ref, 30));
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    if (o.status === 'pendiente_pago' && kind !== 'admin') return json(res, 409, { error: 'Este pedido todavía no está pagado.' });
    if (kind !== 'admin' && !o.customer_email) return json(res, 400, { error: 'Este pedido no tiene correo del cliente.' });
    o = await withToken(o);
    const stamp = String(Date.now());
    const m = kind === 'pedido' ? correo.pedidoCliente(o) : kind === 'envio' ? correo.envioCliente(o, P.trackUrl(o)) : correo.pedidoAdmin(o);
    const to = kind === 'admin' ? String(process.env.ADMIN_EMAIL || '').split(',').map((x) => x.trim()).filter(Boolean) : o.customer_email;
    const r = await correo.send({ to, ...m, key: `manual-${kind}-${o.reference}-${stamp}` });
    if (!r.ok) return json(res, 502, { error: r.status === 403 || r.status === 422 ? 'Resend no lo mandó. Revisa que el dominio esté verificado en Resend.' : 'No se pudo mandar el correo.', detail: r.status });
    const h = addHistory(o, { mail: kind });
    await P.patchOrder(o.reference, { history: h });
    return json(res, 200, { ok: true, to: kind === 'admin' ? (to.length === 1 ? 'tu correo de avisos' : 'tus ' + to.length + ' correos de avisos') : o.customer_email, order: view({ ...o, history: h }) });
  },

  async wa(body, req, res) {
    const o = await P.getOrder(clean(body.ref, 30), 'reference,history');
    if (!o) return json(res, 404, { error: 'No encontré ese pedido.' });
    await P.patchOrder(o.reference, { history: addHistory(o, { wa: clean(body.kind, 20) }) });
    return json(res, 200, { ok: true });
  }
};

module.exports = async (req, res) => {
  if (req.method !== 'POST') return json(res, 405, { error: 'Método no permitido' });
  if (!sameSite(req)) return json(res, 403, { error: 'Petición no permitida.' });
  if (limited('panel:' + ipOf(req), 400, 10 * 60 * 1000)) return json(res, 429, { error: 'Demasiadas peticiones. Espera un momento.' });
  const body = await readBig(req, 4.5 * 1024 * 1024).catch(() => null);
  if (!body || typeof body !== 'object') return json(res, 400, { error: 'Datos no válidos.' });
  const fn = A[body.action];
  if (!fn) return json(res, 400, { error: 'Acción no válida.' });
  if (body.action !== 'login' && !P.session(req)) return json(res, 401, { error: 'Tu sesión terminó. Vuelve a entrar.', login: true });
  try { return await fn(body, req, res); } catch (e) { return json(res, 500, { error: 'Algo falló en el servidor.' }); }
};
