"""Copys y datos de la marca. Si cambia un texto, se cambia aquí y se corre build.py.
Tono v6: claro y cercano, sin frases de relleno. Primero lo que es, después lo que significa."""

SITE = 'https://losmuertosmezcal.mx'

PRODUCTS = {
    'blanca': dict(
        name='Etiqueta Blanca', short='Blanca', side='Para celebrar', label='blanca',
        hook='Para celebrar con los que están.',
        lead='La que se sirve en bodas, bautizos, cumpleaños y reuniones con la familia o los amigos.',
        moments=['Bodas', 'Cumpleaños', 'Reuniones'],
        ritual='Sírvela en copita y a temperatura ambiente. Se toma a sorbos cortos, sin prisa.',
    ),
    'negra': dict(
        name='Etiqueta Negra', short='Negra', side='Para recordar', label='negra',
        hook='Para recordar a los que se fueron.',
        lead='La que se pone en la ofrenda, se sirve en un aniversario o se comparte cuando extrañas a alguien.',
        moments=['Día de Muertos', 'Aniversarios', 'Despedidas'],
        ritual='La costumbre es dejar caer unas gotas al suelo por quien ya no está. Lo demás se toma despacio.',
    ),
    'ceramica': dict(
        name='Cerámica pintada a mano', short='Cerámica', side='Edición especial', label='ceramica',
        hook='Con el nombre que tú elijas.',
        lead='Una pieza de cerámica pintada a mano, en blanco o en negro, con un nombre, una frase o una fecha. Antes de pintarla te mandamos una prueba por WhatsApp.',
    ),
}

CUSTOM_LIMITS = {'l1': 22, 'l2': 34, 'l3': 16}

# Proceso tradicional en Oaxaca. Confirmar cada paso con la familia antes de publicar.
STEPS = [
    ('El agave', 'Crece varios años en el campo antes de estar listo para cosecharse.'),
    ('La jima', 'Se cortan las hojas hasta dejar el corazón del agave, al que se le llama piña.'),
    ('La cocción', 'Las piñas se cuecen en un horno bajo tierra. De ahí viene el sabor ahumado.'),
    ('La molienda', 'Ya cocidas, se muelen para sacar el jugo y la fibra.'),
    ('La fermentación', 'El jugo reposa en tinas hasta que fermenta.'),
    ('La destilación', 'Se destila en alambique y se envasa.'),
]

TRUST = [
    ('Pago seguro', 'El cobro lo hace Mercado Pago. Nosotros no vemos ni guardamos los datos de tu tarjeta.'),
    ('Envío protegido', 'Vidrio y cerámica viajan bien empacados. Si algo llega dañado, nos mandas foto y lo resolvemos.'),
    ('Prueba antes de pintar', 'Con la cerámica te mandamos por WhatsApp cómo va a quedar. No pintamos hasta que nos digas que sí.'),
    ('Te atiende una persona', 'Si tienes dudas o se te complica pagar, escríbenos y te ayudamos.'),
]

FAQ = [
    ('¿Qué diferencia hay entre la Etiqueta Blanca y la Negra?', 'La Blanca es para celebrar con los que están: bodas, cumpleaños, reuniones. La Negra es para recordar a los que se fueron: ofrendas, aniversarios, despedidas. Elige según el momento.'),
    ('¿Cómo pido la cerámica personalizada?', 'Elige blanca o negra, escribe el nombre, la frase o la fecha y agrégala al carrito. Antes de pintarla te mandamos una prueba por WhatsApp y solo la pintamos cuando nos des el visto bueno.'),
    ('¿Cuánto tarda en llegar?', 'Las botellas salen cuando se confirma tu pago. La cerámica tarda un poco más porque se pinta a mano: te damos la fecha cuando confirmemos tu mensaje.'),
    ('¿Es seguro pagar aquí?', 'Sí. El pago lo procesa Mercado Pago y nosotros no vemos los datos de tu tarjeta. Si prefieres, también puedes pedir por WhatsApp.'),
    ('¿Qué pasa si llega roto?', 'Mándanos una foto por WhatsApp en cuanto lo recibas y lo resolvemos contigo.'),
    ('¿Cómo se toma el mezcal?', 'En copita y a temperatura ambiente, a sorbos cortos. Va bien con naranja y sal de gusano.'),
]

EVYM = dict(
    handle='@entrevivosymuertos666',
    links=[
        ('TikTok', 'https://www.tiktok.com/@entrevivosymuertos666', None),
        ('Instagram', 'https://www.instagram.com/entrevivosymuertos666/', None),
        ('Expedientes escritos', 'https://lavidadeuncreativo.com/entrevivosymuertos', None),
        ('Spotify', None, 'spotify'),
        ('YouTube', None, 'youtube'),
    ],
)

ANNOUNCE = [
    'Envíos a todo México',
    'Cerámica pintada a mano con el nombre que elijas',
    'Pago seguro con Mercado Pago o pedido por WhatsApp',
]
