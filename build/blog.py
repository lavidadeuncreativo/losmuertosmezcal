"""Blog de Los Muertos Mezcal: artículos útiles para buscadores y para el que llega con dudas.
Regla: solo datos generales verificables del mezcal o datos confirmados de la marca. Nada de cifras inventadas."""

# (slug, título, descripción, imagen, categoría, minutos, fecha ISO, cuerpo HTML)
A = []

def art(slug, title, desc, img, cat, mins, date, body):
    A.append(dict(slug=slug, title=title, desc=desc, img=img, cat=cat, mins=mins, date=date, body=body))

CTA_B = '<div class="bcta"><p>¿Lo quieres probar?</p><div class="bb"><a class="btn pri" href="/etiqueta-blanca">Etiqueta Blanca · Cuishé</a><a class="btn sec" href="/etiqueta-negra">Etiqueta Negra · Espadín</a></div></div>'
CTA_C = '<div class="bcta"><p>Arma la tuya en un minuto.</p><div class="bb"><a class="btn red" href="/ceramica">Personalizar mi botella</a></div></div>'

def fig(name, cap):
    return f'<figure class="bfig"><img src="/assets/img/ph/{name}.webp" alt="{cap}" loading="lazy" decoding="async"><figcaption>{cap}</figcaption></figure>'

art('como-se-hace-el-mezcal', '¿Cómo se hace el mezcal? Del maguey a la copa, paso a paso',
    'El proceso del mezcal artesanal explicado fácil: el campo, la jima, el horno de tierra, la molienda con tahona, la fermentación y la destilación.',
    'jinete-tahona', 'El proceso', 6, '2026-12-08', f'''
<p class="lead">Un trago de mezcal tiene detrás años de campo y varios días de trabajo a mano. Así es el camino, del maguey a tu copa.</p>
<h2>1. El campo</h2><p>Todo empieza con el maguey. No se cosecha cuando uno quiere, sino cuando la planta está madura. El Espadín (Agave angustifolia) suele tardar alrededor de 6 a 8 años. El Cuishé (Agave karwinskii) es más lento y puede pasar de los 10 años. Por eso un mezcal de Cuishé normalmente cuesta más: es tiempo.</p>
{fig('campo-l', 'Maguey en el campo, Oaxaca')}
<h2>2. La jima</h2><p>Con coa y machete se le cortan las pencas al maguey hasta dejar el corazón, que por su forma se le llama piña. Las piñas son lo único que se usa para hacer mezcal.</p>
<h2>3. El horno de tierra</h2><p>Las piñas se cuecen en un horno cavado en la tierra, con leña y piedras calientes, y se tapan para que se cuezan por varios días. Aquí el almidón se vuelve azúcar y aquí nace el ahumado que distingue al mezcal del tequila.</p>
{fig('pica-l', 'Las piñas cocidas se pican antes de molerlas')}
<h2>4. La molienda</h2><p>Las piñas cocidas se muelen para sacarles el jugo y la fibra. En muchos palenques todavía se hace con tahona: una rueda de piedra que gira jalada por un caballo, igual que hace generaciones.</p>
{fig('tahona-l', 'Caballo en la tahona, listo para moler')}
<h2>5. La fermentación</h2><p>El jugo y la fibra se pasan a tinas, normalmente de madera, con agua. Ahí fermentan de forma natural con las levaduras del ambiente. Cuánto tarda depende del clima: con calor va más rápido, con frío más lento.</p>
{fig('fermenta-l', 'Tinas de madera en el área de fermentación')}
{fig('vapor-l', 'El bagazo trabajando en la tina')}
<h2>6. La destilación</h2><p>Lo fermentado se destila con fuego directo en alambique. En el mezcal artesanal se acostumbra destilar dos veces. Al final, el maestro mezcalero revisa la graduación a la antigua: lo deja caer con un carrizo en una jícara y mira cuánto dura la perla, las burbujitas que se forman arriba.</p>
{fig('venencia', 'Venenciando: el mezcal cae del carrizo a la jícara')}
<h2>¿Y luego?</h2><p>Se embotella. El mezcal joven, como el nuestro, no pasa por barrica, así que lo que pruebas es el maguey, el fuego y el tiempo, sin maquillaje.</p>{CTA_B}''')

