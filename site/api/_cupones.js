/* Cupones de "10% en tu próxima compra".
   - Cada pago con tarjeta genera un código único (LM-XXXXXX) que nace "pendiente" al abrir el pago
     y se vuelve "activo" cuando Stripe confirma el cobro, guardado con el correo, nombre y teléfono del comprador.
   - Es de un solo uso: al pagar otra compra con él, queda "usado" y ligado a ese pedido.
   - Promociones manuales (opcional): DISCOUNT_CODES="NAVIDAD15:15,OTRO:10" en Vercel. No hay ningún código público por defecto. */
const crypto = require('crypto');
const { sb } = require('./_lib');
const correo = require('./_correo');

const NEXT_PCT = Number(process.env.NEXT_PURCHASE_PCT || 10);
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => 'LM-' + Array.from(crypto.randomBytes(6), (b) => ABC[b % ABC.length]).join('');
const norm = (c) => String(c || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);

const manual = () => Object.fromEntries(String(process.env.DISCOUNT_CODES || '').split(',').map((x) => x.trim().split(':'))
  .filter((x) => x[0] && Number(x[1]) > 0).map(([k, v]) => [k.toUpperCase(), Math.min(50, Number(v))]));

/* ¿Este código vale? Devuelve { pct, code, kind } o { pct: 0 } */
const lookup = async (raw) => {
  const code = norm(raw);
  if (!code) return { pct: 0, code: '' };
  const m = manual();
  if (m[code]) return { pct: m[code], code, kind: 'promo' };
  if (!/^LM-[A-Z0-9]{6}$/.test(code)) return { pct: 0, code };
  const r = await sb(`cupones?code=eq.${code}&status=eq.activo&select=pct`, { prefer: '' });
  const row = r.ok && Array.isArray(r.data) && r.data[0];
  return row ? { pct: Math.min(50, Number(row.pct) || 0), code, kind: 'cupon' } : { pct: 0, code };
};

/* Al abrir el pago: reserva el código que recibirá esta persona si paga. Devuelve el código o '' si no hay base de datos. */
const reserve = async ({ reference, session }) => {
  for (let i = 0; i < 3; i++) {
    const code = newCode();
    const r = await sb('cupones', { method: 'POST', body: { code, pct: NEXT_PCT, status: 'pendiente', order_ref: reference, stripe_session_id: session || null } });
    if (r.ok) return code;
    if (r.missing) return '';
  }
  return '';
};

/* Cuando el pago está confirmado (webhook o página de gracias). Se puede llamar varias veces sin duplicar nada. */
const SKU_OF = { negra: 'negra', blanca: 'blanca', ceramica: 'ceramica' };
const stockOut = async (order) => {
  const rows = (order.items || []).filter((i) => SKU_OF[i.id]).map((i) => ({ sku: SKU_OF[i.id], qty: -Math.abs(Number(i.quantity) || 1), tipo: 'venta_web', ref: order.reference }));
  if (rows.length) await sb('inventario_movs', { method: 'POST', body: rows });
};

const finalize = async (s, evCreated) => {
  const md = s.metadata || {}, cd = s.customer_details || {};
  const sd = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || {};
  const ref = s.client_reference_id || md.reference;
  if (!ref) return { ok: false };
  const paidAt = new Date((evCreated || Date.now() / 1000) * 1000).toISOString();
  const patch = {
    status: 'nuevo', stripe_session_id: s.id,
    stripe_payment_intent: typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent && s.payment_intent.id) || null,
    total: typeof s.amount_total === 'number' ? s.amount_total / 100 : undefined,
    customer_name: sd.name || cd.name || undefined, customer_email: cd.email || undefined, customer_phone: cd.phone || undefined,
    shipping_address: sd.address ? { nombre: sd.name || cd.name || '', ...sd.address } : undefined,
    payment_method: 'tarjeta', next_coupon: md.cupon_siguiente || undefined
  };
  const cpq = md.cp_cotizado, cpr = sd.address && sd.address.postal_code;
  if (cpq && cpr && String(cpr).replace(/\D/g, '') !== cpq && Number(md.envio || 0) > 0) patch.notes = `Revisar envío: se cotizó para CP ${cpq} y la dirección tiene CP ${cpr}.`;
  Object.keys(patch).forEach((k) => patch[k] === undefined && delete patch[k]);
  /* solo se marca pagado una vez (si ya estaba en otro estado, por ejemplo "enviado", no se regresa) */
  const o = await sb(`orders?reference=eq.${encodeURIComponent(ref)}&status=eq.pendiente_pago`, { method: 'PATCH', body: { ...patch, paid_at: paidAt }, prefer: 'return=representation' });
  if (o.missing) return { ok: false, missing: true };
  if (!o.ok) return { ok: false };
  /* la venta descuenta inventario una sola vez: solo cuando este aviso fue el que marcó el pedido como pagado */
  if (Array.isArray(o.data) && o.data[0]) {
    let row = o.data[0];
    await stockOut(row).catch(() => null);
    /* liga privada de seguimiento para el correo de confirmación */
    if (!row.track_token) {
      const t2 = await sb(`orders?reference=eq.${encodeURIComponent(ref)}`, { method: 'PATCH', body: { track_token: crypto.randomBytes(18).toString('base64url') }, prefer: 'return=representation' }).catch(() => null);
      if (t2 && t2.ok && Array.isArray(t2.data) && t2.data[0]) row = t2.data[0];
    }
    /* correo al cliente y aviso a ti (si RESEND_API_KEY está configurada) */
    await correo.alPagar(row).catch(() => null);
  }
  if (md.cupon_siguiente) await sb(`cupones?code=eq.${norm(md.cupon_siguiente)}&status=eq.pendiente`, { method: 'PATCH', body: { status: 'activo', activated_at: paidAt, customer_email: cd.email || null, customer_name: sd.name || cd.name || null, customer_phone: cd.phone || null } });
  if (md.cupon_usado && /^LM-/.test(md.cupon_usado)) await sb(`cupones?code=eq.${norm(md.cupon_usado)}&status=eq.activo`, { method: 'PATCH', body: { status: 'usado', used_at: paidAt, used_order_ref: ref } });
  return { ok: true };
};

module.exports = { lookup, reserve, finalize, norm, newCode, NEXT_PCT, SKU_OF };
