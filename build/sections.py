"""Secciones del inicio (v7, estilo app): poco texto, mucha interacción."""
import svg
from data import PRODUCTS, STEPS, TRUST, FAQ, EVYM, CUSTOM_LIMITS, OCCASIONS, PRESETS, NOTES, STORY, STORY_QUOTE, ESSAY, ESSAY_CTA, MAP_STOPS, PLACE, AGAVE, REVIEWS, OCC_PHOTO, UGC, EVYM_SOCIAL

def hero():
    def layer(pid, side, word):
        p = PRODUCTS[pid]
        return f'''<div class="ly {side}">{svg.picado(22, side)}<div class="bot" data-par>{svg.bottle_img(pid)}</div>
<div class="tag"><b>{word}</b><span>{p['name']} · {AGAVE[pid][0]}</span></div>
<div class="buy"><span class="price" data-price="{pid}"></span><button class="btn pri sm" type="button" data-add="{pid}">Agregar</button><a class="btn ghost sm" href="/etiqueta-{pid}">Ver</a></div></div>'''
    return f'''<section class="hero" data-enter aria-labelledby="h1"><div class="wrap">
<div class="in"><p class="badge hb"><i></i><span data-tw>Mezcal artesanal 100% Oaxaqueño</span></p><h1 id="h1">Por los que ya no están, y por los que <em>un día no estaremos.</em></h1>
<p class="sub">Honramos a la muerte y celebramos la vida.</p><p class="sub2">Con <em>mezcal.</em> Con orgullo.</p>
<div class="ctas"><a class="btn pri big" href="#tienda">Comprar</a><a class="btn sec big" href="#ceramica">Botella personalizada</a></div>
<p class="proof"><span>Envíos a todo México</span><span>Pago seguro</span><a data-wa-help href="#" target="_blank" rel="noopener">Pide por WhatsApp</a></p></div>
<div class="stage" data-split style="--s:50%">{layer('blanca', 'vida', 'Celebra <em>la vida</em>')}{layer('negra', 'muerte', 'Honra <em>la muerte</em>')}
<div class="hd" role="slider" tabindex="0" aria-label="Desliza entre Vida y Muerte" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><span class="knob"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></div></div>
<p class="hint">Arrástrala. Así de cerca están la vida y la muerte.</p></div></section>'''

def manifesto():
    return '''<section class="manif" aria-label="Por qué Los Muertos"><div class="wrap narrow">
<p class="big" data-tw>En México nos tomamos una copa para <em>recordar</em> a los que ya no están, pero también nos tomamos una copa para <em>celebrar</em> con los que todavía estamos aquí.</p></div></section>'''

ART_TAGS = {'blanca': ('Cuishé', '750 ml · 40%'), 'negra': ('Espadín', '750 ml · 40%'), 'ceramica': ('Pintada a mano', 'Con dedicatoria')}

def art(pid, word):
    """Imagen diseñada: pieza recortada sobre fondo de marca, papel picado y palabra grande detrás."""
    side = {'blanca': 'vida', 'negra': 'muerte', 'ceramica': 'cera'}[pid]
    if pid == 'ceramica':
        pic = ('<img class="af b2" src="/assets/img/ceramic/fl-negra-rev.webp" alt="" loading="lazy">'
               '<img class="af a1" src="/assets/img/ceramic/fl-blanca.webp" alt="Botella de cerámica Los Muertos personalizada" loading="lazy">')
    else:
        pic = svg.bottle_img(pid, 'ab')
    t1, t2 = ART_TAGS[pid]
    return (f'<span class="aw" aria-hidden="true">{word}</span>{svg.picado(16, "vida" if side != "muerte" else "muerte")}'
            f'<span class="glw" aria-hidden="true"></span>{pic}<span class="tg g1">{t1}</span><span class="tg g2">{t2}</span>')

CARD_PH = {'blanca': ('card-blanca', 'Etiqueta Blanca de Los Muertos Mezcal en el asiento de un auto clásico'), 'negra': ('card-negra', 'Etiqueta Negra de Los Muertos Mezcal en el palenque'), 'ceramica': ('card-cer', 'Botella de cerámica blanca con azul de Los Muertos Mezcal')}

def shot(pid, word):
    f, alt = CARD_PH[pid]; t1, t2 = ART_TAGS[pid]
    return (f'<img class="shot" src="/assets/img/ph/{f}.webp" srcset="/assets/img/ph/t/{f}.webp 720w, /assets/img/ph/{f}.webp 1000w" sizes="(max-width:760px) 92vw, 45vw" alt="{alt}" loading="lazy" decoding="async"><span class="shade" aria-hidden="true"></span>'
            '')

def card(pid):
    p = PRODUCTS[pid]
    chips = ''.join(f'<span>{m}</span>' for m in p['moments'])
    return f'''<article class="pcard {pid} rv" data-tilt aria-labelledby="t-{pid}"><a class="pv photo {pid}" href="/etiqueta-{pid}" tabindex="-1" aria-hidden="true">{shot(pid, 'Vida' if pid == 'blanca' else 'Muerte')}</a>
<div class="pc"><span class="pill2">{AGAVE[pid][0]} · {AGAVE[pid][1]}</span><h3 id="t-{pid}">{p['name']}</h3>{rating_line(pid)}<p class="hook">{p['hook']}</p><div class="chips">{chips}</div>
<div class="buyrow"><span class="price" data-price="{pid}"></span><div class="bb"><button class="btn pri" type="button" data-add="{pid}">Agregar al carrito</button><a class="btn sec" href="/etiqueta-{pid}">Ver más</a></div></div></div></article>'''