art('espadin-vs-cuishe', 'Espadín vs. Cuishé: ¿cuál es la diferencia?',
    'Dos magueyes, dos personalidades. Qué cambia entre un mezcal de Espadín y uno de Cuishé, por qué uno cuesta más y cuál elegir.',
    'agave-mujer', 'Magueyes', 4, '2026-12-08', f'''
<p class="lead">En Los Muertos tenemos dos etiquetas y cada una es de un maguey distinto. No es solo el color: es la planta.</p>
<h2>Espadín (Agave angustifolia)</h2><p>Es el maguey más cultivado para mezcal en Oaxaca. Madura más rápido que los silvestres, alrededor de 6 a 8 años, y da más jugo por planta. Es el punto de partida perfecto si apenas te estás metiendo al mezcal: noble, equilibrado y fácil de compartir.</p><p>Nuestra <a class="ul" href="/etiqueta-negra">Etiqueta Negra</a> es Espadín.</p>
<h2>Cuishé (Agave karwinskii)</h2><p>Es un maguey de tronco alto y delgado, muy distinto a la imagen clásica del agave. Tarda más en madurar, puede pasar de los 10 años, y cada planta rinde menos. Por eso es más escaso y más caro. Mucha gente lo describe con notas más herbales y minerales.</p><p>Nuestra <a class="ul" href="/etiqueta-blanca">Etiqueta Blanca</a> es Cuishé.</p>
<h2>¿Cuál elijo?</h2><ul><li><b>Para empezar o para compartir con mucha gente:</b> Espadín.</li><li><b>Para regalar o para una ocasión especial:</b> Cuishé.</li><li><b>¿No te decides?</b> Lleva las dos y pruébalas lado a lado. Es la mejor forma de entender la diferencia.</li></ul>{CTA_B}''')

art('como-tomar-mezcal', 'Cómo tomar mezcal (sin quemarte la garganta)',
    'El mezcal no se toma de golpe. Guía rápida para disfrutarlo: a besitos, en qué servirlo, con qué acompañarlo y qué evitar.',
    'jicara-2', 'Guía', 3, '2026-12-08', f'''
<p class="lead">Si alguna vez un mezcal te raspó, probablemente te lo tomaste como shot. Aquí va cómo se disfruta de verdad.</p>
<h2>A besitos, no de golpe</h2><p>Se toma en sorbos chiquitos. Antes del primero, moja los labios y deja que la boca se acostumbre. El segundo sorbo ya sabe distinto: ahí empiezas a notar el humo, la fruta y el maguey.</p>
<h2>En qué servirlo</h2><p>Copita veladora, jícara o caballito ancho. Lo importante es que puedas olerlo. A temperatura ambiente, sin hielo, para no apagar los aromas.</p>
<h2>Con qué acompañarlo</h2><p>Naranja o toronja con sal de gusano es lo clásico. También va bien con chocolate amargo, queso o algo de botana salada. Y siempre un vaso de agua al lado.</p>
<h2>Lo que mejor no hagas</h2><ul><li>Tomarlo de un jalón.</li><li>Meterlo al congelador.</li><li>Tomar con prisa. El mezcal pide sobremesa.</li></ul>
<p>Si es tu primera vez, empieza con un <a class="ul" href="/blog/espadin-vs-cuishe">Espadín</a>. Y recuerda: poquito porque es bendito.</p>{CTA_B}''')

