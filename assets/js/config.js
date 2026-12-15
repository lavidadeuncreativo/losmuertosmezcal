/* CONFIGURACIÓN DE LA TIENDA · se edita aquí, sin tocar el resto del código.
   whatsapp: número con lada de país, sin + ni espacios. Ej. 5215512345678
   price: precio en MXN. null = la página dice "Precio por WhatsApp".
   notes: nota de cata. null = no se muestra.
   specs: [etiqueta, valor]. Las filas con valor null no se muestran (no publicamos datos sin confirmar).
   links: Spotify y YouTube de Entre Vivos y Muertos. null = no se muestran.
   Los precios que se cobran de verdad viven en el servidor: PRICE_BLANCA, PRICE_NEGRA, PRICE_CERAMICA en Vercel. */
window.LM = {
  whatsapp: '525522026291',
  freeShipFrom: 1250,
  /* Kits: precios de REFERENCIA para el estimado (se confirman por WhatsApp). Están calibrados para que el kit de
     1 Espadín + par de mezcaleros + platito + caja grabada dé $1,400, el precio que ya manejan. Ajusta aquí. */
  kit: { caja: 300, mezcaleros: 260, plato: 160, grabado: 150, botellas: { espadin: 680, cuishe: 1100 } },
  links: { instagram: null, spotify: 'https://open.spotify.com/show/2YdR0lBPmDoq026usD0TTk', youtube: 'https://www.youtube.com/@entrevivosymuertos666' },
  products: {
    blanca: { id: 'blanca', name: 'Etiqueta Blanca', color: 'blanca', sub: 'Cuishé · Por los que estamos', price: 1100, notes: 'Mezcal cristalino con aromas ahumados encargados de transmitir elegancia y valentía. Un sabor de textura suave y de peso ligero. Un mezcal con carácter.',
      specs: [['Etiqueta', 'Blanca · por la vida'], ['Agave', 'Cuishé (Agave Karwinski)'], ['Origen', 'Oaxaca, México · Mezcal artesanal'], ['Contenido', '750 ml'], ['Graduación', '40% Alc. Vol.']] },
    negra: { id: 'negra', name: 'Etiqueta Negra', color: 'negra', sub: 'Espadín · Por los que se adelantaron', price: 680, notes: 'Mezcal cristalino con aromas ahumados encargados de transmitir elegancia y valentía. Un sabor de textura suave y de peso ligero. Un mezcal con carácter.',
      specs: [['Etiqueta', 'Negra · por la memoria'], ['Agave', 'Espadín (Agave Angustifolia)'], ['Origen', 'Oaxaca, México · Mezcal artesanal'], ['Contenido', '750 ml'], ['Graduación', '40% Alc. Vol.']] },
    ceramica: { id: 'ceramica', name: 'Cerámica pintada a mano', color: 'blanca', sub: 'Personalizada', price: 1350, from: true, variants: { espadin: 1350, cuishe: 1750 }, notes: null,
      specs: [['Mezcal', 'Espadín $1,350 o Cuishé $1,750'], ['Acabado', 'Pintada a mano: blanca con azul talavera o negra con blanco'], ['Personalización', 'Nombre, frase y fecha'], ['Contenido', '750 ml · 40% Alc. Vol.']] }
  }
};