def labels():
    return f'''<section class="blk" id="tienda" aria-labelledby="h-tienda"><div class="wrap"><div class="head c"><h2 id="h-tienda" class="h2 rv">Dos etiquetas. <em>Un mismo mezcal.</em></h2><p class="intro rv">Lo que cambia es por quién brindas.</p></div>
<div class="duo">{card('blanca')}{card('negra')}
<a class="pcard wide rv" href="#ceramica"><div class="wv photo ceramica">{shot('ceramica', 'Dedicatoria')}</div><div class="pc"><span class="pill2">Edición especial</span><h3>Botella de cerámica personalizada</h3><p class="hook">Pintada a mano, con la dedicatoria que tú quieras. Blanca con azul talavera o negra con blanco. Con Espadín o con Cuishé.</p><p class="price" data-price="ceramica" style="margin:10px 0 0"></p><span class="btn red">Personalizar</span></div></a>
<a class="pcard wide kit rv" href="#kits" data-kit-link><div class="wv photo"><img class="shot" src="/assets/img/ph/kit-abierto.webp" srcset="/assets/img/ph/t/kit-abierto.webp 720w, /assets/img/ph/kit-abierto.webp 1000w" sizes="(max-width:760px) 92vw, 45vw" alt="Kits de regalo de Los Muertos Mezcal: botella, mezcaleros y platito en caja de madera grabada" loading="lazy" decoding="async"><span class="shade" aria-hidden="true"></span></div><div class="pc"><span class="pill2">Nuevo</span><h3>Kits de regalo</h3><p class="hook">Caja de madera grabada con tu mezcal, mezcaleros de barro pintados a mano y platito para la naranja y la sal. Tú eliges qué lleva.</p><p class="price" style="margin:10px 0 0">Desde $1,400 MXN aprox.</p><span class="btn pri">Armar mi kit</span></div></a></div></div></section>'''

OCC_WORD = {'boda': 'Boda', 'cumple': 'Cumpleaños', 'reunion': 'Reunión', 'muertos': 'Ofrenda', 'aniv': 'Memoria', 'despedida': 'Salud', 'regalo': 'Regalo'}

def occasions():
    tabs = ''.join(f'<button type="button" role="tab" aria-selected="{"true" if i == 0 else "false"}" aria-controls="oc-{o}" id="ot-{o}" data-occ="{o}">{n}</button>' for i, (o, n, _, _) in enumerate(OCCASIONS))
    def panel(i, o, n, pid, line):
        p = PRODUCTS[pid]
        vis = art(pid, OCC_WORD[o])
        acts = ('<a class="btn red" href="#ceramica">Personalizar</a>' if pid == 'ceramica'
                else f'<button class="btn pri" type="button" data-add="{pid}">Agregar al carrito</button><a class="btn sec" href="/etiqueta-{pid}">Ver más</a>')
        return f'''<div class="op {pid}" role="tabpanel" id="oc-{o}" aria-labelledby="ot-{o}" {'' if i == 0 else 'hidden'}><div class="ov art {pid}">{vis}</div>
<div class="oi"><p class="lbl">Para {n.lower()}</p><h3>{p['name']}</h3><p class="line">{line}</p><div class="buyrow"><span class="price" data-price="{pid}"></span><div class="bb">{acts}</div></div></div></div>'''
    panels = ''.join(panel(i, *o) for i, o in enumerate(OCCASIONS))
    return f'''<section class="blk occ" aria-labelledby="h-occ"><div class="wrap"><div class="head c"><h2 id="h-occ" class="h2 rv">¿Qué se celebra <em>(o se honra)?</em></h2><p class="intro rv">Toca la ocasión y te decimos cuál llevar.</p></div>
<div class="tabs rv" role="tablist" aria-label="Ocasiones" data-occs>{tabs}</div><div class="opanels rv">{panels}</div></div></section>'''

def quote_form():
    qty = ''.join(f'<label><input type="radio" name="qty" value="{v}"{" checked" if v == "50" else ""}><span>{t}</span></label>' for v, t in (('1-9', '1 a 9'), ('20', '20'), ('50', '50'), ('100', '100'), ('100+', 'Más de 100')))
    occ = ''.join(f'<option>{o}</option>' for o in ('Evento corporativo', 'Regalo a clientes o equipo', 'Boda', 'Aniversario o cumpleaños', 'Otro'))
    return f'''<form class="pz-form pz-quote" data-quote hidden novalidate><input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<p class="qk">Para kits de regalo, eventos corporativos, bodas o regalos a clientes. Dinos qué necesitas y te mandamos la cotización.</p>
<fieldset class="qtipo"><legend>¿Qué quieres cotizar?</legend><div class="sw">
<label><input type="radio" name="qtipo" value="ceramica" checked><span>Botellas de cerámica</span></label>
<label><input type="radio" name="qtipo" value="kit"><span>Kits personalizados</span></label></div></fieldset>
<fieldset><legend><b>1</b> <span data-qty-l>¿Cuántas botellas?</span></legend><div class="sw qty">{qty}</div></fieldset>
<fieldset data-cer-only><legend><b>2</b> Color</legend><div class="sw">
<label><input type="radio" name="qcolor" value="blanca" checked><span><i class="dot b"></i>Blanca con azul</span></label>
<label><input type="radio" name="qcolor" value="negra"><span><i class="dot n"></i>Negra con blanco</span></label>
<label><input type="radio" name="qcolor" value="mixta"><span>Mitad y mitad</span></label></div></fieldset>
<fieldset data-cer-only><legend><b>3</b> ¿Qué lleva al frente?</legend><div class="sw">
<label><input type="radio" name="qmode" value="logo" checked><span>Logo de la empresa</span></label>
<label><input type="radio" name="qmode" value="texto"><span>Un mismo texto</span></label>
<label><input type="radio" name="qmode" value="nombres"><span>Nombre de cada invitado</span></label></div></fieldset>
<fieldset><legend><b>4</b> Tus datos</legend>
<div class="g2"><div class="fld"><label for="q-occ">Ocasión</label><select id="q-occ" name="occ">{occ}</select></div>
<div class="fld"><label for="q-date">Fecha del evento (opcional)</label><input id="q-date" name="date" type="date"></div></div>
<div class="g2"><div class="fld"><label for="q-name">Tu nombre</label><input id="q-name" name="name" required maxlength="80" autocomplete="name"></div>
<div class="fld"><label for="q-co">Empresa (opcional)</label><input id="q-co" name="company" maxlength="80" autocomplete="organization"></div></div>
<div class="g2"><div class="fld"><label for="q-wa">WhatsApp</label><input id="q-wa" name="phone" type="tel" required maxlength="20" inputmode="tel" autocomplete="tel" placeholder="10 dígitos"></div>
<div class="fld"><label for="q-em">Correo (opcional)</label><input id="q-em" name="email" type="email" maxlength="120" autocomplete="email"></div></div>
<div class="fld"><label for="q-msg">Cuéntanos más (opcional)</label><textarea id="q-msg" name="msg" maxlength="500" placeholder="Ej. Es para el aniversario de la empresa. El logo te lo mando por correo."></textarea></div></fieldset>
<div class="pz-buy"><p class="small dim" style="margin:0">Sin compromiso. El logo nos lo mandas después en alta.</p><button class="btn red big" type="submit">Pedir cotización</button></div>
<p class="msg err" data-q-err hidden></p></form>
<div class="pz-form q-ok" data-q-ok hidden><p class="h3">Listo, ya tenemos tu solicitud.</p><p class="dim">Te escribimos por WhatsApp con la cotización y una prueba de diseño.</p><button type="button" class="btn sec" data-q-again>Hacer otra solicitud</button></div>'''

