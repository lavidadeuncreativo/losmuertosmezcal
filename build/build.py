"""Genera todas las páginas del sitio. Uso: python3 build/build.py"""
import json, os
import svg, sections as S
from components import shell, ld
from data import SITE, PRODUCTS, FAQ, AGAVE, TAGLINE, REVIEWS, SPECS, NOTES_CATA

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('LM_OUT', os.path.join(HERE, '..'))

def home():
    schema = ld([
        {"@context": "https://schema.org", "@type": "Organization", "name": "Los Muertos Mezcal", "url": SITE, "logo": SITE + "/assets/img/favicon.svg", "slogan": "Por los que ya no están, y por los que un día no estaremos", "description": "Mezcal artesanal 100% oaxaqueño hecho en familia: Etiqueta Blanca (Cuishé), Etiqueta Negra (Espadín) y botella de cerámica pintada a mano con dedicatoria.", "address": {"@type": "PostalAddress", "addressRegion": "Oaxaca", "addressCountry": "MX"}},
        {"@context": "https://schema.org", "@type": "WebSite", "name": "Los Muertos Mezcal", "url": SITE, "inLanguage": "es-MX"},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}])
    body = S.hero() + S.ceramic() + S.manifesto() + S.reviews() + S.tienda() + S.story() + S.proceso() + S.faq() + S.blog_strip() + S.evym_band()
    return shell('Los Muertos Mezcal · Etiqueta Blanca, Etiqueta Negra y cerámica personalizada', 'Mezcal de Oaxaca para los dos lados de la vida: Etiqueta Blanca por los que estamos, Etiqueta Negra por los que se adelantaron, y cerámica pintada a mano con tu mensaje.', body, '/', extra=schema)

def product_schema(p, slug, pid=None):
    from data import REVIEWS
    d = {"@context": "https://schema.org", "@type": "Product", "name": f"Mezcal Los Muertos {p['name']}", "brand": {"@type": "Brand", "name": "Los Muertos Mezcal"}, "category": "Mezcal", "description": p['lead'], "countryOfOrigin": "MX", "url": f"{SITE}/{slug}"}
    img = {'blanca': ('tnd-blanca', 'card-blanca'), 'negra': ('tnd-negra', 'card-negra'), 'ceramica': ('tnd-cer', 'card-cer')}.get(pid)
    if img: d["image"] = [f"{SITE}/assets/img/ph/{n}.webp" for n in img]
    price = {'blanca': 1100, 'negra': 680}.get(pid)
    if price: d["offers"] = {"@type": "Offer", "price": price, "priceCurrency": "MXN", "availability": "https://schema.org/InStock", "url": f"{SITE}/{slug}"}
    if pid == 'ceramica': d["offers"] = {"@type": "AggregateOffer", "lowPrice": 1350, "highPrice": 1750, "offerCount": 2, "priceCurrency": "MXN", "availability": "https://schema.org/InStock", "url": f"{SITE}/{slug}"}
    rs = [r for r in REVIEWS if r['pid'] == pid]
    if rs:
        d["aggregateRating"] = {"@type": "AggregateRating", "ratingValue": round(sum(r['stars'] for r in rs) / len(rs), 1), "reviewCount": len(rs)}
        d["review"] = [{"@type": "Review", "author": {"@type": "Person", "name": r['name']}, "reviewRating": {"@type": "Rating", "ratingValue": r['stars'], "bestRating": 5}, "name": r['title'].strip('“”'), "reviewBody": r['text']} for r in rs]
    return ld(d)

PG = {'blanca': ('catrina-blanca', 'alzada'), 'negra': ('catrina-negra', 'playa')}