art('mezcal-en-la-ofrenda', 'Mezcal en la ofrenda de Día de Muertos: qué significa y cómo ponerlo',
    'Por qué se pone mezcal en el altar, cómo servirlo y la costumbre del primer trago para los que ya no están.',
    'cempa-m', 'Tradición', 4, '2026-12-08', f'''
<p class="lead">En muchas casas de México, el altar no está completo sin la bebida que le gustaba a quien recordamos. Y en Oaxaca, esa bebida casi siempre es mezcal.</p>
<h2>Por qué se pone</h2><p>La ofrenda recibe a nuestros muertos con lo que disfrutaban en vida: su comida, su pan, sus fotos y su trago. Poner su mezcal es una forma de decirles que aquí se les sigue esperando.</p>
<h2>Cómo servirlo</h2><ul><li>En una copita, jícara o el vaso que usaba la persona.</li><li>Junto a su foto o en el nivel donde pones sus cosas favoritas.</li><li>Acompañado de agua, que también es parte de la ofrenda.</li><li>Puedes dejar la botella abierta al lado, como invitación.</li></ul>
<h2>El primer trago es para ellos</h2><p>Hay una costumbre muy extendida: antes de tomar, se tiran unas gotas al suelo para los que ya no están. No hay una sola regla; cada familia lo hace a su modo. Lo importante es el gesto.</p>
<h2>Un detalle que se queda</h2><p>Si quieres algo que se quede en el altar año con año, una <a class="ul" href="/ceramica">botella de cerámica con su nombre</a> se vuelve parte de la ofrenda.</p>{CTA_C}''')

art('que-es-mezcal-artesanal', '¿Qué significa que un mezcal sea artesanal?',
    'La NOM-070 divide al mezcal en tres categorías: mezcal, mezcal artesanal y mezcal ancestral. Qué cambia en cada una y cómo leer la etiqueta.',
    'molienda', 'Guía', 5, '2026-12-08', f'''
<p class="lead">Artesanal no es una palabra de mercadotecnia: en México es una categoría con reglas. Te explicamos cómo leerla en la etiqueta.</p>
<h2>La norma: NOM-070</h2><p>La norma oficial del mezcal (NOM-070-SCFI-2016) separa al mezcal en tres categorías según cómo se hace.</p>
<h2>Mezcal</h2><p>Permite procesos más industriales, como cocción en autoclave y molienda con difusor.</p>
<h2>Mezcal artesanal</h2><p>Las piñas se cuecen en horno de pozo o de mampostería. Se muelen con mazo, tahona, molino chileno o egipcio, trapiche o desgarradora. Se fermenta en recipientes como madera, piedra o barro, y se destila con fuego directo en alambique de cobre u olla de barro.</p>
{fig('molienda-2', 'Molienda en tahona')}
<h2>Mezcal ancestral</h2><p>Es la categoría más estricta: horno de pozo, molienda a mano o con tahona, y destilación con fuego directo en olla de barro.</p>
<h2>Otras cosas que dice la etiqueta</h2><ul><li><b>Clase:</b> Joven (o blanco) significa que no se añejó. Reposado y añejo pasan tiempo en madera.</li><li><b>Maguey:</b> qué agave se usó, por ejemplo Espadín o Cuishé.</li><li><b>Graduación:</b> el porcentaje de alcohol.</li><li><b>Denominación de Origen:</b> que se hizo en una región autorizada, como Oaxaca.</li></ul>
<p>Los Muertos es mezcal artesanal, clase joven, de Oaxaca, a 40% Alc. Vol.</p>{CTA_B}''')

art('grados-del-mezcal', '¿Cuántos grados debe tener un buen mezcal?',
    'Más grados no siempre es mejor. Qué rango permite la norma, qué cambia con la graduación y por qué elegimos 40%.',
    'tina', 'Guía', 3, '2026-12-08', f'''
<p class="lead">Seguro has escuchado que el buen mezcal tiene que estar arriba de 45 grados. Es una de las ideas más repetidas, y tiene su parte de verdad y su parte de mito.</p>
<h2>Lo que dice la norma</h2><p>La NOM-070 permite que el mezcal salga al mercado entre 35% y 55% de alcohol por volumen. Dentro de ese rango, cada mezcalero elige.</p>
<h2>Qué cambia con más grados</h2><p>Con más alcohol, el mezcal suele sentirse más intenso y algunos aromas se abren más. Con menos, es más amable para quien empieza y más fácil de compartir. Ninguno es mejor por sí solo: es estilo.</p>
<h2>Lo que sí habla de calidad</h2><ul><li>Que diga qué maguey es y de dónde viene.</li><li>Que sea artesanal o ancestral si buscas el proceso tradicional.</li><li>Que no raspe de más ni deje sabor a alcohol.</li></ul>
<h2>¿Por qué 40?</h2><p>Queríamos un mezcal que se pudiera compartir en la mesa con todos: con el conocedor y con la tía que apenas lo está probando. 40 grados. 100% oaxaqueño. 100% chingón.</p>{CTA_B}''')