def personalizer(full=False, real=''):
    L = CUSTOM_LIMITS
    return f'''<div class="pz-tabs" id="cotizar" role="tablist" aria-label="Tipo de pedido"><button type="button" role="tab" aria-selected="true" data-pz-tab="uno">Una botella para regalar</button><button type="button" role="tab" aria-selected="false" data-pz-tab="evento">Kits, eventos y empresas</button></div>
<div class="pz" data-pz data-color="blanca" data-tab="uno">
<div class="pz-prev" aria-live="polite"><div class="pz3d" data-3d></div>{real}<div class="tl pz-svg">{svg.vessel()}</div>
<div class="pz-ctl"><span class="pz-badge">Vista previa · <span data-pz-colorname>Blanca con azul</span></span><span class="pz-hint">Arrástrala para girarla</span><span class="pz-faces"><button type="button" data-face="front">Frente</button><button type="button" data-face="back">Reverso</button></span></div></div>
<form class="pz-form" novalidate>
<fieldset><legend><b>1</b> ¿Qué mezcal lleva?</legend><div class="sw">
<label><input type="radio" name="mezcal" value="espadin" checked><span>Espadín · $1,350</span></label>
<label><input type="radio" name="mezcal" value="cuishe"><span>Cuishé · $1,750</span></label></div></fieldset>
<fieldset><legend><b>2</b> Color</legend><div class="sw">
<label><input type="radio" name="color" value="blanca" checked><span><i class="dot b"></i>Blanca con azul</span></label>
<label><input type="radio" name="color" value="negra"><span><i class="dot n"></i>Negra con blanco</span></label></div></fieldset>
<fieldset><legend><b>3</b> ¿Qué lleva al frente?</legend>
<div class="sw md"><label><input type="radio" name="mode" value="texto" checked><span>Dedicatoria</span></label><label><input type="radio" name="mode" value="logo"><span>Mi logo (1 tinta)</span></label></div>
<div class="logo-up" data-only="logo" hidden><label class="drop"><input type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" data-logo-file><b>Sube tu logo</b><span data-logo-name>PNG, JPG o SVG. Mejor con fondo transparente.</span></label>
<p class="small dim" style="margin:8px 0 0">Se pinta a 1 tinta: azul en la blanca, blanco en la negra. Al confirmar te lo pedimos en alta por WhatsApp.</p></div>
<div data-only="texto"><div class="fld"><label for="pz-l1">Nombre o palabra <span class="cnt" data-cnt="l1">0/{L['l1']}</span></label><input id="pz-l1" name="l1" maxlength="{L['l1']}" required placeholder="Ej. Lupita" autocomplete="off"></div></div>
<div class="fld"><label for="pz-l2">Frase (opcional) <span class="cnt" data-cnt="l2">0/{L['l2']}</span></label><input id="pz-l2" name="l2" maxlength="{L['l2']}" placeholder="Ej. Gracias por todo" autocomplete="off"></div>
<div class="fld" data-only="texto"><label for="pz-l3">Fecha (opcional) <span class="cnt" data-cnt="l3">0/{L['l3']}</span></label><input id="pz-l3" name="l3" maxlength="{L['l3']}" placeholder="Ej. 12 · 06 · 2027" autocomplete="off"></div>
{'<div class="fld"><label for="pz-nota">Algo que debamos saber (opcional)</label><textarea id="pz-nota" name="nota" maxlength="200" placeholder="Ej. Es para el cumpleaños de mi papá"></textarea></div>' if full else ''}</fieldset>
<div class="pz-buy"><div><span class="price" data-pz-price>$1,350 MXN</span><p class="small dim" style="margin:2px 0 0">Te mandamos prueba antes de pintar.</p></div><button class="btn red big" type="submit">Agregar al carrito</button></div><p class="msg err" data-pz-err hidden></p></form>
{quote_form()}</div>'''

def ceramic():
    return f'''<section class="blk cer" id="ceramica" aria-labelledby="h-cer"><div class="wrap"><div class="head c"><p class="badge rv"><i></i>Edición especial · Pintada a mano</p><h2 id="h-cer" class="h2 rv">Obsequia una botella única de cerámica, <em>pintada a mano y con tu propia dedicatoria.</em></h2><p class="intro rv">Escribe su nombre o sube tu logo, gírala y ve cómo queda. Antes de pintar te mandamos una prueba.</p></div>{personalizer()}{cer_gallery()}</div></section>'''

CER_PH = [('dedicatoria', 'Con dedicatoria'), ('familia', 'Para la familia'), ('empresa', 'Con logo de empresa'), ('negra-logo', 'Negra con blanco'), ('blanca-logo', 'Blanca con azul')]

def cer_gallery():
    tiles = ''.join(f'<figure class="cg"><img src="/assets/img/ceramic/t/{n}.webp" alt="Botella de cerámica Los Muertos: {c}" loading="lazy"><figcaption>{c}</figcaption></figure>' for n, c in CER_PH)
    return f'<div class="cgal-h"><h3 class="h3">Así quedan en persona.</h3><p class="dim">Piezas reales que ya entregamos.</p></div><div class="cgal loop" data-ugc>{tiles}</div>'