def label_page(pid):
    p = PRODUCTS[pid]; other = 'negra' if pid == 'blanca' else 'blanca'; o = PRODUCTS[other]
    chips = ''.join(f'<span>{m}</span>' for m in p['moments'])
    body = f'''<div class="wrap pp"><div class="vis {pid}" data-tilt>{svg.picado(14, 'vida' if pid == 'blanca' else 'muerte')}<div class="tl">{svg.bottle_img(pid)}</div></div>
<div><a class="small ul dim" href="/#tienda">← Volver a la tienda</a><p style="margin:24px 0 10px"><span class="pill2">{AGAVE[pid][0]} · {AGAVE[pid][1]}</span></p><h1>{p['name']}</h1>{S.rating_line(pid)}<p class="hook">{p['hook']}</p><p class="tagl">{TAGLINE}</p>
<div class="chips">{chips}</div>
<div class="buyrow" style="margin-top:30px"><span class="price" data-price="{pid}"></span><div class="bb"><div class="qty"><button type="button" data-step="-1" data-target="#q" aria-label="Quitar una">−</button><span id="q">1</span><button type="button" data-step="1" data-target="#q" aria-label="Agregar una">+</button></div><button class="btn pri big" type="button" data-add="{pid}" data-qty-from="#q">Agregar al carrito</button></div></div>
<p class="small dim" style="margin-top:12px">Pago seguro con tarjeta · Envíos a todo México</p>
<p data-note-cata style="margin-top:22px"><span class="it gold" style="font-size:22px">Notas de cata. </span>{NOTES_CATA}</p><div class="specs" data-specs="{pid}">{''.join(f'<div><span>{a}</span><span>{b}</span></div>' for a, b in SPECS[pid])}</div>
<details class="howto"><summary>Cómo se toma</summary><div class="ans"><p>{p['ritual']}</p></div></details><details class="howto"><summary>Para qué es</summary><div class="ans"><p>{p['lead']}</p></div></details>
<div class="xsell"><a class="tile" data-spot href="/etiqueta-{other}"><span class="kick">También</span><span class="t">{o['name']} →</span><span class="dim small">{o['hook']}</span></a><a class="tile" data-spot href="/ceramica"><span class="kick">Edición especial</span><span class="t">Botella de cerámica personalizada →</span><span class="dim small">Pintada a mano, con dedicatoria.</span></a></div></div></div>
<section class="blk" id="resenas" style="padding-top:0"><div class="wrap"><div class="pgal">{svg.photo(PG[pid][0], 'Mezcal Los Muertos ' + p['name'], 'pg rv')}{svg.photo(PG[pid][1], 'Mezcal Los Muertos ' + p['name'], 'pg rv')}</div>
<div class="head" style="margin:56px 0 24px"><h2 class="h2">Reseñas <em>de {AGAVE[pid][0]}.</em></h2></div><div class="rcards">{''.join(S.review_card(r) for r in REVIEWS if r['pid'] == pid)}</div>
<p style="margin-top:20px"><button class="btn sec" type="button" data-rev-open>Deja tu reseña</button></p></div>{S.review_form()}</section>
<div class="sticky-buy"><span class="serif" style="font-size:24px">{p['short']}</span><button class="btn pri" type="button" data-add="{pid}" data-qty-from="#q">Agregar al carrito</button></div>'''
    return shell(f'{p["name"]} · Los Muertos Mezcal', f'{p["name"]}: {p["hook"]} {p["lead"]}', body, f'/etiqueta-{pid}', show_bar=False, og=pid, extra=product_schema(p, f'etiqueta-{pid}', pid))

def ceramic_page():
    p = PRODUCTS['ceramica']
    body = f'''<section class="wrap" style="padding:40px 0 24px" id="personaliza"><a class="small ul dim" href="/#tienda">← Volver a la tienda</a><div class="head c" style="margin:24px auto 32px"><h1 class="h2">Obsequia una botella única de cerámica, <em>pintada a mano y con tu propia dedicatoria.</em></h1><p class="intro">Pintada a mano: blanca con azul talavera o negra con blanco. Mismo precio, $1,650 MXN.</p></div>
{S.personalizer(full=True)}{S.cer_gallery()}</section>
<section class="blk" style="padding-top:48px"><div class="wrap"><ol class="steps three">
<li class="step"><span class="num">01</span><h3>Escribes</h3><p>Color, nombre, frase y fecha.</p></li>
<li class="step"><span class="num">02</span><h3>Te mandamos prueba</h3><p>Por WhatsApp. No pintamos sin tu sí.</p></li>
<li class="step"><span class="num">03</span><h3>Se pinta y se envía</h3><p>A mano, bien empacada, a tu casa.</p></li></ol>
<div class="help row" style="margin-top:16px"><div><p class="ht">¿No sabes qué escribir?</p><p class="dim small" style="margin:4px 0 0">Te damos ideas según para quién es.</p></div><a class="btn red" data-wa-help href="#" target="_blank" rel="noopener">Pedir ideas por WhatsApp</a></div></div></section>'''
    return shell('Botella de cerámica personalizada · Los Muertos Mezcal', 'Botella de cerámica pintada a mano con dedicatoria: blanca con azul talavera o negra con blanco, con el nombre, la frase o la fecha que elijas. Te mandamos una prueba por WhatsApp antes de pintar.', body, '/ceramica', show_bar=False, og='ceramica', extra=product_schema(p, 'ceramica', 'ceramica'))

