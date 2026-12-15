/* Tabla de envíos por estado (Tresguerras, cotizado desde el origen interno; nunca se muestra al cliente).
   Cómo se ajusta SIN tocar código, con variables en Vercel:
   - SHIPPING_ZONES  = {"1":180,"2":230,"3":290,"4":340,"5":390}   precio por zona para 1 o 2 botellas
   - SHIPPING_STATES = {"YUC":360,"BC":420}                          precio exacto por estado (gana sobre la zona)
   - SHIP_BLOCKED_STATES = "TAM,GRO"                                  estados completos a los que no se envía por seguridad
   - SHIP_BLOCKED_AREAS = [{"name":"Saltillo","cp":["250","251","252"]}]  ciudades sin envío, por inicio de código postal
   - SHIPPING_EXTRA_PER_BOTTLE = 40                                   cargo extra por cada botella después de la 2a
   - SHIPPING_FREE_FROM = 1250                                        compra mínima para envío gratis
   Si una zona no tiene precio, el sitio no cobra el envío en línea y avisa que se confirma antes de enviar. */

/* Zonas por distancia aproximada desde el origen (Morelos):
   1 centro · 2 centro-occidente y golfo · 3 norte-noreste y sureste cercano · 4 península y sureste lejano · 5 noroeste y penínsulas */
const STATES = [
  ['AGS', 'Aguascalientes', [20], 2], ['BC', 'Baja California', [21, 22], 5], ['BCS', 'Baja California Sur', [23], 5],
  ['CAM', 'Campeche', [24], 4], ['COAH', 'Coahuila', [25, 26, 27], 3], ['COL', 'Colima', [28], 2],
  ['CHIS', 'Chiapas', [29, 30], 4], ['CHIH', 'Chihuahua', [31, 32, 33], 5], ['CDMX', 'Ciudad de México', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], 1],
  ['DGO', 'Durango', [34, 35], 3], ['GTO', 'Guanajuato', [36, 37, 38], 2], ['GRO', 'Guerrero', [39, 40, 41], 1],
  ['HGO', 'Hidalgo', [42, 43], 1], ['JAL', 'Jalisco', [44, 45, 46, 47, 48, 49], 2], ['MEX', 'Estado de México', [50, 51, 52, 53, 54, 55, 56, 57], 1],
  ['MICH', 'Michoacán', [58, 59, 60, 61], 2], ['MOR', 'Morelos', [62], 1], ['NAY', 'Nayarit', [63], 3],
  ['NL', 'Nuevo León', [64, 65, 66, 67], 3], ['OAX', 'Oaxaca', [68, 69, 70, 71], 2], ['PUE', 'Puebla', [72, 73, 74, 75], 1],
  ['QRO', 'Querétaro', [76], 1], ['QROO', 'Quintana Roo', [77], 4], ['SLP', 'San Luis Potosí', [78, 79], 2],
  ['SIN', 'Sinaloa', [80, 81, 82], 5], ['SON', 'Sonora', [83, 84, 85], 5], ['TAB', 'Tabasco', [86], 3],
  ['TAM', 'Tamaulipas', [87, 88, 89], 3], ['TLAX', 'Tlaxcala', [90], 1], ['VER', 'Veracruz', [91, 92, 93, 94, 95, 96], 2],
  ['YUC', 'Yucatán', [97], 4], ['ZAC', 'Zacatecas', [98, 99], 3]
].map(([code, name, prefixes, zone]) => ({ code, name, prefixes, zone }));

/* Precio por zona si no hay SHIPPING_ZONES en Vercel. Referencia: tarifas públicas de diciembre 2026 para una caja de ~2 kg
   (Paquetexpress, FedEx, Estafeta y DHL, servicio terrestre o económico, desde el centro del país), redondeadas hacia arriba
   para cubrir empaque y seguro. Ajústalas con SHIPPING_ZONES cuando tengas tus tarifas negociadas. */
const DEFAULT_ZONES = { 1: 170, 2: 220, 3: 270, 4: 310, 5: 350 };

const json = (v, d) => { try { return v ? JSON.parse(v) : d; } catch (e) { return d; } };

const config = () => ({
  zones: json(process.env.SHIPPING_ZONES, DEFAULT_ZONES),
  states: json(process.env.SHIPPING_STATES, {}),
  areas: json(process.env.SHIP_BLOCKED_AREAS, [{ name: 'Saltillo', cp: ['250', '251', '252'] }]),
  blocked: String(process.env.SHIP_BLOCKED_STATES || '').split(',').map((x) => x.trim().toUpperCase()).filter(Boolean),
  extra: Number(process.env.SHIPPING_EXTRA_PER_BOTTLE || 0),
  freeFrom: Number(process.env.SHIPPING_FREE_FROM || 1250)
});

const stateOf = (cp) => {
  const c = String(cp || '').replace(/\D/g, '');
  if (c.length !== 5) return null;
  const p = Number(c.slice(0, 2));
  return STATES.find((s) => s.prefixes.includes(p)) || null;
};

/* Cotiza un envío. bottles = número de botellas del pedido; subtotal = total de productos ya con descuento. */
const quote = ({ cp, subtotal = 0, bottles = 1 }) => {
  const st = stateOf(cp), cfg = config();
  if (!st) return { ok: false, error: 'Escribe un código postal de 5 dígitos.' };
  const base = { ok: true, cp: String(cp).replace(/\D/g, ''), state: st.name, code: st.code, freeFrom: cfg.freeFrom };
  const area = (cfg.areas || []).find((a) => (a.cp || []).some((pre) => base.cp.startsWith(String(pre))));
  if (area) return { ...base, blocked: true, message: `Por seguridad de la paquetería, por ahora no hacemos envíos a ${area.name}. Escríbenos por WhatsApp y vemos una alternativa.` };
  if (cfg.blocked.includes(st.code)) return { ...base, blocked: true, message: `Por seguridad de la paquetería, por ahora no hacemos envíos a ${st.name}. Escríbenos por WhatsApp y vemos una alternativa.` };
  if (subtotal >= cfg.freeFrom) return { ...base, free: true, cost: 0, message: `Envío gratis a ${st.name}.` };
  const price = Number(cfg.states[st.code] ?? cfg.zones[String(st.zone)] ?? 0);
  if (!(price > 0)) return { ...base, cost: null, message: `Enviamos a ${st.name}. Te confirmamos el costo antes de enviar. Gratis en compras desde $${cfg.freeFrom.toLocaleString('es-MX')}.` };
  const cost = price + Math.max(0, bottles - 2) * cfg.extra;
  return { ...base, cost, left: Math.max(0, cfg.freeFrom - subtotal), message: `Envío a ${st.name}: $${cost.toLocaleString('es-MX')}.` };
};

module.exports = { STATES, stateOf, quote, DEFAULT_ZONES };
