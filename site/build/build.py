"""Genera todas las páginas del sitio. Uso: python3 build/build.py"""
import os
import svg, sections as S
from components import shell, ld
from data import SITE, PRODUCTS, FAQ

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get('LM_OUT', os.path.join(HERE, '..'))

def home():
    schema = ld([
        {"@context": "https://schema.org", "@type": "Organization", "name": "Los Muertos Mezcal", "url": SITE, "logo": SITE + "/assets/img/favicon.svg", "slogan": "Para morir nacimos", "description": "Mezcal de Oaxaca hecho por familia: Etiqueta Blanca, Etiqueta Negra y cerámica pintada a mano personalizable.", "address": {"@type": "PostalAddress", "addressRegion": "Oaxaca", "addressCountry": "MX"}},
        {"@context": "https://schema.org", "@type": "WebSite", "name": "Los Muertos Mezcal", "url": SITE, "inLanguage": "es-MX"},
        {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in FAQ]}])
    body = S.hero() + S.manifesto() + S.labels() + S.ceramic() + S.trayecto() + S.trust() + S.evym()
    return shell('Los Muertos Mezcal · Etiqueta Blanca, Etiqueta Negra y cerámica personalizada', 'Mezcal de Oaxaca para los dos lados de la vida: Etiqueta Blanca por los que estamos, Etiqueta Negra por los que se adelantaron, y cerámica pintada a mano con tu mensaje.', body, '/', extra=schema)

def product_schema(p, slug):
    return ld({"@context": "https://schema.org", "@type": "Product", "name": f"Mezcal Los Muertos {p['name']}", "brand": {"@type": "Brand", "name": "Los Muertos Mezcal"}, "category": "Mezcal", "description": p['lead'], "countryOfOrigin": "MX", "url": f"{SITE}/{slug}"})

def label_page(pid):
    p = PRODUCTS[pid]; other = 'negra' if pid == 'blanca' else 'blanca'; o = PRODUCTS[other]
    chips = ''.join(f'<span>{m}</span>' for m in p['moments'])
    body = f'''<div class="wrap pp"><div class="vis {pid}">{svg.bottle(p['label'], 'Botella de Los Muertos ' + p['name'])}</div>
<div><a class="small ul dim" href="/#tienda">← Volver a la tienda</a><p class="kick" style="margin:28px 0 0">{p['side']}</p><h1>{p['name']}</h1><p class="hook">{p['hook']}</p>
<p class="ld">{p['lead']}</p><div class="chips">{chips}</div>
<div class="buyrow" style="margin-top:30px"><span class="price" data-price="{pid}"></span><div class="bb"><div class="qty"><button type="button" data-step="-1" data-target="#q" aria-label="Quitar una">−</button><span id="q">1</span><button type="button" data-step="1" data-target="#q" aria-label="Agregar una">+</button></div><button class="btn pri big" type="button" data-add="{pid}" data-qty-from="#q">Agregar al carrito</button></div></div>
<p class="small dim" style="margin-top:12px">Pago seguro con Mercado Pago · Envíos a todo México</p>
<p data-note-cata style="margin-top:22px"></p><div class="specs" data-specs="{pid}"></div>
<h2 class="h3" style="margin:40px 0 8px">Cómo se toma</h2><p class="dim">{p['ritual']}</p>
<div class="xsell"><a class="tile" data-spot href="/etiqueta-{other}"><span class="kick">También</span><span class="t">{o['name']} →</span><span class="dim small">{o['hook']}</span></a><a class="tile" data-spot href="/ceramica"><span class="kick">Edición especial</span><span class="t">Cerámica personalizada →</span><span class="dim small">Pintada a mano, en blanco o negro.</span></a></div></div></div>
<div class="sticky-buy"><span class="serif" style="font-size:24px">{p['short']}</span><button class="btn pri" type="button" data-add="{pid}" data-qty-from="#q">Agregar al carrito</button></div>'''
    return shell(f'{p["name"]} · Los Muertos Mezcal', f'{p["name"]}: {p["hook"]} {p["lead"]}', body, f'/etiqueta-{pid}', show_bar=False, extra=product_schema(p, f'etiqueta-{pid}'))