def trayecto():
    cards = ''.join(f'<li class="sc"><div class="sic">{svg.icon(ic)}</div><span class="num">{i+1:02d}</span><h3>{t}</h3><p>{d}</p></li>' for i, (ic, t, d) in enumerate(STEPS))
    return f'''<section class="blk proc" id="trayecto" aria-labelledby="h-tray"><div class="wrap"><div class="head row"><div><h2 id="h-tray" class="h2 rv">De la tierra <em>a la copa.</em></h2><p class="intro rv">Años de monte para un trago. Así se hace en Oaxaca.</p></div>
<div class="arrows"><button type="button" class="ar-b" data-rail-prev aria-label="Paso anterior">←</button><button type="button" class="ar-b" data-rail-next aria-label="Paso siguiente">→</button></div></div></div>
<div class="rail-wrap"><ol class="rail" data-rail tabindex="0" aria-label="Pasos del proceso">{cards}</ol></div><div class="wrap"><div class="prog"><i data-rail-prog></i></div></div></section>'''

TRUST_EMO = {'lock': ('#2BA6A0', '#16736E'), 'box': ('#F59E1B', '#C2650A'), 'brush': ('#D91E18', '#8E0D0A'), 'chat': ('#7B3FB8', '#4B1F7A')}

def faq():
    qs = ''.join(f'<details><summary>{q}</summary><div class="ans"><p>{a}</p></div></details>' for q, a in FAQ)
    return f'''<section class="blk ayuda" id="ayuda" aria-labelledby="h-ayuda"><div class="wrap"><div class="faq"><div class="fq-l"><h2 id="h-ayuda" class="h2">Preguntas <em>frecuentes.</em></h2><div class="help"><div class="help-m" aria-hidden="true">{svg.maguey('mg')}</div><p class="ht">¿Otra duda?</p><p class="dim small" style="margin:0 0 14px">Pregúntale al asistente, contesta al instante. O escríbenos y te atiende una persona.</p><div class="hb2"><button class="btn red" type="button" data-asst-open>Preguntar al asistente</button><a class="btn sec" data-wa-help href="#" target="_blank" rel="noopener">WhatsApp</a></div></div></div><div class="fq-r">{qs}</div></div></div></section>'''

def trust():
    def tile(ic, t, d):
        c1, c2 = TRUST_EMO.get(ic, ('#D91E18', '#8E0D0A'))
        return f'<li class="tr"><div class="emo" style="--c1:{c1};--c2:{c2}">{svg.icon(ic)}</div><div><h3>{t}</h3><p>{d}</p></div></li>'
    tiles = ''.join(tile(*x) for x in TRUST)
    faq = ''.join(f'<details><summary>{q}</summary><div class="ans"><p>{a}</p></div></details>' for q, a in FAQ)
    return f'''<section class="blk ayuda" id="ayuda" aria-labelledby="h-ayuda"><div class="wrap"><div class="head c withm"><div class="mwrap-l" aria-hidden="true">{svg.mascot('catrin', 'mascot bob')}</div><h2 id="h-ayuda" class="h2 rv">Compra tranquilo.<br><em>Te acompañamos en cada paso.</em></h2></div>
<ul class="trust">{tiles}</ul>
<div class="faq"><div class="fq-l"><h3 class="h3">Preguntas frecuentes</h3><div class="help"><div class="help-m" aria-hidden="true">{svg.maguey('mg')}</div><p class="ht">¿Otra duda?</p><p class="dim small" style="margin:0 0 14px">Pregúntale al asistente, contesta al instante. O escríbenos y te atiende una persona.</p><div class="hb2"><button class="btn red" type="button" data-asst-open>Preguntar al asistente</button><a class="btn sec" data-wa-help href="#" target="_blank" rel="noopener">WhatsApp</a></div></div></div><div class="fq-r">{faq}</div></div></div></section>'''

def socials(cls='soc'):
    out = ''
    for k, n, u in EVYM_SOCIAL:
        if u:
            out += f'<a class="{cls}" href="{u}" target="_blank" rel="noopener" aria-label="{n}">{svg.social(k)}<span>{n}</span></a>'
        else:
            out += f'<a class="{cls} soon" data-soc="{k}" href="#" target="_blank" rel="noopener" aria-label="{n} (próximamente)">{svg.social(k)}<span>{n}<small>Pronto</small></span></a>'
    return out

def evym():
    half = len(NOTES) // 2
    row = lambda ns, cls: f'<div class="mq {cls}"><div>' + ''.join(f'<span class="note">{n}</span>' for n in ns + ns) + '</div></div>'
    return f'''<section class="evym red" id="evym" aria-labelledby="h-evym"><div class="torch"></div><div class="wrap" style="position:relative">
<div class="head c"><span class="badge"><i></i>{EVYM['handle']}</span><h2 id="h-evym" class="h2 rv">Entre Vivos <em>y Muertos.</em></h2><p class="intro rv">El podcast de historias de miedo de México, de las que se cuentan en la sobremesa con la luz apagada.</p>
<div class="socs rv">{socials()}</div></div></div>
<div class="board" aria-hidden="true">{row(NOTES[:half], 'l')}{row(NOTES[half:], 'r')}</div>
<div class="wrap" style="position:relative"><div class="ev">
<article class="evc" data-spot><span class="eic">{svg.social('spotify')}</span><h3>Escuchar</h3><p>Episodios completos y shorts de cada caso.</p></article>
<article class="evc" data-spot><span class="eic">{svg.social('blog')}</span><h3>Leer</h3><p>Cada caso, por escrito, en el blog.</p><div class="lk"><a class="ul" href="https://lavidadeuncreativo.com/entrevivosymuertos" target="_blank" rel="noopener">Abrir el archivo ↗</a></div></article>
<article class="evc hi" data-spot><span class="eic">☾</span><h3>Cuéntanos la tuya</h3><p>La elegida sale en el podcast y gana una botella.</p><div class="lk"><a class="btn pri" href="/expedientes">Participar</a></div></article></div></div></section>'''

