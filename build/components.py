"""Piezas que se repiten en todas las páginas."""
import json, os
V = os.environ.get('LM_V', 'dev')
from data import FACTS, SITE, ANNOUNCE, EVYM
import svg

def head(title, desc, path, extra='', og='home'):
    return f'''<!DOCTYPE html><html lang="es-MX" data-theme="vida"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title}</title><meta name="description" content="{desc}"><link rel="canonical" href="{SITE}{path}">
<meta property="og:type" content="website"><meta property="og:locale" content="es_MX"><meta property="og:site_name" content="Los Muertos Mezcal"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{SITE}{path}"><meta property="og:image" content="{SITE}/assets/img/og/{og}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="{title}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{SITE}/assets/img/og/{og}.jpg"><meta name="theme-color" content="#F4F1EC">
<script>try{{var t=sessionStorage.getItem('lm_theme3');if(t)document.documentElement.dataset.theme=t;}}catch(e){{}}</script>
<link rel="icon" href="/assets/img/favicon.svg?v={V}" type="image/svg+xml"><link rel="icon" href="/assets/img/icon-32.png?v={V}" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png?v={V}"><link rel="manifest" href="/manifest.webmanifest"><link rel="alternate" type="text/plain" title="Información para asistentes de IA" href="/llms.txt"><link rel="alternate" type="text/plain" title="Información completa para asistentes de IA" href="/llms-full.txt"><link rel="preload" href="/assets/fonts/instrument-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/assets/css/site.css?v={V}">{extra}</head><body><a class="skip" href="#main">Saltar al contenido</a>'''

def bar():
    items = ''.join(f'<span class="ann-i">{t}</span>' for t in ANNOUNCE)
    return f'<div class="bar" id="bar" role="region" aria-label="Avisos"><div class="ann" data-ann>{items}</div><button type="button" aria-label="Cerrar avisos">×</button></div>'

def header():
    return f'''<header class="hdr"><div class="wrap"><div class="l"><button class="pill" type="button" data-menu aria-expanded="false" aria-controls="menu" aria-label="Menú"><svg width="16" height="8" viewBox="0 0 16 8" aria-hidden="true"><path d="M0 1h16M0 7h10" stroke="currentColor" stroke-width="1.5"/></svg><span class="t">Menú</span></button></div>
<a class="logo" href="/" aria-label="Los Muertos Mezcal, inicio">{svg.logo("lg", "Los Muertos Mezcal")}</a>
<div class="r"><button class="seg" type="button" data-theme-toggle aria-label="Cambiar entre modo oscuro y modo claro"><span class="m">Muerte</span><span class="v">Vida</span></button>
<button class="cartbtn" type="button" data-cart><span class="t">Carrito</span><span class="n" data-count>0</span></button></div></div></header>'''

def menu():
    return f'''<div class="menu" id="menu" aria-label="Menú"><div class="top"><button class="pill" type="button" data-menu-close>Cerrar ×</button><span class="logo">{svg.logo("lg")}</span><span class="sp"></span></div>
<nav><a href="/#tienda"><small>01</small>Las <em>etiquetas</em></a><a href="/ceramica"><small>02</small><em>Cerámica</em> personalizada</a><a href="/#historia"><small>03</small>La <em>historia</em></a><a href="/#como"><small>04</small>Cómo se <em>hace</em></a><a href="https://lavidadeuncreativo.com/entrevivosymuertos" target="_blank" rel="noopener"><small>05</small>Entre Vivos y <em>Muertos</em></a><a href="/blog"><small>06</small>El <em>blog</em></a><a href="/#ayuda"><small>07</small><em>Ayuda</em> y envíos</a></nav>
<div class="mf"><button class="seg" type="button" data-theme-toggle aria-label="Cambiar entre modo oscuro y modo claro"><span class="m">Muerte</span><span class="v">Vida</span></button><span class="mono">Mezcal de Oaxaca</span></div></div>'''

def drawer():
    return '''<div class="scrim" id="scrim"></div><aside class="drawer" id="drawer" aria-label="Carrito"><div class="dh"><span class="mono" style="color:var(--fg)">Tu pedido · <span data-count>0</span></span><button class="pill" type="button" data-close-cart aria-label="Cerrar carrito">×</button></div>
<div class="items"></div><div class="df"><form class="code" data-code-form><label class="sr" for="cd">Código de descuento</label><input id="cd" name="code" placeholder="Código de descuento" autocomplete="off"><button class="btn sec sm" type="submit">Aplicar</button></form>
<div class="disc" data-disc-row hidden><span>Descuento <b data-code-name></b> <button type="button" class="ul small" data-code-rm>quitar</button></span><span data-disc></span></div>
<div class="cpq" data-cpq hidden><label for="cp-in">Código postal de entrega</label><div class="cpq-r"><input id="cp-in" inputmode="numeric" autocomplete="postal-code" maxlength="5" placeholder="Ej. 03100" data-cp><button class="btn sec sm" type="button" data-cp-go>Calcular envío</button></div><p class="cpq-o" data-cp-out aria-live="polite"></p></div>
<div class="disc" data-ship-row hidden><span>Envío</span><span data-ship></span></div>
<div style="display:flex;justify-content:space-between;align-items:baseline"><span class="mono">Total</span><span data-sub class="serif" style="font-size:30px">$0</span></div>
<div class="fship" data-free hidden><p data-free-t></p><i><b data-free-b></b></i></div><p class="dim" style="margin:0;font-size:15px">Envío gratis en compras desde $1,250. Solo para mayores de 18 años.</p><p class="msg err" data-note hidden></p>
<button class="btn pri big" type="button" data-pay>Ir a pagar</button><a class="btn sec big" data-wa href="#" target="_blank" rel="noopener" hidden>Prefiero pedir por WhatsApp</a></div></aside>'''

