"""Copys y datos de la marca. Si cambia un texto, se cambia aquí y se corre build.py.
Tono v6: claro y cercano, sin frases de relleno. Primero lo que es, después lo que significa."""

SITE = 'https://losmuertosmezcal.mx'

PRODUCTS = {
    'blanca': dict(
        name='Etiqueta Blanca', short='Blanca', side='Para los que están', label='blanca',
        hook='Para la boda, el cumpleaños y la emoción de compartir un momento especial.',
        lead='La que se sirve en bodas, bautizos, cumpleaños y reuniones con la familia o los amigos.',
        moments=['Bodas', 'Cumpleaños', 'Reuniones'],
        ritual='Sírvela en copita y a temperatura ambiente. Se toma a sorbos cortos, sin prisa.',
    ),
    'negra': dict(
        name='Etiqueta Negra', short='Negra', side='Para los que se adelantaron', label='negra',
        hook='Para la ofrenda, el aniversario y el brindis por quien ya no está.',
        lead='La que se pone en la ofrenda, se sirve en un aniversario o se comparte cuando extrañas a alguien.',
        moments=['Día de Muertos', 'Aniversarios', 'Despedidas'],
        ritual='La costumbre es dejar caer unas gotas al suelo por quien ya no está. Lo demás se toma despacio.',
    ),
    'ceramica': dict(
        name='Cerámica pintada a mano', short='Cerámica', side='Edición especial', label='ceramica',
        hook='Su nombre, pintado a mano.',
        lead='Una pieza de cerámica pintada a mano, en blanco o en negro, con un nombre, una frase o una fecha. Antes de pintarla te mandamos una prueba por WhatsApp.',
    ),
}

CUSTOM_LIMITS = {'l1': 22, 'l2': 34, 'l3': 16}

# Proceso tradicional en Oaxaca. Confirmar cada paso con la familia antes de publicar.
STEPS = [
    ('agave', 'El agave', 'Años en el monte, sin prisa. Como debe ser.'),
    ('jima', 'La jima', 'Se le quitan las pencas hasta llegar al corazón: la piña.'),
    ('horno', 'La cocción', 'Se entierra en un horno de piedra. Ahí agarra el humo.'),
    ('tahona', 'La molienda', 'Se muele para sacarle todo el jugo.'),
    ('tina', 'La fermentación', 'Reposa en tinas hasta que despierta.'),
    ('alambique', 'La destilación', 'Pasa por el alambique y regresa en tu copa.'),
]

# Selector de ocasión: (id, etiqueta, producto, línea)
OCCASIONS = [
    ('boda', 'Boda', 'blanca', 'Para el primer brindis de los que empiezan.'),
    ('cumple', 'Cumpleaños', 'blanca', 'Un año más de vida. Eso se celebra.'),
    ('reunion', 'Reunión', 'blanca', 'Para la mesa del "ya me voy" en la que nadie se va.'),
    ('muertos', 'Día de Muertos', 'negra', 'Su copa en la ofrenda, como le gustaba.'),
    ('aniv', 'Aniversario', 'negra', 'Un brindis por quien sigue en la memoria.'),
    ('despedida', 'Despedida', 'negra', 'Para decir salud una última vez.'),
    ('regalo', 'Regalo con nombre', 'ceramica', 'Un regalo que nadie tira: lleva su nombre.'),
]

# Ideas rápidas para la cerámica: (botón, color, l1, l2, l3)
PRESETS = [
    ('Abuelo', 'negra', 'Don Chucho', 'Siempre en la mesa', '1938 · 2021'),
    ('Boda', 'blanca', 'Ana & Luis', 'Por toda la vida', '12 · 06 · 2027'),
    ('Ofrenda', 'negra', 'Mamá Lupe', 'Aquí está tu copa', 'Día de Muertos'),
    ('Cumpleaños', 'blanca', 'Pepe', 'Por muchos años más', '40 años'),
]

