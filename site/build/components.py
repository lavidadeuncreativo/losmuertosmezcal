"""Piezas que se repiten en todas las páginas."""
import json, os
V = os.environ.get('LM_V', 'dev')
from data import SITE, ANNOUNCE, EVYM
import svg

def head(title, desc, path, extra=''):
    return f'''<!DOCTYPE html><html lang="es-MX" data-theme="muerte"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{SITE}{path}">
<meta property="og:type" content="website"><meta property="og:locale" content="es_MX"><meta property="og:site_name" content="Los Muertos Mezcal"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{SITE}{path}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0A0A0A">
<script>try{{var t=localStorage.getItem('lm_theme');if(t)document.documentElement.dataset.theme=t;}}catch(e){{}}</script>
<link rel="icon" href="/assets/img/favicon.svg" type="image/svg+xml"><link rel="preload" href="/assets/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/css/site.css?v={V}">{extra}</head><body><a class="skip" href="#main">Saltar al contenido</a>'''

def bar():
    items = ''.join(f'<span class="ann-i">{t}</span>' for t in ANNOUNCE)
    return f'<div class="bar" id="bar" role="region" aria-label="Avisos"><div class="ann" data-ann>{items}</div><button type="button" aria-label="Cerrar avisos">×</button></div>'

def header():
    return '''<header class="hdr"><div class="wrap"><div class="l"><button class="pill" type="button" data-menu aria-expanded="false" aria-controls="menu"><svg width="16" height="8" viewBox="0 0 16 8" aria-hidden="true"><path d="M0 1h16M0 7h10" stroke="currentColor" stroke-width="1.5"/></svg><span class="t">Menú</span></button></div>
<a class="logo" href="/" aria-label="Los Muertos Mezcal, inicio">Los Muertos</a>
<div class="r"><button class="seg" type="button" data-theme-toggle aria-label="Cambiar entre modo oscuro y modo claro"><span class="m">Muerte</span><span class="v">Vida</span></button>
<button class="cartbtn" type="button" data-cart aria-label="Abrir carrito"><span class="t">Carrito</span><span class="n" data-count>0</span></button></div></div></header>'''

def menu():
    return '''<div class="menu" id="menu" aria-label="Menú"><div class="top"><button class="pill" type="button" data-menu-close>Cerrar ×</button><span class="logo">Los Muertos</span><span class="sp"></span></div>
<nav><a href="/#tienda"><small>01</small>Las <em>etiquetas</em></a><a href="/ceramica"><small>02</small><em>Cerámica</em> personalizada</a><a href="/#historia"><small>03</small>La <em>historia</em></a><a href="/#evym"><small>04</small>Entre Vivos y <em>Muertos</em></a><a href="/#ayuda"><small>05</small><em>Ayuda</em> y envíos</a></nav>
<div class="mf"><button class="seg" type="button" data-theme-toggle aria-label="Cambiar entre modo oscuro y modo claro"><span class="m">Muerte</span><span class="v">Vida</span></button><span class="mono">Mezcal de Oaxaca</span></div></div>'''

def drawer():
    return '''<div class="scrim" id="scrim"></div><aside class="drawer" id="drawer" aria-label="Carrito"><div class="dh"><span class="mono" style="color:var(--fg)">Tu pedido · <span data-count>0</span></span><button class="pill" type="button" data-close-cart aria-label="Cerrar carrito">×</button></div>
<div class="items"></div><div class="df"><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="mono">Subtotal</span><span data-sub class="serif" style="font-size:30px">$0</span></div>
<p class="dim" style="margin:0;font-size:15px">El envío se calcula al pagar. Solo para mayores de 18 años.</p><p class="msg err" data-note hidden></p>
<button class="btn pri big" type="button" data-pay>Pagar con Mercado Pago</button><a class="btn sec big" data-wa href="#" target="_blank" rel="noopener" hidden>Prefiero pedir por WhatsApp</a></div></aside>'''

def gate():
    return '''<div class="gate" id="gate" hidden role="dialog" aria-modal="true" aria-labelledby="gt"><div><p class="kick">Los Muertos · Mezcal de Oaxaca</p><h2 id="gt">¿Eres mayor de <em>18 años?</em></h2><p class="dim" style="max-width:420px;margin:0 auto">Para entrar necesitas tener la edad legal para comprar alcohol.</p>
<div class="opts"><button class="btn pri big" type="button" data-age-yes>Sí, entrar</button><button class="btn sec big" type="button" data-age-no>No</button></div><p class="mono" style="margin-top:36px">El abuso en el consumo de este producto es nocivo para la salud</p></div></div>'''

def footer():
    ev = ''.join(f'<a class="ul" href="{u}" target="_blank" rel="noopener">{t} ↗</a>' if u else f'<a class="ul" data-cfg-link="{k}" href="#" target="_blank" rel="noopener" hidden>{t} ↗</a>' for t, u, k in EVYM['links'])
    return f'''<section class="close" aria-labelledby="cierre"><div class="wrap narrow"><p class="kick">Como dicen en Oaxaca</p><h2 id="cierre" class="sign">Pa' todo mal, mezcal. <em>Pa' todo bien, también.</em></h2>
<p class="sub">Te avisamos cuando haya lote nuevo o edición de cerámica, con 10% en tu primera compra.</p>
<form class="nl" data-nl><label class="sr" for="nl">Tu correo</label><input id="nl" type="email" name="email" required placeholder="tu@correo.com" autocomplete="email"><button class="btn pri" type="submit">Suscribirme</button></form><p class="msg" data-out hidden style="max-width:520px;margin:12px auto 0"></p></div></section>
<footer class="foot"><div class="wrap"><div class="cols"><div><span class="logo" style="padding:0;font-size:20px">Los Muertos</span><p class="dim" style="margin:12px 0 0;max-width:340px">Mezcal de Oaxaca hecho por familia. Etiqueta Blanca, Etiqueta Negra y cerámica pintada a mano.</p>
<a class="btn sec" data-wa-help href="#" target="_blank" rel="noopener" style="margin-top:20px">Escríbenos por WhatsApp</a></div>
<nav aria-label="Tienda"><span class="mono">Tienda</span><a class="ul" href="/etiqueta-blanca">Etiqueta Blanca</a><a class="ul" href="/etiqueta-negra">Etiqueta Negra</a><a class="ul" href="/ceramica">Cerámica personalizada</a></nav>
<nav aria-label="Ayuda"><span class="mono">Ayuda</span><a class="ul" href="/envios">Envíos y devoluciones</a><a class="ul" href="/#ayuda">Preguntas frecuentes</a><a class="ul" href="/privacidad">Aviso de privacidad</a><a class="ul" href="/bases">Bases del concurso</a></nav>
<nav aria-label="Entre Vivos y Muertos"><span class="mono">Entre Vivos y Muertos</span>{ev}<a class="ul" href="/expedientes">Cuenta tu historia</a></nav></div>
<div class="legal"><span>El abuso en el consumo de este producto es nocivo para la salud · Prohibida su venta a menores de 18 años</span><span>© <span data-year>2026</span> Los Muertos Mezcal · Oaxaca, México</span></div></div></footer>'''

SCRIPTS = ''.join(f'<script src="/assets/js/{n}.js?v={V}" defer></script>' for n in ('config', 'core', 'fx', 'shop', 'forms'))

def shell(title, desc, body, path='/', show_bar=True, extra=''):
    return head(title, desc, path, extra) + (bar() if show_bar else '') + header() + f'<main id="main">{body}</main>' + footer() + menu() + drawer() + gate() + SCRIPTS + '</body></html>'

def ld(o):
    return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False) + '</script>'
