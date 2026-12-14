/* Datos internos del negocio. Este archivo vive SOLO en el servidor (Vercel no lo publica:
   los archivos de /api que empiezan con "_" no son rutas). Nada de aquí se manda al navegador.

   ORIGEN DE ENVÍO: es privado. Sirve para calcular costos y tiempos con la paquetería
   cuando conectemos la cotización automática. Nunca se muestra al cliente ni lo menciona el asistente.
   Se puede sobrescribir con la variable de entorno SHIP_ORIGINS (JSON) sin tocar el código. */
const DEFAULT_ORIGINS = [
  { id: 'cdmx', ciudad: 'Ciudad de México', zona: 'Col. del Valle', estado: 'CDMX', cp: '' },
  { id: 'cuernavaca', ciudad: 'Cuernavaca', zona: '', estado: 'Morelos', cp: '62760' }
];
let ORIGINS = DEFAULT_ORIGINS;
try { if (process.env.SHIP_ORIGINS) ORIGINS = JSON.parse(process.env.SHIP_ORIGINS); } catch (e) { ORIGINS = DEFAULT_ORIGINS; }

const SHIPPING = {
  carrier: 'Tresguerras',          // paquetería habitual; puede cambiar según destino
  cobertura: 'Todo México',
  costo: 'Depende del destino (código postal). Gratis desde $1,250 de compra.',
  freeFrom: Number(process.env.SHIPPING_FREE_FROM || 1250),
  rateOriginCp: process.env.SHIP_RATE_ORIGIN_CP || '62760', // las cotizaciones de Tresguerras se sacan desde este CP (privado)
  origins: ORIGINS
};

/* Lo que SÍ puede decir el asistente sobre envíos (sin origen). */
const SHIPPING_PUBLIC = 'Enviamos a todo México por paquetería. El envío es gratis en compras desde $1,250; abajo de eso, el costo depende del código postal de destino. Las botellas salen cuando se confirma el pago; la cerámica tarda más porque se pinta a mano y antes se manda una prueba para aprobarla. Si algo llega roto, se manda una foto por WhatsApp y se resuelve.';

module.exports = { SHIPPING, SHIPPING_PUBLIC };