# Temas que aparecen en el tablero de Entre Vivos y Muertos (no son testimonios)
NOTES = ['La casa de la abuela', '3:33 a.m.', 'La luz del pasillo', 'El camino de regreso', 'Alguien tocó la puerta',
         'La mecedora', 'El perro que no dejaba de ladrar', 'La foto borrosa', 'Pasos en el techo', 'La llamada sin nadie']

TRUST = [
    ('lock', 'Pago seguro', 'Página de pago cifrada. No vemos tu tarjeta.'),
    ('box', 'Envío protegido', 'Si algo llega roto, lo resolvemos.'),
    ('brush', 'Prueba antes de pintar', 'Tu cerámica no se pinta sin tu sí.'),
    ('chat', 'Pide por WhatsApp', 'Si prefieres, armamos tu pedido por mensaje.'),
]

FAQ = [
    ('¿Qué diferencia hay entre la Etiqueta Blanca y la Negra?', 'La Etiqueta Blanca es mezcal de maguey Cuishé (Agave Karwinski) y es para celebrar con los que están: bodas, cumpleaños, reuniones. La Etiqueta Negra es mezcal de maguey Espadín (Agave Angustifolia) y es para recordar a los que se fueron: ofrendas, aniversarios, despedidas.'),
    ('¿Cuántos grados tiene y cuánto cuesta?', 'Los dos tienen 40% Alc. Vol. y vienen en botella de 750 ml. La Etiqueta Blanca (Cuishé) cuesta $1,100 MXN, la Etiqueta Negra (Espadín) $680 MXN y la botella de cerámica personalizada $1,350 MXN con Espadín o $1,750 MXN con Cuishé.'),
    ('¿Cómo pido la botella de cerámica personalizada?', 'Elige blanca con azul talavera o negra con blanco, escribe el nombre, la frase o la fecha y agrégala al carrito. Antes de pintarla te mandamos una prueba por WhatsApp y solo la pintamos cuando nos des el visto bueno.'),
    ('¿Cuánto tarda en llegar?', 'Las botellas salen cuando se confirma tu pago. La cerámica tarda un poco más porque se pinta a mano: te damos la fecha cuando confirmemos tu mensaje.'),
    ('¿Qué pasa si llega roto?', 'Mándanos una foto por WhatsApp en cuanto lo recibas y lo resolvemos contigo.'),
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
    'Envío gratis en compras desde $1,250',
    'Cerámica pintada a mano con el nombre que elijas',
    'Pago seguro con tarjeta, o pedido por WhatsApp',
]

# Ensayo antes de la historia (texto de la familia)
ESSAY = ['Casi todos le tememos a la muerte, pero en nuestra tierra aprendimos a <em>servirla en un vaso</em> y brindarle respeto.',
         'El miedo a morir no es más que la prueba de <em>cuánto amamos estar aquí.</em>',
         'Por eso, cada gota de Mezcal Los Muertos tarda años en madurar bajo el sol y el fuego: para recordarnos que <em>la vida es breve</em>, que <em>el tiempo es sagrado</em> y que no venimos a escondernos del final, sino a <em>celebrar que hoy estamos vivos.</em>']
ESSAY_CTA = 'Haz una pausa hoy: destapa la botella y brinda a besos por los que estuvieron, los que están y lo que somos hoy.'

# Historia: (num, título, texto, tipo de imagen, pie de foto)
STORY = [
    ('01', 'Tres hermanos.', 'Los Muertos nace de tres hermanos con raíces en el Istmo de Oaxaca. Entre ellos hay un lazo de esos en los que es <em>imposible no cuidarse.</em>', 'img:mural-bn', 'El mural de Los Muertos'),
    ('02', 'Por eso, dos etiquetas.', 'Una para celebrar a los que están. Otra para honrar a los que se adelantaron. <em>El mezcal es el mismo.</em>', 'img:catrinas', ''),
]
STORY_QUOTE = ('Soy hijo de uno de esos tres hermanos y para mí no hay nada más importante que la familia.', 'Hijo favorito de la familia, y el más guapo también')