def ceramic_page():
    p = PRODUCTS['ceramica']
    body = f'''<section class="wrap" style="padding:40px 0 24px" id="personaliza"><a class="small ul dim" href="/#tienda">← Volver a la tienda</a><div class="head" style="margin:24px 0 32px"><p class="kick">Edición especial</p><h1 class="h2">Cerámica pintada a mano</h1><p class="intro">{p['lead']}</p></div>
{S.personalizer(full=True)}</section>
<section class="blk" style="padding-top:48px"><div class="wrap"><ol class="steps three">
<li class="step"><span class="num">01</span><h3>Eliges y escribes</h3><p>Color, nombre, frase y fecha. La vista previa es una guía; quien pinta le da su toque.</p></li>
<li class="step"><span class="num">02</span><h3>Te mandamos una prueba</h3><p>Por WhatsApp, con cómo va a quedar y la fecha de entrega. Si algo no te convence, lo cambiamos.</p></li>
<li class="step"><span class="num">03</span><h3>Se pinta y se envía</h3><p>Se pinta a mano, se empaca bien y sale a tu casa.</p></li></ol>
<div class="help" style="margin-top:32px"><div><p class="ht">¿No sabes qué escribir?</p><p class="dim" style="margin:4px 0 0">Escríbenos y te damos ideas según para quién es.</p></div><a class="btn red" data-wa-help href="#" target="_blank" rel="noopener">Pedir ideas por WhatsApp</a></div></div></section>'''
    return shell('Cerámica pintada a mano personalizada · Los Muertos Mezcal', 'Cerámica pintada a mano en blanco o negro con el nombre, la frase o la fecha que elijas. Te mandamos una prueba por WhatsApp antes de pintar.', body, '/ceramica', show_bar=False, extra=product_schema(p, 'ceramica'))

def expedientes():
    body = open(os.path.join(HERE, 'expedientes_body.html'), encoding='utf-8').read()
    return shell('Expedientes · Cuenta tu historia de miedo · Los Muertos Mezcal', 'Cuéntanos tu historia paranormal. La mejor entra al archivo del podcast Entre Vivos y Muertos y gana una botella de Los Muertos Mezcal.', body, '/expedientes', show_bar=False)

def simple(path, title, inner, desc):
    return shell(f'{title.replace("<em>", "").replace("</em>", "")} · Los Muertos Mezcal', desc, f'<div class="wrap legalp"><h1>{title}</h1>{inner}</div>', path, show_bar=False)

