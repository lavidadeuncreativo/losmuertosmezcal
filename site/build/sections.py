"""Secciones del inicio. Cada función devuelve un bloque de HTML."""
import svg
from data import PRODUCTS, STEPS, TRUST, FAQ, EVYM, CUSTOM_LIMITS

def hero():
    return f'''<section class="hero" data-enter aria-labelledby="h1"><div class="wrap hero-g">
<div class="in"><p class="kick">Mezcal de Oaxaca</p><h1 id="h1">Para morir <em>nacimos.</em></h1>
<p class="lead">Hacemos mezcal en dos etiquetas: la <b>Blanca</b>, para celebrar con los que están, y la <b>Negra</b>, para recordar a los que se fueron. También pintamos piezas de cerámica con el nombre que tú elijas.</p>
<div class="ctas"><a class="btn pri big" href="#tienda">Ver mezcales</a><a class="btn sec big" href="/ceramica">Personalizar cerámica</a></div></div>
<div class="hero-vis" aria-hidden="true"><div class="hv b">{svg.bottle('blanca')}<span>Blanca</span></div><div class="hv n">{svg.bottle('negra')}<span>Negra</span></div></div></div></section>'''

def manifesto():
    return '''<section class="blk manif" id="historia" aria-labelledby="h-asi"><div class="wrap narrow"><p class="kick">Por qué Los Muertos</p><h2 id="h-asi" class="h2 rv">Dos mesas, <em>un mismo mezcal.</em></h2>
<p class="big" data-words data-g="ofrenda,historias.,mesas:">En México la muerte no es un tema prohibido. Le ponemos ofrenda, le servimos su copa y contamos sus historias. De ahí viene el nombre: hacemos mezcal para esas dos mesas: la de los que están y la de los que ya se fueron.</p></div></section>'''

def label_panel(pid):
    p = PRODUCTS[pid]
    chips = ''.join(f'<span>{m}</span>' for m in p['moments'])
    return f'''<article class="panel {pid} rv" aria-labelledby="t-{pid}"><div class="pv">{svg.bottle(p['label'], 'Botella de Los Muertos ' + p['name'])}</div>
<div class="pc"><p class="kick">{p['side']}</p><h3 id="t-{pid}">{p['name']}</h3><p class="hook">{p['hook']}</p><p class="ld">{p['lead']}</p><div class="chips">{chips}</div>
<div class="buyrow"><span class="price" data-price="{pid}"></span><div class="bb"><button class="btn pri" type="button" data-add="{pid}">Agregar al carrito</button><a class="btn sec" href="/etiqueta-{pid}">Ver más</a></div></div></div></article>'''

def labels():
    return f'''<section class="blk" id="tienda" aria-labelledby="h-tienda"><div class="wrap"><div class="head"><p class="kick">La tienda</p><h2 id="h-tienda" class="h2 rv">Dos etiquetas</h2><p class="intro">Elige según el momento.</p></div>
<div class="duo">{label_panel('blanca')}{label_panel('negra')}</div><p class="small dim" style="margin-top:16px">Pago seguro con Mercado Pago · Envíos a todo México · ¿Dudas? Te atiende una persona por WhatsApp</p></div></section>'''

def personalizer(full=False):
    L = CUSTOM_LIMITS
    return f'''<div class="pz" data-pz data-color="blanca">
<div class="pz-prev" aria-live="polite">{svg.vessel()}<p class="pz-cap">Vista previa. Cada pieza se pinta a mano, así que la tuya puede variar un poco.</p></div>
<form class="pz-form" novalidate>
<fieldset><legend><b>1</b> Elige el color</legend><div class="sw">
<label><input type="radio" name="color" value="blanca" checked><span><i class="dot b"></i>Blanca</span></label>
<label><input type="radio" name="color" value="negra"><span><i class="dot n"></i>Negra</span></label></div></fieldset>
<fieldset><legend><b>2</b> Escribe tu mensaje</legend>
<div class="fld"><label for="pz-l1">Nombre o palabra principal <span class="cnt" data-cnt="l1">0/{L['l1']}</span></label><input id="pz-l1" name="l1" maxlength="{L['l1']}" required placeholder="Ej. Don Chucho" autocomplete="off"></div>
<div class="fld"><label for="pz-l2">Frase corta (opcional) <span class="cnt" data-cnt="l2">0/{L['l2']}</span></label><input id="pz-l2" name="l2" maxlength="{L['l2']}" placeholder="Ej. Siempre en la mesa" autocomplete="off"></div>
<div class="fld"><label for="pz-l3">Fecha (opcional) <span class="cnt" data-cnt="l3">0/{L['l3']}</span></label><input id="pz-l3" name="l3" maxlength="{L['l3']}" placeholder="Ej. 1948 · 2024" autocomplete="off"></div>
{'<div class="fld"><label for="pz-nota">Algo que debamos saber (opcional)</label><textarea id="pz-nota" name="nota" maxlength="200" placeholder="Ej. Es para su ofrenda, le gustaba el azul"></textarea></div>' if full else ''}</fieldset>
<fieldset><legend><b>3</b> Agrégala al carrito</legend><p class="dim small" style="margin:0 0 14px">Te mandamos una prueba por WhatsApp antes de pintar.</p>
<div class="buyrow"><span class="price" data-price="ceramica"></span><button class="btn red" type="submit">Agregar al carrito</button></div><p class="msg err" data-pz-err hidden></p></fieldset></form></div>'''