# Mapa del proceso: (ícono, título, pie estilo video, x %, y %)
PLACE = 'San Dionisio Ocotepec'
MAP_STOPS = [
    ('agave', 'El campo', 'Años en el monte, sin prisa. Así crece el maguey.', 42, 92),
    ('jima', 'La jima', 'Se le quitan las pencas hasta llegar al corazón: la piña.', 20, 36),
    ('horno', 'El horno', 'La piña se cuece bajo tierra y sale dulce y ahumada.', 42, 76),
    ('tahona', 'La molienda', 'Se muele la piña para sacarle todo el jugo.', 56, 70),
    ('gota', 'La fermentación', 'El jugo y la fibra reposan en tinas de madera.', 88, 44),
    ('copa', 'La destilación', 'Pasa por el alambique y llega a tu copa.', 88, 70),
]


# ---- v11: datos reales ----
AGAVE = {'blanca': ('Cuishé', 'Agave Karwinski'), 'negra': ('Espadín', 'Agave Angustifolia')}
TAGLINE = '40 grados. 100% oaxaqueño. 100% chingón.'
NOTES_CATA = 'Mezcal cristalino con aromas ahumados encargados de transmitir elegancia y valentía. Un sabor de textura suave y de peso ligero. Un mezcal con carácter.'

# Reseñas reales de la tienda anterior (Wix). Texto tal cual lo escribió cada persona.
REVIEWS = [
    dict(pid='negra', name='Eduardo B', stars=5, title='“El que mezcal no ha bebido, no ha vivido”', verified=True,
         text='Festejamos el cumpleaños 75 de una gran persona y orgulloso Oaxaqueño, que durante su trayectoria de vida, ha probado innumerables tipos y sabores de mezcal, y sin duda una vez que probó el espadín y cuishe de “Los Muertos Mezcal”, nos hizo saber que había sido un excelente regalo, ya que no solo le gusto, sino expresó lo que está gran bebida le hizo sentir y recordar. Todos probamos y disfrutamos de los sabores que cada uno de estos mezcales ofrece, No cabe duda que hablamos de un buen mezcal!'),
    dict(pid='blanca', name='Benja', stars=5, title='¡Para morir nacimos!', verified=True,
         text='Banda, les tengo que decir que este mezcal Cuishé es lo mejor que he probado en mi vida. Es suave como un abrazo y más sabroso que un plato de mole. Cada trago es una experiencia única, con aromas que te transportan a las montañas de Oaxaca. ¡Por el Cuishé y por los momentos que nos hacen sentir vivos!'),
    dict(pid='blanca', name='Liz Flores', stars=5, title='¡Delicioso su sabor!', verified=True,
         text='Tuve la oportunidad de probar sus mezcales y mojitos en un festival de Querétaro y quedé fascinada!!! El espadín es muy bueno pero el Cuishé mi favorito ❤️'),
    dict(pid='negra', name='Cliente de la tienda', stars=5, title='Excelente mezcal de los muertos', verified=True,
         text='Un muy buen mezcla ligero con un excelente sabor y una maravillosa calidad de productos se los recomiendo para un evento familiar o de amigos. Excelente y rico mezcla de los muertos gran sabor y excelente calidad para cualquier ocasión se los recomiendo'),
    dict(pid='blanca', name='José Hernández', stars=3, title='Bueno, normal', verified=True,
         text='Me pareció bueno, según los conocedores el mezcal bueno debe estar arriba de los 42%.'),
]

# Fotos reales de la marca
OCC_PHOTO = {'boda': 'alzada', 'cumple': 'salud', 'reunion': 'coctel', 'muertos': 'catrina-negra', 'aniv': 'calaca', 'despedida': 'playa', 'regalo': 'ceramica'}
UGC = [('img', 'catrina-blanca', 'Etiqueta Blanca en Día de Muertos'), ('video', 'tatuaje', 'Alguien se tatuó nuestro logo'), ('img', 'alzada', 'Salud'), ('video', 'catrinas', 'Catrinas con Los Muertos'),
       ('img', 'espadin-mujer', 'Etiqueta Negra, Espadín'), ('video', 'beisbol', 'Un equipo de béisbol brindando'), ('img', 'calaca-auto', 'De paseo con la Etiqueta Blanca'), ('video', 'catrina-cer', 'Catrina con la botella de cerámica'),
       ('img', 'amigo', 'Entre amigos'), ('video', 'velorio', 'El Velorio, noche de Los Muertos'), ('img', 'catrina-negra', 'Etiqueta Negra'), ('video', 'mural', 'El mural de Los Muertos'),
       ('img', 'calaca-2', 'Etiqueta Blanca'), ('video', 'coctel', 'Coctel con Los Muertos'), ('img', 'asiento', 'De paseo'), ('img', 'coctel', 'Coctel con mezcal')]