def og(img):
    return f'<meta property="og:image" content="{SITE}/assets/img/ph/{img}.webp">'

def podcast_page():
    body = S.evym().replace('class="evym red"', 'class="evym red full"', 1)
    return shell('Entre Vivos y Muertos · El podcast de Los Muertos Mezcal', 'Entre Vivos y Muertos: el podcast de historias de miedo de México. Escúchalo, léelo y cuéntanos la tuya.', body, '/podcast', show_bar=False)

def blog_index():
    from blog import A
    first, rest = A[0], A[1:]
    feat = S.blog_card(first, 'bc feat')
    cards = ''.join(S.blog_card(a, 'bc rv') for a in rest)
    body = f'''<section class="wrap blogi"><div class="head c" style="margin:40px auto 36px"><p class="badge"><i></i>Blog de Los Muertos</p><h1 class="h2">Todo lo que querías saber <em>del mezcal.</em></h1><p class="intro">Cómo se hace, cómo se toma, qué maguey elegir y cómo se pone en la ofrenda. Sin rollo.</p></div>
{feat}<div class="bgrid all">{cards}</div></section>'''
    schema = ld({"@context": "https://schema.org", "@type": "Blog", "name": "Blog de Los Muertos Mezcal", "url": f"{SITE}/blog", "inLanguage": "es-MX",
                 "blogPost": [{"@type": "BlogPosting", "headline": a['title'], "url": f"{SITE}/blog/{a['slug']}", "datePublished": a['date']} for a in A]})
    return shell('Blog · Todo sobre el mezcal · Los Muertos Mezcal', 'Guías cortas sobre mezcal: cómo se hace, cómo tomarlo, Espadín vs. Cuishé, mezcal artesanal, grados, cocteles y mezcal en la ofrenda.', body, '/blog', show_bar=False, og='blog', extra=schema)

def blog_article(a):
    from blog import A
    rel = [x for x in A if x['slug'] != a['slug']][:3]
    body = f'''<article class="post"><header class="wrap narrow ph-h"><a class="small ul dim" href="/blog">← Blog</a><p class="kick" style="margin:22px 0 10px">{a['cat']} · {a['mins']} min de lectura</p><h1>{a['title']}</h1><p class="intro">{a['desc']}</p></header>
<div class="wrap phero"><img src="/assets/img/ph/{a['img']}.webp" srcset="/assets/img/ph/t/{a['img']}.webp 720w, /assets/img/ph/{a['img']}.webp 1400w" sizes="(max-width:760px) 100vw, 1100px" alt="{a['title']}" fetchpriority="high" decoding="async"></div>
<div class="wrap narrow pbody">{a['body']}</div></article>
<section class="blk" style="padding-top:24px"><div class="wrap"><h2 class="h3" style="margin-bottom:18px">Sigue leyendo</h2><div class="bgrid">{''.join(S.blog_card(x) for x in rel)}</div></div></section>'''
    schema = ld([{"@context": "https://schema.org", "@type": "Article", "headline": a['title'], "description": a['desc'], "image": f"{SITE}/assets/img/ph/{a['img']}.webp", "datePublished": a['date'], "dateModified": a['date'], "inLanguage": "es-MX",
                  "author": {"@type": "Organization", "name": "Los Muertos Mezcal"}, "publisher": {"@type": "Organization", "name": "Los Muertos Mezcal", "logo": {"@type": "ImageObject", "url": SITE + "/assets/img/favicon.svg"}}, "mainEntityOfPage": f"{SITE}/blog/{a['slug']}"},
                 {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Inicio", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": "Blog", "item": SITE + "/blog"}, {"@type": "ListItem", "position": 3, "name": a['title']}]}])
    return shell(f"{a['title']} · Los Muertos Mezcal", a['desc'], body, f"/blog/{a['slug']}", show_bar=False, extra=schema, og='b-' + a['slug'])