def frame(kind, cap):
    if kind.startswith('img:'):
        return svg.photo(kind[4:], cap)
    if kind.startswith('video:'):
        return svg.video(kind[6:])
    if kind == 'photo':
        return f'''<div class="ph"><svg viewBox="0 0 64 64" class="ic" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 20h12l4-6h16l4 6h12v32H8z"/><circle cx="32" cy="35" r="10"/></svg><span class="pl">Foto pendiente</span><span class="pc2">{cap}</span></div>'''
    if kind == 'bottles':
        return f'<div class="duo-b"><div class="b">{svg.bottle2("blanca")}</div><div class="n">{svg.bottle2("negra")}</div></div>'
    return '''<div class="toast"><svg viewBox="0 0 200 160" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><g class="c1"><path d="M58 60h44l-6 56c-1 6-5 10-11 10H75c-6 0-10-4-11-10z"/><path d="M62 80h36" opacity=".5"/></g><g class="c2"><path d="M98 60h44l-6 56c-1 6-5 10-11 10h-10c-6 0-10-4-11-10z"/><path d="M102 80h36" opacity=".5"/></g><g class="spark"><path d="M100 30v-14M86 36l-8-10M114 36l8-10"/></g></svg></div>'''

def story():
    frames = ''.join(f'<div class="fr" data-fr="{i}">{frame(k, c)}</div>' for i, (n, t, d, k, c) in enumerate(STORY))
    chs = ''.join(f'''<article class="ch" data-ch="{i}"><div class="chf">{frame(k, c)}</div><span class="num">{n}</span><h3>{t}</h3><p data-wbs>{d}</p></article>''' for i, (n, t, d, k, c) in enumerate(STORY))
    essay = ''.join(f'<p data-wbw>{p}</p>' for p in ESSAY)
    q, who = STORY_QUOTE
    return f'''<section class="blk story" id="historia" aria-labelledby="h-st"><div class="wrap narrow essay">{essay}
<div class="ecta"><p data-tw>{ESSAY_CTA}</p><a class="btn red big fw" href="#tienda"><b>Pide una botella</b></a></div></div>
<div class="wrap"><div class="head c" style="margin-top:clamp(72px,9vw,120px)"><h2 id="h-st" class="h2">Por qué <em data-tw>Los Muertos.</em></h2></div>
<div class="st"><div class="stick" aria-hidden="true">{frames}</div><div class="chs">{chs}</div></div>
<figure class="quote"><blockquote data-wbw>“{q}”</blockquote><figcaption>{who}</figcaption></figure></div></section>'''

def mapa():
    pins = ''.join(f'<button type="button" class="pin{" l" if x > 60 else ""}" style="left:{x}%;top:{y}%" data-stop="{i}" aria-label="Paso {i+1}: {t}"><b>{svg.icon(ic, 'pic')}</b><span>{i+1}. {t}</span></button>' for i, (ic, t, d, x, y) in enumerate(MAP_STOPS))
    bars = ''.join('<i><b></b></i>' for _ in MAP_STOPS)
    real = {0: 'campo', 1: 'pinas', 2: 'pica', 3: 'tahona', 4: 'fermenta', 5: 'venencia'}
    vis = lambda i, ic: svg.photo(real[i], MAP_STOPS[i][1]) if i in real else f'<div class="ph v">{svg.icon(ic)}<span class="pl">Video pendiente</span></div>'
    slides = ''.join(f'''<div class="sl" data-sl="{i}"{'' if i == 0 else ' hidden'}>{vis(i, ic)}<p class="cap"><span>{d}</span></p></div>''' for i, (ic, t, d, x, y) in enumerate(MAP_STOPS))
    return f'''<section class="blk mapa" id="como" aria-labelledby="h-map"><div class="wrap"><div class="head c"><h2 id="h-map" class="h2 rv">¿Cómo se hace <em>el mezcal?</em></h2><p class="intro rv">Seis pasos, años de campo y mucho trabajo a mano en {PLACE}, Oaxaca. Toca cada punto del maguey.</p></div>
<div class="mgrid rv" data-tour><div class="mwrap">{svg.maguey(MAP_STOPS)}{pins}</div>
<div class="phone" aria-live="polite"><div class="bars">{bars}</div><div class="who"><span class="av">LM</span><span><b>losmuertosmezcal</b><small>{PLACE}</small></span></div>{slides}
<button type="button" class="tap prev" data-tour-prev aria-label="Paso anterior"></button><button type="button" class="tap next" data-tour-next aria-label="Paso siguiente"></button></div></div>
<p class="more-l rv"><a class="btn sec" href="/blog/como-se-hace-el-mezcal">Leer el proceso completo</a></p></div></section>'''

def brindis():
    return '''<section class="blk brin" id="brindis" aria-labelledby="h-br"><div class="wrap"><div class="head c"><h2 id="h-br" class="h2 rv">¿Por quién <em>brindas hoy?</em></h2><p class="intro rv">Escribe un nombre y lo ponemos en la mesa.</p></div>
<form class="bform rv" data-brindis novalidate><div class="seg2" role="radiogroup" aria-label="Por quién brindas"><label><input type="radio" name="m" value="vida" checked><span>Por los que están</span></label><label><input type="radio" name="m" value="muerte"><span>Por los que se fueron</span></label></div>
<div class="brow"><label class="sr" for="br-n">Nombre</label><input id="br-n" name="n" maxlength="28" placeholder="Ej. mi abuela Chela" autocomplete="off"><button class="btn red" type="submit">Brindar</button></div></form>
<div class="wall" data-wall aria-live="polite"></div>
<div class="brcta" data-brcta hidden><p>¿Y si el brindis es de verdad?</p><div class="bb"><button class="btn pri" type="button" data-brcta-add>Agregar al carrito</button><a class="btn sec" data-brcta-ver href="/etiqueta-blanca">Ver la etiqueta</a></div></div>
<p class="small dim" style="text-align:center;margin-top:14px">Tus brindis se guardan solo en este navegador. Nadie más los ve.</p></div></section>'''