def loader():
    return '''<div class="ldr" id="ldr" aria-hidden="true"><div class="ldr-in"><p class="ldr-k">Los Muertos · Mezcal artesanal 100% oaxaqueño</p>
<p class="ldr-w"><span>Poquito</span> <span>porque</span> <span>es</span> <em>bendito.</em></p></div><span class="ldr-n" data-ldr-n>00</span><i class="ldr-bar"></i></div>
<script>try{if(/[?&]intro/.test(location.search)){sessionStorage.removeItem('lm_ldr');sessionStorage.removeItem('lm_age_s');localStorage.removeItem('lm_age_until')}if(sessionStorage.getItem('lm_ldr')||matchMedia('(prefers-reduced-motion: reduce)').matches)document.getElementById('ldr').remove()}catch(e){}</script>'''

def gate():
    return f'''<div class="gate" id="gate" hidden role="dialog" aria-modal="true" aria-labelledby="gt"><div class="gcard">{svg.picado(9, 'vida g')}
<p class="badge" style="margin-top:56px"><i></i>Los Muertos · Mezcal de Oaxaca</p><h2 id="gt">Antes de servirte, <em>¿cuándo naciste?</em></h2>
<p class="dim">Aquí se brinda con mezcal. Solo confirmamos que eres mayor de edad; no guardamos tu fecha.</p>
<form class="dob" data-dob novalidate><div class="dobf">
<label><span>Día</span><input name="d" inputmode="numeric" maxlength="2" placeholder="DD" autocomplete="bday-day" required></label>
<label><span>Mes</span><input name="m" inputmode="numeric" maxlength="2" placeholder="MM" autocomplete="bday-month" required></label>
<label class="y"><span>Año</span><input name="y" inputmode="numeric" maxlength="4" placeholder="AAAA" autocomplete="bday-year" required></label></div>
<div class="promo"><p><b>Con tu compra te llevas 10%</b> para la siguiente. Si quieres, deja tu correo y te avisamos de lotes nuevos.</p><label class="sr" for="g-em">Correo (opcional)</label><input id="g-em" type="email" name="email" placeholder="tu@correo.com (opcional)" autocomplete="email"></div>
<label class="rem"><input type="checkbox" name="r"> Recordarme en este dispositivo</label>
<p class="msg err" data-dob-err hidden></p>
<button class="btn pri big" type="submit" data-enter-btn>Entrar</button></form>
<p class="legal-s">El abuso en el consumo de este producto es nocivo para la salud. Prohibida su venta a menores de 18 años.</p></div></div>'''

F2_BAND = ['Por los que estamos', '<em>Por los que se adelantaron</em>', 'Hecho en familia', '<em>100% Oaxaqueño</em>', 'San Dionisio Ocotepec', '<em>Salud por los nuestros</em>']