def expedientes():
    body = open(os.path.join(HERE, 'expedientes_body.html'), encoding='utf-8').read()
    return shell('Expedientes · Cuenta tu historia de miedo · Los Muertos Mezcal', 'Cuéntanos tu historia paranormal. La mejor entra al archivo del podcast Entre Vivos y Muertos y gana una botella de Los Muertos Mezcal.', body, '/expedientes', show_bar=False, og='expedientes')

def simple(path, title, inner, desc):
    return shell(f'{title.replace("<em>", "").replace("</em>", "")} · Los Muertos Mezcal', desc, f'<div class="wrap legalp"><h1>{title}</h1>{inner}</div>', path, show_bar=False)


def bare(title, body, css_js):
    """Páginas internas (panel y seguimiento): sin menú, sin carrito, sin indexar."""
    from components import V
    return f'''<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title}</title><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#F4F1EC">
<link rel="icon" href="/assets/img/favicon.svg?v={V}" type="image/svg+xml"><link rel="stylesheet" href="/assets/css/panel.css?v={V}"></head><body>{body}<script src="/assets/js/{css_js}.js?v={V}" defer></script></body></html>'''

def panel_page():
    """Panel interno: la trastienda de Los Muertos. Barra de abajo estilo iOS, modos Muerte y Vida."""
    ic = {  # íconos de trazo
        'inicio': '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
        'pedidos': '<path d="M5 4h14v16l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 9h6M9 13h6"/>',
        'clientes': '<circle cx="9" cy="8.5" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M15.5 5.6a3 3 0 0 1 0 5.8M17.6 14.2c1.6.6 2.6 2.2 2.9 4.8"/>',
        'ventas': '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.6-.9-1.5-1.3-2.5-1.3-1.5 0-2.5.8-2.5 1.9 0 2.6 5 1.4 5 4 0 1.1-1 1.9-2.5 1.9-1.1 0-2-.4-2.6-1.3M12 6.5v1.7M12 15.8v1.7"/>',
        'inv': '<path d="M10 3h4v4l2 3v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10l2-3z"/><path d="M8 14h8"/>',
        'res': '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>'}
    names = [('inicio', 'Inicio'), ('pedidos', 'Pedidos'), ('clientes', 'Clientes'), ('ventas', 'Ventas'), ('inv', 'Bodega'), ('res', 'Reseñas')]
    cnt = lambda k: f'<b class="cnt" data-cnt="{k}"></b>' if k in ('pedidos', 'clientes', 'res') else ''
    dock = ''.join(f'<button type="button" data-view="{k}" aria-label="{n}" title="{n} ({i + 1})"><svg viewBox="0 0 24 24" aria-hidden="true">{ic[k]}</svg><span>{n}</span>{cnt(k)}</button>' for i, (k, n) in enumerate(names))
    views = ''.join(f'<section id="v-{k}" class="view"{"" if k == "inicio" else " hidden"}></section>' for k, _ in names)
    body = (f'<div class="login" id="login" hidden><form id="lg-f">{svg.logo("lg-l", "Los Muertos Mezcal")}<h1>La trastienda</h1><p class="dim">Pedidos, clientes, ventas e inventario de Los Muertos.</p>'
            '<label class="sr" for="lg-p">Contraseña</label><input id="lg-p" type="password" autocomplete="current-password" placeholder="Contraseña" required>'
            '<button class="btn" type="submit">Entrar</button><p class="msg" id="lg-msg" aria-live="polite"></p></form></div>'
            f'<div id="app" hidden><header class="top" id="top"><div class="in"><a class="brand" href="/panel" aria-label="Inicio del panel">{svg.logo("lg-t", "Los Muertos Mezcal")}</a>'
            '<p class="ttl" id="ttl" aria-hidden="true"></p>'
            '<div class="tools"><button type="button" class="kbtn" id="kopen" aria-label="Buscar pedidos, clientes y acciones"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/></svg><span>Buscar</span><kbd>⌘K</kbd></button>'
            '<div class="seg" id="theme" role="group" aria-label="Modo"><button type="button" data-t="muerte">Muerte</button><button type="button" data-t="vida">Vida</button></div>'
            '<button type="button" class="lnk" id="out">Salir</button></div></div></header>'
            f'<main class="main" id="main">{views}</main>'
            f'<nav class="dock" id="dock" aria-label="Secciones"><span class="lens" aria-hidden="true"></span>{dock}</nav></div>'
            '<div class="scrim" id="scrim"></div><aside class="sheet" id="sheet" aria-label="Detalle" aria-hidden="true"><div class="sh-t"><span class="grab" aria-hidden="true"></span><p id="sh-title"></p><button type="button" id="sh-x" aria-label="Cerrar">Cerrar</button></div><div id="sh-body"></div></aside>'
            '<div class="pal" id="pal" hidden><div class="pal-b" role="dialog" aria-label="Buscar"><input id="pal-q" placeholder="Busca un pedido, cliente o acción" autocomplete="off" aria-label="Buscar"><ul id="pal-l" role="listbox"></ul><p class="pal-h">Enter abre. Esc cierra. Las teclas 1 a 6 cambian de sección.</p></div></div>'
            '<div class="tip" id="tip" role="tooltip"></div><div class="toast" id="toast" role="status" aria-live="polite"></div>')
    return (bare('Panel · Los Muertos Mezcal', body, 'panel').replace('<html lang="es-MX">', '<html lang="es-MX" data-theme="vida">')
            .replace('<head>', '<head><script>try{var t=localStorage.getItem("lm_panel_t");if(t)document.documentElement.dataset.theme=t}catch(e){}</script>', 1))