PAGES = {
    'index.html': home, 'etiqueta-blanca.html': lambda: label_page('blanca'), 'etiqueta-negra.html': lambda: label_page('negra'),
    'ceramica.html': ceramic_page, 'expedientes.html': expedientes,
    'gracias.html': lambda: simple('/gracias', 'Gracias, <em>compa.</em>', '<p id="st" style="font-size:20px">Tu pago quedó. Te llega la confirmación a tu correo y te avisamos cuando salga tu pedido. Si pediste cerámica, te escribimos por WhatsApp para confirmar tu mensaje antes de pintarla.</p><p class="it gold" style="font-size:30px">Que el primer trago sea para los que ya no están.</p><p><a class="btn pri big" href="/">Regresar al inicio</a></p><script>var s=new URLSearchParams(location.search).get("status");if(s==="approved"){try{localStorage.removeItem("lm_cart2")}catch(e){}}if(s==="pending")document.getElementById("st").textContent="Tu pago está pendiente. En cuanto Mercado Pago lo confirme, te avisamos.";if(s==="failure")document.getElementById("st").textContent="El pago no pasó. Tu carrito sigue guardado para que lo intentes otra vez.";</script>', 'Confirmación de compra.'),
    'envios.html': lambda: simple('/envios', 'Envíos y <em>devoluciones</em>', '<h2>A dónde enviamos</h2><p data-todo>Zonas y paquetería: por definir con el equipo.</p><h2>Cuánto tarda</h2><p data-todo>Botellas: días hábiles por zona. Cerámica: tiempo de pintado más envío. Por definir.</p><h2>Cuánto cuesta</h2><p data-todo>Tarifas y monto para envío gratis: por definir.</p><h2>Si algo llega roto</h2><p>Mándanos foto por WhatsApp en cuanto lo recibas y lo resolvemos contigo.</p><p data-todo>Plazo para reportarlo y forma de reposición: por definir.</p><p class="dim">Solo vendemos y entregamos a mayores de 18 años. Al recibir te pueden pedir identificación.</p>', 'Envíos y devoluciones de Los Muertos Mezcal.'),
    'privacidad.html': lambda: simple('/privacidad', 'Aviso de <em>privacidad</em>', '<p>Usamos tu nombre, correo, teléfono, dirección y, si pides cerámica, el mensaje que escribes, solo para procesar tus pedidos, hacer envíos, avisarte si ganas el concurso Expedientes y, si te suscribes, mandarte novedades. No vendemos tus datos.</p><p data-todo>Texto completo conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares: lo debe redactar o revisar un abogado antes de publicar.</p>', 'Aviso de privacidad.'),
    'bases.html': lambda: simple('/bases', 'Bases del <em>concurso</em>', '<ol style="line-height:1.9"><li>Participan personas mayores de 18 años con domicilio en México.</li><li>Se participa mandando una historia original desde la página Expedientes.</li><li>Al participar autorizas que tu historia se cuente en el podcast Entre Vivos y Muertos, con o sin tu nombre, como elijas.</li><li data-todo>Organizador, vigencia, criterio de selección, premio y entrega: por definir y revisar con un abogado.</li></ol>', 'Bases del concurso Expedientes.'),
    '404.html': lambda: simple('/404', 'Esta página ya pasó <em>a mejor vida.</em>', '<p class="dim" style="font-size:20px">La buscamos hasta en el panteón y nada.</p><p><a class="btn pri big" href="/">Regresar al inicio</a></p>', 'Página no encontrada.'),
}

if __name__ == '__main__':
    for n, fn in PAGES.items():
        open(os.path.join(OUT, n), 'w', encoding='utf-8').write(fn())
    urls = ['/', '/etiqueta-blanca', '/etiqueta-negra', '/ceramica', '/expedientes', '/envios', '/privacidad', '/bases']
    open(os.path.join(OUT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n')
    open(os.path.join(OUT, 'sitemap.xml'), 'w').write('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + ''.join(f'<url><loc>{SITE}{u}</loc></url>' for u in urls) + '</urlset>')
    open(os.path.join(OUT, 'llms.txt'), 'w', encoding='utf-8').write(f"""# Los Muertos Mezcal
> Mezcal de Oaxaca hecho por familia. Lema: "Para morir nacimos". Etiqueta Blanca: por la vida y los que estamos. Etiqueta Negra: por la muerte y los que ya no están. Cerámica pintada a mano, blanca o negra, personalizable con nombre, frase o fecha.

## Páginas
- [Inicio]({SITE}/)
- [Etiqueta Blanca]({SITE}/etiqueta-blanca)
- [Etiqueta Negra]({SITE}/etiqueta-negra)
- [Cerámica personalizada]({SITE}/ceramica)
- [Expedientes]({SITE}/expedientes): concurso de historias paranormales con el podcast Entre Vivos y Muertos (@entrevivosymuertos666)
- [Envíos]({SITE}/envios)

## Preguntas frecuentes
""" + '\n'.join(f'- {q} {a}' for q, a in FAQ) + '\n')
    print('built', len(PAGES))