def rating(pid=None):
    rs = [r for r in REVIEWS if pid is None or r['pid'] == pid]
    return (sum(r['stars'] for r in rs) / len(rs), len(rs)) if rs else (0, 0)

def rating_line(pid):
    v, n = rating(pid)
    return f'<a class="rline" href="/etiqueta-{pid}#resenas">{svg.stars(v)}<b>{v:.1f}</b><span>{n} reseñas</span></a>' if n else ''

def review_card(r):
    from data import PRODUCTS
    long = len(r['text']) > 220
    return f'''<article class="rc{' long' if long else ''}" data-rp="{r['pid']}">{svg.stars(r['stars'])}<h3>{r['title']}</h3><p class="rt">{r['text']}</p>{'<button type="button" class="more" data-more>Leer completa</button>' if long else ''}
<p class="rw"><b>{r['name']}</b><span>{PRODUCTS[r['pid']]['name']} · {AGAVE[r['pid']][0]}</span>{'<span class="ver">Compra verificada</span>' if r['verified'] else '<span class="ver2">Reseña de cliente</span>'}</p></article>'''

def review_form():
    opts = ''.join(f'<option value="{k}">{v}</option>' for k, v in [('blanca', 'Etiqueta Blanca · Cuishé'), ('negra', 'Etiqueta Negra · Espadín'), ('ceramica', 'Cerámica')])
    st = ''.join(f'<input type="radio" name="stars" id="rs{i}" value="{i}"{" checked" if i == 5 else ""}><label for="rs{i}" aria-label="{i} estrellas">★</label>' for i in range(5, 0, -1))
    return f'''<dialog class="rdlg" data-rev-dialog aria-labelledby="rd-t"><form class="rform" data-rev-form novalidate><input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><div class="rdh"><h3 id="rd-t">Deja tu reseña</h3><button type="button" class="pill" data-rev-close aria-label="Cerrar">×</button></div>
<p class="dim small" style="margin:0 0 14px">La leemos antes de publicarla. Gracias por brindar con nosotros.</p>
<div class="fld"><label for="rv-p">¿Cuál probaste?</label><select id="rv-p" name="pid">{opts}</select></div>
<div class="fld"><label>Calificación</label><div class="rstars">{st}</div></div>
<div class="fld"><label for="rv-n">Tu nombre</label><input id="rv-n" name="name" maxlength="40" required placeholder="Como quieres que aparezca"></div>
<div class="fld"><label for="rv-t">Título</label><input id="rv-t" name="title" maxlength="80" placeholder="Ej. Suave como un abrazo"></div>
<div class="fld"><label for="rv-x">Tu reseña</label><textarea id="rv-x" name="text" maxlength="800" required placeholder="¿Con quién lo brindaste? ¿Qué te pareció?"></textarea></div>
<button class="btn red big" type="submit" style="width:100%">Enviar reseña</button><p class="msg" data-out hidden></p></form></dialog>'''

def reviews():
    v, n = rating()
    dist = {k: sum(1 for r in REVIEWS if r['stars'] == k) for k in range(5, 0, -1)}
    bars = ''.join(f'<li><span>{k}★</span><i><b style="width:{dist[k] / n * 100:.0f}%"></b></i><span>{dist[k]}</span></li>' for k in dist)
    cards = ''.join(review_card(r) for r in REVIEWS)
    tiles = ''.join(f'<figure class="ut{" vid" if t == "video" else ""}">{svg.video(nm) if t == "video" else svg.photo(nm, alt, thumb=True)}</figure>' for t, nm, alt in UGC)
    return f'''<section class="blk rev" id="resenas" aria-labelledby="h-rev"><div class="wrap"><div class="head c"><h2 id="h-rev" class="h2 rv">Lo que dicen <em>los que ya brindaron.</em></h2><p class="intro rv">Reseñas reales de quienes nos han comprado.</p></div>
<div class="rgrid2"><aside class="score"><p class="big">{v:.1f}</p>{svg.stars(v, 'stars lg')}<p class="dim small">{n} reseñas</p><ul class="dist">{bars}</ul><button class="btn pri" type="button" data-rev-open style="width:100%">Deja tu reseña</button></aside>
<div class="rloop-w"><div class="rcards loop" data-ugc>{cards}</div></div></div></div>
<div class="ugc-h wrap"><h3 class="h3">Así se brinda <em>con Los Muertos.</em></h3><p class="dim">Fotos y videos de nuestra gente.</p></div>
<div class="ugc" data-ugc>{tiles}</div>{review_form()}</section>'''

def ofrenda():
    slides = [
        ('negra', '<picture><source media="(max-width:760px)" srcset="/assets/img/ph/cempa-m.webp"><img src="/assets/img/ph/cempa.webp" alt="" loading="lazy" decoding="async"></picture>',
         'Etiqueta Negra · Espadín', 'Que no falte <em>en la ofrenda.</em>', 'Para el altar, para la sobremesa larga y para el brindis por los que ya no están.', '/blog/mezcal-en-la-ofrenda', 'Cómo ponerlo en el altar', 'Honra la muerte'),
        ('blanca', '<img src="/assets/img/ph/cuishe-ban.webp" alt="" loading="lazy" decoding="async">',
         'Etiqueta Blanca · Cuishé', 'Que no falte <em>en la fiesta.</em>', 'Para la boda, el cumpleaños y la emoción de compartir un momento especial.', '/etiqueta-blanca', 'Conocer la Blanca', 'Celebra la vida')]
    bgs = ''.join(f'<div class="ofr-bg{" on" if i == 0 else ""}" data-s="{i}">{pic}</div>' for i, (pid, pic, *_r) in enumerate(slides))
    txt = ''.join(f'''<div class="ofr-t{" on" if i == 0 else ""}" data-s="{i}"{"" if i == 0 else " aria-hidden=\"true\""}><p class="kick">{k}</p><{"h2 id=\"h-ofr\"" if i == 0 else "p class=\"h2x\""}>{h}</{"h2" if i == 0 else "p"}><p>{d}</p>
<div class="bb"><button class="btn pri big" type="button" data-add="{pid}">Agregar · <span data-price="{pid}"></span></button><a class="btn ghost big" href="{u}">{l}</a></div></div>''' for i, (pid, pic, k, h, d, u, l, w) in enumerate(slides))
    dots = ''.join(f'<button type="button" data-go="{i}" aria-label="{w}"{" aria-current=\"true\"" if i == 0 else ""}><span>{w}</span><i><b></b></i></button>' for i, (*_r, w) in enumerate(slides))
    return f'''<section class="ofr" id="ofrenda" aria-labelledby="h-ofr" data-ofr data-zoom><div class="ofr-bgs" aria-hidden="true">{bgs}</div>
<div class="wrap ofr-in"><div class="ofr-ts">{txt}</div><div class="ofr-dots">{dots}</div>
<ul class="ofr-trust">{''.join(f'<li>{svg.icon(ic)}<span><b>{t}</b>{d}</span></li>' for ic, t, d in TRUST if ic != 'brush')}</ul></div></section>'''