def pedido_page():
    body = f'<main class="trk-p"><header><a href="/" aria-label="Los Muertos Mezcal">{svg.logo("lg", "Los Muertos Mezcal")}</a></header><div class="trk" id="trk"><p class="dim">Cargando tu pedido…</p></div></main>'
    return bare('Tu pedido · Los Muertos Mezcal', body, 'pedido').replace('<html lang="es-MX">', '<html lang="es-MX" data-theme="vida">')

PAGES = {
    'index.html': home, 'etiqueta-blanca.html': lambda: label_page('blanca'), 'etiqueta-negra.html': lambda: label_page('negra'),
    'ceramica.html': ceramic_page, 'expedientes.html': expedientes, 'blog.html': blog_index,
    'gracias.html': lambda: simple('/gracias', 'Gracias, <em>compa.</em>', '<p id="st" style="font-size:20px">Tu pago quedó. Te llega la confirmación a tu correo y te avisamos cuando salga tu pedido. Si pediste cerámica, te escribimos por WhatsApp para confirmar tu mensaje antes de pintarla.</p><div id="nc" class="ncode" hidden><p class="kick">Tu regalo para la próxima</p><p class="ncode-c"><span data-nc></span><button class="btn" type="button" data-nc-copy>Copiar</button></p><p class="small dim" data-nc-t></p></div><p class="it gold" style="font-size:30px">Que el primer trago sea para los que ya no están.</p><p><a class="btn pri big" href="/">Regresar al inicio</a></p><p id="vo" hidden><a class="btn pri big" target="_blank" rel="noopener">Ver mi ficha de pago OXXO</a></p><script>(function(){var q=new URLSearchParams(location.search),s=q.get("status"),sid=q.get("session_id"),st=document.getElementById("st");var clr=function(){try{localStorage.removeItem("lm_cart2")}catch(e){}};if(s==="approved"&&!sid)clr();if(s==="pending")st.textContent="Tu pago está pendiente. En cuanto se confirme, te avisamos.";if(s==="failure")st.textContent="El pago no pasó. Tu carrito sigue guardado para que lo intentes otra vez.";if(sid&&/^cs_(test|live)_/.test(sid)){fetch("/api/estado",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({session_id:sid})}).then(function(r){return r.json()}).then(function(j){if(j.paid)clr();if(j.paid&&j.next_code&&/^LM-[A-Z0-9]{6}$/.test(j.next_code)){var nc=document.getElementById("nc");nc.querySelector("[data-nc]").textContent=j.next_code;nc.querySelector("[data-nc-t]").textContent="Usa este código en tu próxima compra y te llevas "+(j.next_pct||10)+"% de descuento. Es de un solo uso y queda ligado a tu correo; si lo pierdes, escríbenos por WhatsApp.";nc.querySelector("[data-nc-copy]").onclick=function(){try{navigator.clipboard.writeText(j.next_code);this.textContent="Copiado"}catch(e){}};nc.hidden=false;}else if(!j.pending){st.textContent="No encontramos un pago confirmado con este enlace. Si ya pagaste, revisa tu correo o escríbenos por WhatsApp y lo vemos contigo.";return;}if(j.reference){var p=document.createElement("p");p.className="small dim";p.textContent="Tu número de pedido: "+String(j.reference).replace(/[^A-Z0-9-]/g,"");st.after(p);}if(j.pending){st.textContent="Tu pedido quedó apartado. Paga en cualquier OXXO con tu ficha antes de 3 días; en cuanto se acredite, te avisamos por correo y preparamos tu envío.";if(j.voucher){var v=document.getElementById("vo");v.querySelector("a").href=j.voucher;v.hidden=false;}}}).catch(function(){});}})();</script>', 'Confirmación de compra.'),
    'envios.html': lambda: simple('/envios', 'Envíos y <em>devoluciones</em>', '<form class="ssim" data-ship-sim novalidate><p class="kick">Simulador de envío</p><h2 style="margin-top:6px">¿Cuánto cuesta enviarlo a tu casa?</h2><p class="dim">Escribe tu código postal y elige qué quieres pedir.</p><div class="ssim-r"><label class="sr" for="ss-cp">Código postal</label><input id="ss-cp" name="cp" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="Código postal"><select name="p" aria-label="Producto"><option value="negra:1">1 Etiqueta Negra</option><option value="blanca:1">1 Etiqueta Blanca</option><option value="negra:2">2 Etiquetas Negras</option><option value="ceramica:1">1 Cerámica personalizada</option></select><button class="btn pri" type="submit">Calcular</button></div><p class="ssim-o" data-ss-out aria-live="polite"></p><p class="small dim">Envío gratis en compras desde $1,250. Enviamos por paquetería.</p></form><h2>A dónde enviamos</h2><p>A casi todo México, por paquetería. En algunos estados la paquetería no entrega por seguridad; el simulador te avisa si es tu caso.</p><h2>Cuánto tarda</h2><p>Las botellas salen cuando se confirma tu pago y te mandamos la guía para rastrearlas. La cerámica tarda más: primero aprobamos contigo la prueba y luego se pinta a mano.</p><h2>Cuánto cuesta</h2><p>Gratis en compras desde $1,250. Abajo de eso, depende del estado de destino: usa el simulador de arriba o pon tu código postal en el carrito.</p><h2>Si algo llega roto</h2><p>Mándanos foto por WhatsApp en cuanto lo recibas y lo resolvemos contigo.</p><p class="dim">Solo vendemos y entregamos a mayores de 18 años. Al recibir te pueden pedir identificación.</p>', 'Envíos y devoluciones de Los Muertos Mezcal.'),
    'terminos.html': lambda: simple('/terminos', 'Términos y <em>condiciones</em>', '<p>La tienda losmuertosmezcal.mx la opera Casa Mezcalera Mi Pueblo, S.A. de C.V., con la marca Los Muertos Mezcal.</p><h2>Solo mayores de edad</h2><p>Vendemos y entregamos únicamente a personas de 18 años o más. Al comprar confirmas que lo eres; al recibir te pueden pedir identificación.</p><h2>Precios y pago</h2><p>Los precios están en pesos mexicanos. El pago se hace con tarjeta de crédito o débito en una página segura de Stripe; nosotros no vemos ni guardamos los datos de tu tarjeta.</p><h2>Envíos</h2><p>Enviamos por paquetería. El envío es gratis en compras desde $1,250; abajo de eso, el costo depende del estado y se calcula con tu código postal antes de pagar. Hay zonas donde la paquetería no entrega por seguridad; el sitio te avisa antes de cobrar.</p><h2>Cupón para tu próxima compra</h2><p>Cada compra pagada en línea te da un código de 10% para tu siguiente compra en este sitio. Es de un solo uso, queda ligado a los datos de quien compró, se aplica sobre los productos (no sobre el envío), no se junta con otros códigos y no se cambia por dinero.</p><h2>Cerámica personalizada</h2><p>Antes de pintarla te mandamos una prueba para que la apruebes. Como se hace con tu dedicatoria, una vez aprobada y pintada no se puede cambiar ni cancelar.</p><h2>Cancelaciones</h2><p>Si necesitas cancelar un pedido antes de que salga, escríbenos por WhatsApp y te devolvemos el pago a la misma tarjeta.</p><h2>Si algo llega mal</h2><p>Mándanos una foto por WhatsApp en cuanto lo recibas y lo resolvemos contigo.</p><p class="small dim">El abuso en el consumo de este producto es nocivo para la salud. Última actualización: diciembre de 2026.</p>', 'Términos y condiciones de compra en Los Muertos Mezcal.'),
    'privacidad.html': lambda: simple('/privacidad', 'Aviso de <em>privacidad</em>', '<p>Casa Mezcalera Mi Pueblo, S.A. de C.V., que vende con la marca Los Muertos Mezcal, es responsable de tus datos personales.</p><h2>Qué datos usamos</h2><p>Nombre, correo, teléfono y dirección de entrega; en la cerámica, el mensaje que pides pintar; en cotizaciones, los datos que nos escribes; y, si participas en Expedientes, tu historia.</p><h2>Para qué</h2><p>Para procesar y enviar tus pedidos, confirmar contigo la cerámica antes de pintarla, responder cotizaciones, avisarte si ganas el concurso Expedientes y, solo si te suscribes, mandarte novedades. Puedes dejar de recibirlas cuando quieras.</p><h2>Con quién se comparten</h2><p>Solo con quien lo necesita para cumplir tu pedido: la plataforma de pago (Stripe), que procesa tu tarjeta sin que nosotros veamos sus datos, y la paquetería que entrega. No vendemos tus datos.</p><h2>Tu fecha de nacimiento</h2><p>Solo se usa para confirmar en tu navegador que eres mayor de edad. No la guardamos.</p><h2>Medición del sitio</h2><p>Medimos visitas de forma anónima y sin cookies de rastreo.</p><h2>Tus derechos</h2><p>Puedes pedir acceder, corregir, cancelar u oponerte al uso de tus datos escribiéndonos por WhatsApp. Te respondemos por el mismo medio.</p><p class="small dim">Última actualización: diciembre de 2026.</p>', 'Aviso de privacidad.'),
    'bases.html': lambda: simple('/bases', 'Bases del <em>concurso</em>', '<ol style="line-height:1.9"><li>Participan personas mayores de 18 años con domicilio en México.</li><li>Se participa mandando una historia original desde la página Expedientes.</li><li>Al participar autorizas que tu historia se cuente en el podcast Entre Vivos y Muertos, con o sin tu nombre, como elijas.</li><li>Las fechas de la convocatoria, el premio y la forma de elegir al ganador se anuncian en nuestras redes y en esta página antes de cada edición.</li></ol>', 'Bases del concurso Expedientes.'),
    'panel.html': panel_page, 'pedido.html': pedido_page,
    '404.html': lambda: simple('/404', 'Esta página ya pasó <em>a mejor vida.</em>', '<p class="dim" style="font-size:20px">La buscamos hasta en el panteón y nada.</p><p><a class="btn pri big" href="/">Regresar al inicio</a></p>', 'Página no encontrada.'),
}