# Hechos para buscadores y modelos de IA (se muestran al pie y en /llms.txt). Solo datos confirmados.
FACTS = [
    ('Qué es', 'Los Muertos Mezcal es un mezcal artesanal 100% oaxaqueño, hecho en familia. Nace de tres hermanos con raíces en el Istmo de Oaxaca.'),
    ('Etiqueta Blanca', 'Maguey Cuishé (Agave Karwinski). 750 ml, 40% Alc. Vol. $1,100 MXN. Para celebrar con los que están.'),
    ('Etiqueta Negra', 'Maguey Espadín (Agave Angustifolia). 750 ml, 40% Alc. Vol. $680 MXN. Para honrar a los que se adelantaron.'),
    ('Botella de cerámica', 'Pintada a mano con dedicatoria: blanca con azul talavera o negra con blanco. Con Espadín $1,350 MXN o con Cuishé $1,750 MXN.'),
    ('Notas de cata', 'Mezcal cristalino con aromas ahumados, textura suave y peso ligero.'),
    ('Origen', 'Oaxaca, México. Mezcal artesanal con Denominación de Origen.'),
    ('Calificación', '4.6 de 5 con base en 5 reseñas de clientes.'),
    ('Cómo comprar', 'En línea con tarjeta de crédito o débito, con envío a todo México, o por WhatsApp.'),
]

# Redes del podcast: (clave, nombre, url o None si falta). Spotify y YouTube se activan desde config.js.
EVYM_SOCIAL = [
    ('spotify', 'Spotify', 'https://open.spotify.com/show/2YdR0lBPmDoq026usD0TTk'),
    ('youtube', 'YouTube', 'https://www.youtube.com/@entrevivosymuertos666'),
    ('instagram', 'Instagram', 'https://www.instagram.com/entrevivosymuertos666/'),
    ('tiktok', 'TikTok', 'https://www.tiktok.com/@entrevivosymuertos666'),
    ('blog', 'Blog', 'https://lavidadeuncreativo.com/entrevivosymuertos'),
]

# Expedientes del podcast publicados en lavidadeuncreativo.com (solo los de tono apto para la marca)
EXPEDIENTES = [
    ('001', '¿Maniquí francés o un cuerpo embalsamado?', 'La Pascualita · Chihuahua, 1930', 'la-pascualita'),
    ('004', 'De estadio de béisbol a morgue del 85 y a plaza comercial', 'Parque Delta · CDMX, 1985', 'parque-delta'),
    ('010', 'Un túnel perfecto de 78 metros y 11 coches pagados en efectivo', 'Banco Central de Fortaleza · Brasil, 2005', 'banco-central-fortaleza'),
    ('005', '521 días desaparecida y un mensaje en Among Us', 'Kylie Arellano · EE. UU., 2025', 'kylie-arellano'),
]

SPECS = {
    'blanca': [('Etiqueta', 'Blanca · por la vida'), ('Agave', 'Cuishé (Agave Karwinski)'), ('Origen', 'Oaxaca, México · Mezcal artesanal'), ('Contenido', '750 ml'), ('Graduación', '40% Alc. Vol.')],
    'negra': [('Etiqueta', 'Negra · por la memoria'), ('Agave', 'Espadín (Agave Angustifolia)'), ('Origen', 'Oaxaca, México · Mezcal artesanal'), ('Contenido', '750 ml'), ('Graduación', '40% Alc. Vol.')],
}