PROC = [('campo-l', 'campo', 'El campo', 'Años en el monte', 'El maguey no se cosecha cuando uno quiere, sino cuando la planta está lista: el Espadín tarda alrededor de 6 a 8 años y el Cuishé más.'),
        ('pinas-l', 'pinas', 'La jima', 'El corazón del maguey', 'Con coa y machete se le quitan las pencas hasta dejar el corazón, la piña. Es lo único que se usa para el mezcal.'),
        ('pica-l', 'pica', 'El horno', 'Fuego bajo tierra', 'Las piñas se cuecen varios días en un horno de piedra bajo tierra. Ahí se vuelven dulces y agarran lo ahumado.'),
        ('tahona-l', 'tahona', 'La molienda', 'Piedra y caballo', 'Las piñas cocidas se muelen con la tahona, una rueda de piedra que jala un caballo, para sacarles el jugo y la fibra.'),
        ('fermenta-l', 'fermenta', 'La fermentación', 'Tinas de madera', 'El jugo y la fibra reposan en tinas de madera con agua y fermentan con las levaduras del ambiente.'),
        ('venencia-l', 'venencia', 'La destilación', 'Del alambique a tu copa', 'Se destila con fuego directo y el maestro mezcalero revisa la perla: las burbujitas que dicen si ya está listo.')]

def proceso():
    bgs = ''.join(f'<picture class="pb{" on" if i == 0 else ""}" data-i="{i}"><source media="(max-width:760px)" srcset="/assets/img/ph/{m}.webp"><img src="/assets/img/ph/{d}.webp" alt="{t}: {c}" loading="lazy" decoding="async"></picture>' for i, (d, m, t, c, x) in enumerate(PROC))
    rows = ''.join(f'<li><button type="button" data-pi="{i}"{" aria-current=\"step\"" if i == 0 else ""}><span class="n">0{i+1}</span><span class="t">{t}</span><span class="c">{c}</span></button></li>' for i, (d, m, t, c, x) in enumerate(PROC))
    descs = ''.join(f'<p class="pd{" on" if i == 0 else ""}" data-i="{i}">{x}</p>' for i, (d, m, t, c, x) in enumerate(PROC))
    return f'''<section class="pidx" id="como" aria-labelledby="h-como" data-pidx style="--n:{len(PROC)}"><div class="pidx-st">
<div class="pidx-bg" aria-hidden="true">{bgs}</div>
<div class="wrap pidx-top"><div><p class="kick">{PLACE}, Oaxaca</p><h2 id="h-como">¿Cómo se hace <em>el mezcal?</em></h2></div><div class="pds" aria-live="polite">{descs}</div></div>
<div class="wrap pidx-bot"><ol class="pidx-list">{rows}</ol><a class="btn ghost" href="/blog/como-se-hace-el-mezcal">Leer el proceso completo</a></div>
<div class="pidx-bar" aria-hidden="true"><b></b></div></div></section>'''

BLOG_HOVER = {'como-se-hace-el-mezcal': 'tahona-l', 'espadin-vs-cuishe': 'card-negra', 'como-tomar-mezcal': 'venencia', 'mezcal-en-la-ofrenda': 'catrina-negra',
              'que-es-mezcal-artesanal': 'fermenta-l', 'grados-del-mezcal': 'card-blanca', 'cocteles-con-mezcal': 'coctel-1', 'regalar-mezcal': 'card-cer'}

def blog_card(a, cls='bc'):
    h = BLOG_HOVER.get(a['slug'])
    h2 = f'<img class="h2i" src="/assets/img/ph/t/{h}.webp" alt="" loading="lazy" decoding="async">' if h else ''
    return (f'<a class="{cls}" href="/blog/{a["slug"]}"><span class="bci"><img src="/assets/img/ph/t/{a["img"]}.webp" srcset="/assets/img/ph/t/{a["img"]}.webp 720w, /assets/img/ph/{a["img"]}.webp 1400w" sizes="{'(max-width:760px) 92vw, 60vw' if 'feat' in cls else '(max-width:760px) 80vw, (max-width:1000px) 45vw, 25vw'}" alt="" {'fetchpriority="high"' if 'feat' in cls else 'loading="lazy"'} decoding="async">{h2}</span>'
            f'<span class="bcm"><span class="kick">{a["cat"]} · {a["mins"]} min</span><span class="bct">{a["title"]}</span><span class="bcd">{a["desc"]}</span></span></a>')

def exp_cards():
    from data import EXPEDIENTES
    return ''.join(f'<a class="xc" href="https://lavidadeuncreativo.com/entrevivosymuertos/{sl}" target="_blank" rel="noopener"><span class="xn">Exp. {n}</span><span class="xt">{t}</span><span class="xm">{m}</span><span class="xa">Leer el expediente ↗</span></a>' for n, t, m, sl in EXPEDIENTES)