def footer():
    import sections as _S
    S_SOC = _S.socials('fs')
    ev = ''.join(f'<a class="ul" href="{u}" target="_blank" rel="noopener">{t} ↗</a>' if u else f'<a class="ul" data-cfg-link="{k}" href="#" target="_blank" rel="noopener" hidden>{t} ↗</a>' for t, u, k in EVYM['links'])
    from data import UGC
    tiles = ''.join(f'<figure class="ut{" vid" if t == "video" else ""}">{svg.video(nm) if t == "video" else svg.photo(nm, alt, thumb=True)}</figure>' for t, nm, alt in UGC)
    return f'''<section class="close close2" aria-labelledby="cierre"><div class="cl-t"><p class="kick">Como dicen en Oaxaca</p><h2 id="cierre" class="sign">Para todo mal, mezcal. <em>Para todo bien, también.</em></h2>
<p class="sub">Así se brinda con Los Muertos: fotos y videos de nuestra gente. Déjanos tu correo y te avisamos cuando haya lote nuevo o edición de cerámica.</p>
<form class="nl" data-nl><input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true"><label class="sr" for="nl">Tu correo</label><input id="nl" type="email" name="email" required placeholder="tu@correo.com" autocomplete="email"><button class="btn pri" type="submit">Suscribirme</button></form><p class="msg" data-out hidden style="max-width:520px;margin:12px 0 0"></p></div>
<div class="cl-c" aria-label="Así se brinda con Los Muertos"><div class="ugc" data-ugc>{tiles}</div></div></section>
<footer class="foot f2"><div class="wrap f2-top">
<a class="f2-cta" href="/#tienda"><span class="kick">¿Ya sabes por quién vas a brindar?</span><span class="f2-big">Pide tu botella<i aria-hidden="true">→</i></span></a>
<div class="f2-cols">
<nav aria-label="Tienda"><span class="mono">Tienda</span><a href="/etiqueta-blanca">Etiqueta Blanca</a><a href="/etiqueta-negra">Etiqueta Negra</a><a href="/ceramica">Botella de cerámica</a><a href="/ceramica#cotizar">Paquetes para eventos</a></nav>
<nav aria-label="Ayuda"><span class="mono">Ayuda</span><a href="/envios">Envíos y devoluciones</a><a href="/#ayuda">Preguntas frecuentes</a><button type="button" data-asst-open>Asistente de compra</button><a data-wa-help href="#" target="_blank" rel="noopener">WhatsApp</a></nav>
<nav aria-label="Más"><span class="mono">Más</span><a href="/blog">Blog del mezcal</a><a href="https://lavidadeuncreativo.com/entrevivosymuertos" target="_blank" rel="noopener">Podcast</a><a href="/expedientes">Cuenta tu historia</a><a href="/terminos">Términos</a><a href="/privacidad">Privacidad</a></nav></div></div>
<div class="f2-band" aria-hidden="true"><div class="f2-track">{''.join(f'<span>{t}</span><i>✦</i>' for t in F2_BAND * 2)}</div></div>
<div class="f2-logo"><div class="f2-glow" aria-hidden="true"></div>{svg.logo_blur()}<p class="sr">Los Muertos Mezcal</p></div>
<div class="wrap f2-bot"><span>Mezcal artesanal 100% oaxaqueño, hecho en familia · San Dionisio Ocotepec, Oaxaca.</span><span>El abuso en el consumo de este producto es nocivo para la salud. Prohibida su venta a menores de 18 años.</span><span>© <span data-year>2026</span> Los Muertos Mezcal · <a class="ul" href="/bases">Bases del concurso</a> · <a class="ul" href="/llms.txt">llms.txt</a></span></div>
<details class="facts wrap"><summary><span class="mono">Los Muertos Mezcal en pocas palabras</span><i aria-hidden="true">+</i></summary><dl>{''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in FACTS)}</dl></details></footer>'''

# Muestra el filtro de edad en cuanto llega el HTML, sin esperar a que cargue el JavaScript (la página se siente más rápida).
GATE_NOW = "<script>try{if(!/^\\/gracias(\\.html)?$/.test(location.pathname)&&sessionStorage.getItem('lm_age_s')!=='1'&&!(Number(localStorage.getItem('lm_age_until')||0)>Date.now())){var g=document.getElementById('gate');if(g){g.hidden=false;g.classList.add('show');document.body.style.overflow='hidden';}}}catch(e){}</script>"

SCRIPTS = ''.join(f'<script src="/assets/js/{n}.js?v={V}" defer></script>' for n in ('config', 'core', 'fx', 'shop', 'forms', 'asst'))

def assistant():
    return f'''<div class="asst" data-asst><button class="asst-fab" type="button" data-asst-open aria-expanded="false" aria-controls="asst-p" aria-label="Abrir el asistente de compra">{svg.chat_ic('ci')}<span class="asst-fl">¿Te ayudo a elegir?</span></button>
<div class="asst-bub" role="status"><button type="button" class="asst-bt" data-asst-open>¿Para quién es el mezcal? Te ayudo a elegir en un minuto.</button><button type="button" class="asst-x" aria-label="Cerrar aviso">×</button></div>
<section class="asst-p" id="asst-p" role="dialog" aria-modal="false" aria-labelledby="asst-h" hidden><header><span class="av">{svg.maguey('mg')}<i></i></span><div><p id="asst-h"><b>Asistente de compra</b></p><p class="small dim">Contesta al instante</p></div><button type="button" class="rs" data-asst-reset aria-label="Empezar de nuevo" title="Empezar de nuevo"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10a6 6 0 1 0 2-4.5M4 3v3.5h3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="x" data-asst-close aria-label="Cerrar el asistente">×</button></header>
<div class="asst-log" role="log" aria-live="polite"></div><div class="asst-q"></div>
<form class="asst-in" autocomplete="off"><input type="text" maxlength="300" enterkeyhint="send" placeholder="Pregunta lo que quieras…" aria-label="Escribe tu pregunta"><button type="submit" aria-label="Enviar"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11M11 5l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>
<p class="asst-safe">{svg.icon('lock')}Pago seguro con tarjeta. Nunca vemos sus datos.</p></section></div>'''

def shell(title, desc, body, path='/', show_bar=True, extra='', og='home'):
    return head(title, desc, path, extra, og) + loader() + (bar() if show_bar else '') + header() + f'<main id="main">{body}</main>' + footer() + menu() + drawer() + assistant() + gate() + GATE_NOW + SCRIPTS + '</body></html>'

def ld(o):
    return '<script type="application/ld+json">' + json.dumps(o, ensure_ascii=False) + '</script>'