if __name__ == '__main__':
    from blog import A as BLOG
    for a in BLOG: PAGES[f"blog/{a['slug']}.html"] = (lambda a=a: blog_article(a))
    os.makedirs(os.path.join(OUT, 'blog'), exist_ok=True)
    for n, fn in PAGES.items():
        open(os.path.join(OUT, n), 'w', encoding='utf-8').write(fn())
    urls = ['/', '/etiqueta-blanca', '/etiqueta-negra', '/ceramica', '/blog'] + [f"/blog/{a['slug']}" for a in BLOG] + ['/expedientes', '/envios', '/terminos', '/privacidad', '/bases']
    open(os.path.join(OUT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /gracias\nDisallow: /panel\nDisallow: /pedido\n\n# Archivos para asistentes de IA\n# {SITE}/llms.txt\n# {SITE}/llms-full.txt\n\nSitemap: {SITE}/sitemap.xml\n')
    open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps({
        "name": "Los Muertos Mezcal", "short_name": "Los Muertos", "lang": "es-MX", "start_url": "/", "scope": "/", "display": "standalone",
        "background_color": "#F4F1EC", "theme_color": "#F4F1EC", "description": "Mezcal artesanal de Oaxaca. Etiqueta Blanca, Etiqueta Negra y cerámica pintada a mano.",
        "icons": [{"src": "/assets/img/icon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/assets/img/icon-512.png", "sizes": "512x512", "type": "image/png"},
                  {"src": "/assets/img/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]}, ensure_ascii=False))
    open(os.path.join(OUT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{SITE}{u}</loc></url>' for u in urls) + '</urlset>')
    from data import FACTS, REVIEWS as RV
    llms = f"""# Los Muertos Mezcal

> Mezcal artesanal 100% oaxaqueño, hecho en familia. "Por los que ya no están, y por los que un día no estaremos." Honramos a la muerte y celebramos la vida. Con mezcal. Con orgullo.

## Datos clave
""" + '\n'.join(f'- **{k}:** {v}' for k, v in FACTS) + f"""

## Productos
- [Etiqueta Blanca, mezcal Cuishé]({SITE}/etiqueta-blanca): Agave Karwinski, 750 ml, 40% Alc. Vol., $1,100 MXN.
- [Etiqueta Negra, mezcal Espadín]({SITE}/etiqueta-negra): Agave Angustifolia, 750 ml, 40% Alc. Vol., $680 MXN.
- [Botella de cerámica personalizada]({SITE}/ceramica): pintada a mano con dedicatoria; con Espadín $1,350 MXN o con Cuishé $1,750 MXN.

## Notas de cata
Mezcal cristalino con aromas ahumados encargados de transmitir elegancia y valentía. Un sabor de textura suave y de peso ligero. Un mezcal con carácter.

## Lo que dicen los clientes
""" + '\n'.join(f'- {r["stars"]}/5, {r["name"]}: "{r["title"].strip("“”")}"' for r in RV) + f"""

## Blog
""" + '\n'.join(f"- [{a['title']}]({SITE}/blog/{a['slug']}): {a['desc']}" for a in BLOG) + f"""

## Más
- [Entre Vivos y Muertos](https://lavidadeuncreativo.com/entrevivosymuertos): el podcast de historias de miedo de México (@entrevivosymuertos666). [Cuenta tu historia]({SITE}/expedientes) y la mejor gana una botella.
- [Botella de cerámica para eventos y empresas]({SITE}/ceramica#cotizar): paquetes de 20, 50, 100 o más botellas con logo o nombres, por cotización.
- [Información completa para asistentes de IA]({SITE}/llms-full.txt)
- [Envíos y devoluciones]({SITE}/envios)

## Preguntas frecuentes
""" + '\n'.join(f'- **{q}** {a}' for q, a in FAQ) + '\n'
    open(os.path.join(OUT, 'llms.txt'), 'w', encoding='utf-8').write(llms)
    # llms-full.txt: todo el contenido en texto plano (artículos completos, reseñas completas, cómo comprar)
    import html as _h, re as _re
    def plain(x):
        x = _re.sub(r'<figure.*?</figure>', '', x, flags=_re.S); x = _re.sub(r'<div class="bcta">.*?</div></div>', '', x, flags=_re.S)
        x = _re.sub(r'<h2>(.*?)</h2>', lambda m: '\n### ' + m.group(1) + '\n', x); x = _re.sub(r'<li>', '- ', x); x = _re.sub(r'</(p|li|ul)>', '\n', x)
        x = _re.sub(r'<[^>]+>', '', x); return _re.sub(r'\n{3,}', '\n\n', _h.unescape(x)).strip()
    full = llms + f"""

## Cómo comprar
1. Elige tu botella: Etiqueta Blanca (Cuishé, $1,100 MXN), Etiqueta Negra (Espadín, $680 MXN) o la botella de cerámica personalizada (con Espadín $1,350 MXN o con Cuishé $1,750 MXN).
2. Agrégala al carrito. Para la cerámica escribe el nombre, una frase y una fecha, o sube tu logo a una tinta.
3. Paga con tarjeta de crédito o débito en la página de pago segura. Ahí mismo pones tu dirección de entrega. La tienda nunca ve los datos de tu tarjeta.
4. Envíos a todo México. Si algo llega roto, se manda una foto por WhatsApp y se resuelve.
5. Para eventos o empresas hay paquetes de botellas de cerámica por cotización en {SITE}/ceramica#cotizar.
En la página hay un asistente de compra (la Catrina) que guía paso a paso.

## Reseñas completas
""" + '\n\n'.join(f'{r["name"]} · {r["stars"]}/5 · {PRODUCTS[r["pid"]]["name"]}\n{r["title"].strip("“”")}\n{r["text"]}' for r in RV) + '\n\n## Artículos del blog completos\n' + '\n\n'.join(f"## {a['title']}\nURL: {SITE}/blog/{a['slug']}\n{a['desc']}\n\n{plain(a['body'])}" for a in BLOG) + '\n'
    open(os.path.join(OUT, 'llms-full.txt'), 'w', encoding='utf-8').write(full)
    print('built', len(PAGES))