def blog_strip():
    from blog import A
    pick = [a for a in A if a['slug'] in ('como-se-hace-el-mezcal', 'espadin-vs-cuishe', 'como-tomar-mezcal', 'mezcal-en-la-ofrenda')]
    cards = ''.join(blog_card(a, 'bc') for a in pick)
    return f'''<section class="blk blogs" id="blog" aria-labelledby="h-blog"><div class="wrap"><div class="head row"><div><h2 id="h-blog" class="h2 rv">Del blog. <em>Para saber qué tomas.</em></h2><p class="intro rv">Guías cortas sobre mezcal, magueyes y tradición.</p></div><a class="btn sec" href="/blog">Ver todos</a></div>
<div class="bgrid">{cards}</div>
<a class="xlink" href="https://lavidadeuncreativo.com/entrevivosymuertos" target="_blank" rel="noopener"><span><b>¿Te gustan las historias de miedo?</b> Lee los expedientes de nuestro podcast Entre Vivos y Muertos.</span><span class="xa">Ir al archivo ↗</span></a></div></section>'''

def evym_band():
    from data import EVYM_SOCIAL
    floats = ''.join(f'<span class="fi f{i}">{svg.social(k)}</span>' for i, k in enumerate(['spotify', 'youtube', 'instagram', 'tiktok', 'spotify', 'youtube']))
    btns = ''.join(f'<a class="si" href="{u}" target="_blank" rel="noopener" aria-label="{n}">{svg.social(k)}</a>' for k, n, u in EVYM_SOCIAL if u and k != 'blog')
    return f'''<section class="evym red band" id="evym" aria-labelledby="h-evym"><div class="fis" aria-hidden="true">{floats}</div><div class="wrap evb"><div><span class="badge"><i></i>{EVYM['handle']}</span><h2 id="h-evym" class="h2">Entre Vivos <em>y Muertos.</em></h2><p>Nuestro podcast de historias de miedo de México. La mejor historia del mes gana una botella.</p><div class="sis">{btns}</div></div>
<div class="evb-a"><a class="btn pri big" href="https://lavidadeuncreativo.com/entrevivosymuertos" target="_blank" rel="noopener">Conocer el podcast ↗</a><a class="btn ghost big" href="/expedientes">Cuenta tu historia</a></div></div></section>'''


def kits():
    """Armador de kits: el cliente elige botellas, accesorios y grabado; ve un precio estimado y lo pide por WhatsApp."""
    opt = lambda name, val, label, checked=False, typ='radio': f'<label><input type="{typ}" name="{name}" value="{val}"{" checked" if checked else ""}><span>{label}</span></label>'
    return f'''<section class="blk kits" id="kits" aria-labelledby="h-kits"><div class="wrap"><div class="head c"><p class="badge rv"><i></i>Para regalar</p><h2 id="h-kits" class="h2 rv">Arma tu kit <em>de regalo.</em></h2><p class="intro rv">Elige qué lleva y te decimos al momento cuánto cuesta, aproximadamente.</p></div>
<div class="kb">
<div class="kb-pics"><img src="/assets/img/ph/kit-abierto.webp" srcset="/assets/img/ph/t/kit-abierto.webp 720w, /assets/img/ph/kit-abierto.webp 1000w" sizes="(max-width:760px) 92vw, 45vw" alt="Kit abierto: botella de Espadín, mezcaleros de barro y platito en caja de madera" loading="lazy" decoding="async"><img src="/assets/img/ph/t/kit-caja.webp" alt="Caja de madera grabada con el logo de Los Muertos y Felices Fiestas" loading="lazy" decoding="async"><img src="/assets/img/ph/t/kit-varios.webp" alt="Varios kits armados con botella, mezcaleros y platito" loading="lazy" decoding="async"></div>
<form class="kb-f pz-form" data-kit novalidate>
<fieldset><legend><b>1</b> ¿Cuántas botellas?</legend><div class="sw">{opt('nb', '1', 'Una botella', True)}{opt('nb', '2', 'Dos botellas')}</div></fieldset>
<fieldset><legend><b>2</b> ¿Qué mezcal?</legend><div class="sw" data-b1>{opt('b1', 'espadin', 'Espadín', True)}{opt('b1', 'cuishe', 'Cuishé')}</div>
<div data-b2 hidden><p class="small dim kb-sub">Segunda botella</p><div class="sw">{opt('b2', 'espadin', 'Espadín', True)}{opt('b2', 'cuishe', 'Cuishé')}</div></div></fieldset>
<fieldset><legend><b>3</b> ¿Qué más lleva?</legend><div class="sw">{opt('mezcaleros', '1', 'Par de mezcaleros pintados a mano', True, 'checkbox')}{opt('plato', '1', 'Platito para naranja y sal', True, 'checkbox')}</div></fieldset>
<fieldset><legend><b>4</b> La caja</legend><div class="sw">{opt('grabado', 'logo', 'Grabada con el logo y “Felices Fiestas”', True)}{opt('grabado', 'texto', 'Grabada con tu texto')}</div>
<div class="fld" data-kit-txt hidden><label for="kit-t">Texto para grabar <span class="cnt" data-kit-cnt>0/40</span></label><input id="kit-t" name="texto" maxlength="40" placeholder="Ej. Feliz Navidad, familia Pérez" autocomplete="off"></div></fieldset>
<fieldset><legend><b>5</b> ¿Cuántos kits?</legend><div class="kb-qty"><button type="button" data-kq="-1" aria-label="Menos">−</button><input name="qty" type="number" min="1" max="500" value="1" inputmode="numeric" aria-label="Cantidad de kits"><button type="button" data-kq="1" aria-label="Más">+</button></div></fieldset>
<div class="kb-sum" aria-live="polite"><ul data-kit-lines></ul><div class="kb-tot"><span>Precio estimado por kit</span><b data-kit-each>$0</b></div><div class="kb-tot big" data-kit-allrow hidden><span>Total estimado</span><b data-kit-all>$0</b></div>
<p class="small dim">Es un estimado. Te confirmamos precio final, envío y fecha de entrega por WhatsApp antes de pagar.</p></div>
<button class="btn red big" type="submit">Pedir este kit por WhatsApp</button><p class="msg err" data-kit-err hidden></p>
</form></div></div></section>'''