art('cocteles-con-mezcal', '3 cocteles fáciles con mezcal para hacer en casa',
    'Mojito de mezcal, mezcal tonic y paloma con mezcal: tres recetas sencillas con ingredientes que encuentras en cualquier tienda.',
    'coctel', 'Recetas', 3, '2026-12-08', f'''
<p class="lead">El mezcal derecho es una joya, pero en coctel también se luce. Tres recetas que salen bien aunque nunca hayas preparado uno.</p>
<h2>Mojito de mezcal</h2><ul><li>45 ml de mezcal</li><li>Jugo de medio limón</li><li>2 cucharaditas de azúcar o jarabe</li><li>Hojas de hierbabuena</li><li>Agua mineral y hielo</li></ul><p>Machaca suave la hierbabuena con el azúcar y el limón, agrega hielo y mezcal, y termina con agua mineral.</p>
<h2>Mezcal tonic</h2><ul><li>45 ml de mezcal</li><li>Agua tónica</li><li>Una rodaja de toronja o naranja</li></ul><p>Vaso alto con mucho hielo, el mezcal, la tónica bien fría y la fruta. El ahumado con la tónica es otra cosa.</p>
<h2>Paloma con mezcal</h2><ul><li>45 ml de mezcal</li><li>Jugo de media toronja</li><li>Un chorrito de limón</li><li>Refresco de toronja o agua mineral</li><li>Escarchado de sal con chile</li></ul><p>Escarcha el vaso, agrega hielo, mezcal y jugos, y completa con refresco.</p>
<p class="dim">Para cocteles, el <a class="ul" href="/etiqueta-negra">Espadín</a> es buena opción. El Cuishé mejor guárdalo para tomarlo derecho.</p>{CTA_B}''')

art('regalar-mezcal', 'Ideas para regalar mezcal (y que sí se acuerden de ti)',
    'Cómo regalar mezcal en una boda, un cumpleaños, a tu equipo de trabajo o para una ofrenda. Con ideas de dedicatoria listas para usar.',
    'ceramica', 'Regalos', 3, '2026-12-08', f'''
<p class="lead">Una botella se acaba. Una botella con su nombre se queda en la repisa años. Aquí van ideas para regalar mezcal según la ocasión.</p>
<h2>Para una boda</h2><p>Botella de cerámica con los nombres de los novios y la fecha. Ejemplo: <i>Ana &amp; Luis · Por toda la vida · 12 · 06 · 2027</i>.</p>
<h2>Para un cumpleaños</h2><p>Su nombre y los años que cumple. Ejemplo: <i>Pepe · Por muchos años más · 40 años</i>.</p>
<h2>Para recordar a alguien</h2><p>Para el altar o para la familia, con su nombre y sus años. Ejemplo: <i>Don Chucho · Siempre en la mesa · 1938 · 2021</i>.</p>
<h2>Para tu equipo o tus clientes</h2><p>La botella de cerámica también se puede pintar con el logo de tu empresa a una tinta: azul en la blanca, blanco en la negra.</p>
<h2>Si es de último minuto</h2><p>La Etiqueta Blanca (Cuishé) es nuestro regalo de lujo; la Negra (Espadín) es el clásico que no falla.</p>{CTA_C}''')

BY = {a['slug']: a for a in A}