def ceramic():
    p = PRODUCTS['ceramica']
    return f'''<section class="blk cer" id="ceramica" aria-labelledby="h-cer"><div class="wrap"><div class="head"><p class="kick">Edición especial</p><h2 id="h-cer" class="h2 rv">Cerámica pintada a mano</h2><p class="intro">{p['lead']}</p></div>{personalizer()}</div></section>'''

def trayecto():
    steps = ''.join(f'<li class="step rv"><span class="num">{i+1:02d}</span><h3>{t}</h3><p>{d}</p></li>' for i, (t, d) in enumerate(STEPS))
    return f'''<section class="blk proc" id="trayecto" aria-labelledby="h-tray"><div class="wrap"><div class="head"><p class="kick">El proceso</p><h2 id="h-tray" class="h2 rv">Cómo se hace</h2><p class="intro">Así se hace el mezcal tradicional en Oaxaca, de la tierra a la botella.</p></div>
<ol class="steps">{steps}</ol></div></section>'''

def trust():
    tiles = ''.join(f'<li class="tr rv"><h3>{t}</h3><p>{d}</p></li>' for t, d in TRUST)
    faq = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>' for q, a in FAQ)
    return f'''<section class="blk" id="ayuda" aria-labelledby="h-ayuda"><div class="wrap"><div class="head"><p class="kick">Ayuda</p><h2 id="h-ayuda" class="h2 rv">Compra con confianza</h2></div>
<ul class="trust">{tiles}</ul>
<div class="help"><div><p class="ht">¿Tienes dudas?</p><p class="dim" style="margin:4px 0 0">Escríbenos y te ayudamos a hacer tu pedido.</p></div><a class="btn red" data-wa-help href="#" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>
<div class="faq"><h3 class="h3">Preguntas frecuentes</h3><div>{faq}</div></div></div></section>'''

def evym():
    links = ''.join(f'<a class="ul" href="{u}" target="_blank" rel="noopener">{t} ↗</a>' if u else f'<a class="ul" data-cfg-link="{k}" href="#" target="_blank" rel="noopener" hidden>{t} ↗</a>' for t, u, k in EVYM['links'])
    return f'''<section class="evym" id="evym" aria-labelledby="h-evym"><div class="torch"></div><div class="wrap" style="position:relative">
<div class="head"><p class="kick">{EVYM['handle']}</p><h2 id="h-evym" class="h2 rv">Entre Vivos y Muertos</h2><p class="intro">Nuestro proyecto de historias de miedo y misterio: episodios, shorts y expedientes escritos. Para escuchar en la sobremesa.</p></div>
<div class="ev">
<article class="evc"><h3>Escuchar</h3><p>Episodios y shorts con casos de México.</p><div class="lk">{links}</div></article>
<article class="evc"><h3>Leer</h3><p>Cada caso escrito, con lo que se pudo comprobar.</p><div class="lk"><a class="ul" href="https://lavidadeuncreativo.com/entrevivosymuertos" target="_blank" rel="noopener">Abrir el archivo ↗</a></div></article>
<article class="evc"><h3>Contar tu historia</h3><p>Mándanos tu historia de miedo. La elegida sale en el podcast y gana una botella.</p><div class="lk"><a class="btn pri" href="/expedientes">Participar</a></div></article></div></div></section>'''
