"""Dibujos de línea fina: diagramas del proceso, botellas y cerámica. Todo en currentColor + acento."""
import math

def D(body, vb='0 0 200 200', label=None):
    a = f'role="img" aria-label="{label}"' if label else 'aria-hidden="true"'
    return f'<svg viewBox="{vb}" {a}>{body}</svg>'
P = 'pathLength="400" class="dl draw"'
G = 'pathLength="400" class="dg draw"'

def d_nace():
    b = '<path d="M20 170 H180" class="dl"/>'
    for i, a in enumerate(range(-70, 71, 14)):
        r = math.radians(a); L = 120 - abs(a) * .55
        b += f'<path {G if a == 0 else P} d="M100 170 Q{100+math.sin(r)*L*.4:.1f} {170-math.cos(r)*L*.6:.1f} {100+math.sin(r)*L:.1f} {170-math.cos(r)*L:.1f}" style="transition-delay:{i*.06}s"/>'
    return D(b, label='Agave naciendo')
def d_crece():
    b = ''.join(f'<circle cx="100" cy="100" r="{r}" {P if i else G} style="transition-delay:{i*.15}s"/>' for i, r in enumerate([14, 30, 46, 62, 78]))
    b += ''.join(f'<path d="M{100+80*math.cos(math.radians(a)):.1f} {100+80*math.sin(math.radians(a)):.1f} L{100+88*math.cos(math.radians(a)):.1f} {100+88*math.sin(math.radians(a)):.1f}" class="dl"/>' for a in range(0, 360, 15))
    return D(b, label='Anillos de crecimiento')
def d_jima():
    b = '<defs><clipPath id="cj"><ellipse cx="100" cy="112" rx="52" ry="58"/></clipPath></defs>'
    b += f'<ellipse cx="100" cy="112" rx="52" ry="58" {G}/>'
    b += '<g clip-path="url(#cj)">' + ''.join(f'<path d="M{x} 40 L{x+120} 190 M{x+120} 40 L{x} 190" class="dl" opacity=".55"/>' for x in range(-40, 140, 16)) + '</g>'
    b += f'<path {P} d="M48 70 Q100 40 152 70"/><path d="M150 40 l30 -22" class="dl"/><circle cx="184" cy="16" r="6" class="dl"/>'
    return D(b, label='Piña de agave')
def d_entierro():
    b = '<path d="M10 80 H190" class="dl"/>' + ''.join(f'<path d="M{x} 80 l-8 8" class="dl" opacity=".5"/>' for x in range(20, 190, 12))
    b += f'<path {G} d="M40 80 A60 60 0 0 0 160 80"/><path {P} d="M56 80 A44 44 0 0 0 144 80"/>'
    b += '<circle cx="100" cy="104" r="20" fill="url(#hg)"/><defs><radialGradient id="hg"><stop offset="0" stop-color="#E9B46A" stop-opacity=".9"/><stop offset="1" stop-color="#E9B46A" stop-opacity="0"/></radialGradient></defs>'
    b += ''.join(f'<path class="dl heat" style="animation-delay:{i*.4}s" d="M{x} 70 q-6 -10 0 -20 q6 -10 0 -20"/>' for i, x in enumerate((82, 100, 118)))
    return D(b, label='Horno bajo tierra')
def d_molienda():
    b = f'<ellipse cx="100" cy="160" rx="84" ry="16" {P}/><path d="M100 40 V160" class="dl"/><path d="M24 70 H176" class="dl"/>'
    b += '<g class="spin"><circle cx="64" cy="118" r="36" class="dg"/>' + ''.join(f'<path d="M64 118 L{64+36*math.cos(math.radians(a)):.1f} {118+36*math.sin(math.radians(a)):.1f}" class="dl" opacity=".6"/>' for a in range(0, 360, 30)) + '</g>'
    return D(b, label='Tahona')
def d_fermenta():
    b = f'<path {P} d="M50 70 H150 L140 180 H60 Z"/>' + ''.join(f'<path d="M{x} 72 L{x+(100-x)*.1:.1f} 178" class="dl" opacity=".35"/>' for x in range(64, 150, 14))
    b += '<ellipse cx="100" cy="70" rx="50" ry="8" class="dg"/>'
    b += ''.join(f'<circle class="dl rise" style="animation-delay:{i*.45}s" cx="{x}" cy="62" r="{r}"/>' for i, (x, r) in enumerate([(80, 4), (96, 6), (112, 3.5), (124, 5), (90, 2.5), (106, 4)]))
    return D(b, label='Tina de fermentación')
def d_espiritu():
    b = f'<path {P} d="M30 176 V140 Q30 108 66 104 Q102 108 102 140 V176 Z"/><path {P} d="M48 104 Q66 66 84 104"/>'
    path = 'M66 72 Q70 36 120 36 Q150 36 150 66 V80 C150 88 170 88 170 96 C170 104 150 104 150 112 C150 120 170 120 170 128 C170 136 150 136 150 144 V156'
    b += f'<path d="{path}" class="dl"/><path d="{path}" class="dg pulse"/>'
    b += '<circle class="dfill fall" cx="150" cy="164" r="3"/><path d="M20 176 H180" class="dl"/>'
    return D(b, label='Alambique')
def d_copa():
    b = f'<path {P} d="M66 60 H134 L126 126 Q100 140 74 126 Z"/><path {G} d="M74 80 H126"/><path d="M20 170 H180" class="dl"/>'
    b += ''.join(f'<circle class="dfill fall" style="animation-delay:{i*.5}s" cx="150" cy="{120+i*4}" r="2.4"/>' for i in range(3))
    b += ''.join(f'<ellipse cx="150" cy="170" rx="{r}" ry="{r/4}" class="dl heat" style="animation-delay:{i*.5}s"/>' for i, r in enumerate((8, 16, 24)))
    return D(b, label='Copita de mezcal')


def bottle(label='blanca', aria=None):
    """Botella en línea limpia. label: 'blanca' o 'negra'."""
    lab = 'lab-b' if label == 'blanca' else 'lab-n'
    ink = 'txt-n' if label == 'blanca' else 'txt-b'
    b = ('<g class="dl"><rect x="96" y="20" width="28" height="32" rx="4"/><path d="M94 52 H126 V60 H94 Z"/>'
         '<path d="M96 60 h28 v52 c0 12 38 24 38 66 v214 c0 10-8 18-18 18 H76 c-10 0-18-8-18-18 V178 c0-42 38-54 38-66 Z"/></g>'
         f'<rect x="66" y="206" width="88" height="152" rx="3" class="{lab}"/>'
         f'<circle cx="110" cy="256" r="20" fill="none" class="{ink}-s" stroke-width="1.5"/><path d="M110 236 a20 20 0 0 1 0 40 Z" class="red-f"/>'
         f'<text x="110" y="306" text-anchor="middle" font-family="Instrument Serif,serif" font-size="14" letter-spacing="1.4" class="{ink}">LOS MUERTOS</text>'
         f'<text x="110" y="322" text-anchor="middle" font-family="Inter Tight,sans-serif" font-size="6.5" letter-spacing="1.6" class="{ink}">ETIQUETA {label.upper()}</text>')
    a = f'role="img" aria-label="{aria}"' if aria else 'aria-hidden="true"'
    return f'<svg viewBox="50 10 120 400" class="bt" {a}>{b}</svg>'

def vessel(aria='Botella de cerámica pintada a mano'):
    """Cerámica: cuerpo redondo con pintura a mano y zona de mensaje (el JS escribe el texto)."""
    b = ('<defs><clipPath id="vc"><path d="M150 70 c-12 0 -14 10 -14 22 v18 c0 14 -70 40 -70 120 c0 70 40 110 84 110 c44 0 84 -40 84 -110 c0 -80 -70 -106 -70 -120 v-18 c0 -12 -2 -22 -14 -22 Z"/></clipPath>'
         '<filter id="brush"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></defs>'
         '<path class="v-body" d="M150 70 c-12 0 -14 10 -14 22 v18 c0 14 -70 40 -70 120 c0 70 40 110 84 110 c44 0 84 -40 84 -110 c0 -80 -70 -106 -70 -120 v-18 c0 -12 -2 -22 -14 -22 Z"/>'
         '<g clip-path="url(#vc)"><path class="v-paint" d="M60 150 Q150 128 240 150" stroke-width="4" fill="none"/><path class="v-paint" d="M60 162 Q150 140 240 162" stroke-width="1.6" fill="none"/>'
         '<path class="v-paint" d="M60 300 Q150 322 240 300" stroke-width="4" fill="none"/>'
         + ''.join(f'<circle class="v-dot" cx="{x}" cy="{312 + (i % 2) * 6}" r="2.6"/>' for i, x in enumerate(range(80, 230, 16))) +
         '<path class="red-f" d="M150 172 a12 12 0 0 1 0 24 Z"/><circle cx="150" cy="184" r="12" fill="none" class="v-line" stroke-width="1.4"/></g>'
         '<rect x="132" y="56" width="36" height="22" rx="4" class="v-cap"/>'
         '<text data-v="l1" x="150" y="232" text-anchor="middle" font-family="Instrument Serif,serif" font-size="26" class="v-txt">Para ti</text>'
         '<text data-v="l2" x="150" y="258" text-anchor="middle" font-family="Instrument Serif,serif" font-style="italic" font-size="15" class="v-txt">con cariño</text>'
         '<text data-v="l3" x="150" y="282" text-anchor="middle" font-family="JetBrains Mono,monospace" font-size="9" letter-spacing="2" class="v-txt">2026</text>')
    return f'<svg viewBox="40 40 220 360" class="vessel" role="img" aria-label="{aria}">{b}</svg>'

def spray(w=320):
    """Trazo de aerosol rojo que se dibuja al aparecer."""
    return (f'<svg class="spray" viewBox="0 0 {w} 24" preserveAspectRatio="none" aria-hidden="true"><defs><filter id="sp" x="-5%" y="-50%" width="110%" height="200%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="5"/><feGaussianBlur stdDeviation=".6"/></filter></defs>'
            f'<path d="M4 15 C{w*.3:.0f} 6 {w*.6:.0f} 20 {w-6} 9" pathLength="400" filter="url(#sp)"/></svg>')

INK = '''<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<filter id="ink" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="1" seed="5" result="s"/><feColorMatrix in="s" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.6 2.1" result="m"/><feComposite in="d" in2="m" operator="in"/></filter>
<filter id="spr" x="-10%" y="-30%" width="120%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3" result="d"/><feGaussianBlur in="d" stdDeviation=".7"/></filter>
</defs></svg>'''

def seal(text='LOS MUERTOS · MEZCAL DE OAXACA · PARA MORIR NACIMOS · ', cls=''):
    """Sello circular de la marca con textura de tinta."""
    return (f'<svg viewBox="0 0 200 200" class="seal {cls}" aria-hidden="true"><g filter="url(#ink)"><defs><path id="sl" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0"/></defs>'
            '<circle cx="100" cy="100" r="96" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="100" cy="100" r="62" fill="none" stroke="currentColor" stroke-width="2"/>'
            f'<text font-family="Archivo,sans-serif" font-weight="800" font-size="15.5" letter-spacing="2.6" fill="currentColor"><textPath href="#sl">{text}</textPath></text>'
            '<circle cx="100" cy="100" r="36" fill="none" stroke="currentColor" stroke-width="3"/><path d="M100 64 a36 36 0 0 1 0 72 Z" fill="#D91E18"/></g></svg>')

def arrow(kind='down', cls=''):
    """Flecha dibujada a mano."""
    paths = {
        'down': 'M10 8 C 40 20, 60 50, 52 92 M38 76 L52 94 L66 74',
        'left': 'M112 18 C 80 8, 40 18, 10 44 M14 24 L8 46 L30 50',
        'right': 'M8 18 C 40 8, 80 18, 110 44 M106 24 L112 46 L90 50',
        'curl': 'M10 60 C 30 10, 90 10, 80 50 C 74 76, 40 70, 60 40 C 74 20, 110 30, 112 60 M100 48 L112 62 L120 46',
    }
    return f'<svg viewBox="0 0 124 100" class="arw {cls}" aria-hidden="true"><path d="{paths[kind]}" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#spr)"/></svg>'

def scribble(cls=''):
    """Óvalo trazado a mano para encerrar algo."""
    return f'<svg viewBox="0 0 300 120" preserveAspectRatio="none" class="scrib {cls}" aria-hidden="true"><path d="M150 14 C 60 10, 8 36, 14 64 C 20 98, 120 112, 200 104 C 270 96, 296 70, 284 44 C 270 14, 190 6, 120 16 C 90 20, 60 28, 48 40" fill="none" stroke="#D91E18" stroke-width="4" stroke-linecap="round" filter="url(#spr)" pathLength="400"/></svg>'

def barcode(caption, cls=''):
    import random
    rnd = random.Random(caption); x = 0; bars = ''
    while x < 220:
        w = rnd.choice([1.2, 1.2, 2.4, 3.6]); bars += f'<rect x="{x:.1f}" y="0" width="{w}" height="46"/>'; x += w + rnd.choice([1.2, 2.4, 1.2])
    return f'<svg viewBox="0 0 224 62" class="bar-c {cls}" aria-hidden="true" fill="currentColor">{bars}<rect x="20" y="40" width="184" height="22" class="bc-bg"/><text x="112" y="57" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="800" font-size="13" letter-spacing="1.5" class="bc-t">{caption}</text></svg>'

# ---- v7 ----
ICONS = {
    'agave': '<path d="M32 54V14M32 54C28 42 20 36 8 34M32 54c4-12 12-18 24-20M32 54C30 40 24 28 14 20M32 54c2-14 8-26 18-34"/><path d="M12 56h40"/>',
    'jima': '<ellipse cx="32" cy="40" rx="17" ry="13"/><path d="M19 33l26 14M19 47l26-14M32 27V12M26 14l6-4 6 4"/>',
    'horno': '<path d="M6 52h52"/><path d="M12 52c0-11 9-18 20-18s20 7 20 18"/><path d="M26 28c-4-5 0-10 4-12 0 5 5 6 5 11M38 26c-3-3 0-7 3-8 0 4 3 5 3 8"/>',
    'tahona': '<circle cx="32" cy="38" r="14"/><circle cx="32" cy="38" r="3"/><path d="M32 24V8M6 52h52M18 38h-8M54 38h-8"/>',
    'tina': '<path d="M12 26h40l-5 28H17z"/><path d="M14 34h36"/><circle cx="26" cy="16" r="3"/><circle cx="37" cy="11" r="2"/><circle cx="33" cy="19" r="1.5"/>',
    'alambique': '<path d="M10 54V36c0-8 6-13 13-13s13 5 13 13v18z"/><path d="M23 23v-7h8l14 0 9 10v20"/><path d="M50 54h8M6 54h34"/>',
    'lock': '<rect x="15" y="28" width="34" height="24" rx="7"/><path d="M22 28v-6a10 10 0 0 1 20 0v6M32 38v5"/>',
    'box': '<path d="M10 22l22-10 22 10v22L32 54 10 44z"/><path d="M10 22l22 10 22-10M32 32v22"/>',
    'brush': '<path d="M42 12l10 10-20 20-10-10z"/><path d="M22 32c-6 0-10 4-10 10 0 4-2 6-4 8 9 0 18-2 18-11"/>',
    'chat': '<path d="M12 16h40v26H30l-11 9v-9h-7z"/><path d="M22 29h2M31 29h2M40 29h2"/>',
}

def icon(name, cls='ic'):
    return f'<svg viewBox="0 0 64 64" class="{cls}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">{ICONS[name]}</svg>'

def picado(n=9, cls=''):
    """Papel picado: banderitas con calado."""
    w = 64; out = []
    for i in range(n):
        x = i * w + 4
        holes = ''.join(f'<circle cx="{x + 14 + (j % 3) * 14}" cy="{22 + (j // 3) * 14}" r="{3.2 if j != 4 else 5}"/>' for j in range(9))
        zig = ' '.join(f'L{x + 56 - k * 7} {66 if k % 2 == 0 else 60}' for k in range(9))
        out.append(f'<g class="fl" style="--d:{i * 0.17:.2f}s"><path d="M{x} 6 H{x + 56} V60 {zig} Z" class="pp-f"/><g class="pp-h">{holes}<path d="M{x+28} 46 l6 6 -6 6 -6 -6z"/></g></g>')
    return f'<svg viewBox="0 0 {n * w + 4} 72" class="picado {cls}" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><path d="M0 6 H{n * w + 4}" class="pp-s"/>{"".join(out)}</svg>'

def bottle2(label='blanca', aria=None):
    """Botella con vidrio, brillo y sombra (v7)."""
    lab = 'lab-b' if label == 'blanca' else 'lab-n'
    ink = 'txt-n' if label == 'blanca' else 'txt-b'
    body = 'M96 60 h28 v52 c0 12 38 24 38 66 v214 c0 10-8 18-18 18 H76 c-10 0-18-8-18-18 V178 c0-42 38-54 38-66 Z'
    b = (f'<ellipse cx="110" cy="414" rx="58" ry="7" class="shd"/>'
         f'<rect x="96" y="20" width="28" height="34" rx="5" class="cap"/><path d="M93 52 H127 V61 H93 Z" class="cap"/>'
         f'<path d="{body}" class="glass"/>'
         f'<rect x="64" y="204" width="92" height="156" rx="6" class="{lab}"/>'
         f'<circle cx="110" cy="256" r="20" fill="none" class="{ink}-s" stroke-width="1.5"/><path d="M110 236 a20 20 0 0 1 0 40 Z" class="red-f"/>'
         f'<text x="110" y="306" text-anchor="middle" font-family="Instrument Serif,serif" font-size="14" letter-spacing="1.4" class="{ink}">LOS MUERTOS</text>'
         f'<text x="110" y="322" text-anchor="middle" font-family="Inter Tight,sans-serif" font-size="6.5" letter-spacing="1.6" class="{ink}">ETIQUETA {label.upper()}</text>'
         f'<text x="110" y="344" text-anchor="middle" font-family="Instrument Serif,serif" font-style="italic" font-size="10" class="{ink}">Para morir nacimos</text>'
         '<path d="M70 190 C70 175 80 166 92 160 V170 C84 176 78 184 78 196 V390 C76 392 72 392 70 388 Z" class="hl"/>')
    a = f'role="img" aria-label="{aria}"' if aria else 'aria-hidden="true"'
    return f'<svg viewBox="40 10 140 414" class="bt2" {a}>{b}</svg>'

def topo_map(stops, place):
    """Mapa trazado a mano (estilizado, no a escala): curvas de nivel, río, camino y ruta del proceso."""
    import math
    W, H = 640, 480
    def blob(cx, cy, r, ph, a1, a2):
        pts = []
        for i in range(73):
            a = i / 72 * math.tau
            rr = r * (1 + a1 * math.sin(3 * a + ph) + a2 * math.sin(5 * a + ph * 1.7))
            pts.append(f'{cx + rr * math.cos(a):.1f},{cy + rr * .72 * math.sin(a):.1f}')
        return 'M' + ' L'.join(pts) + 'Z'
    topo = ''
    for (cx, cy, base, ph, n) in [(150, 150, 26, .4, 6), (470, 340, 22, 1.9, 7), (560, 90, 18, 3.1, 4), (90, 420, 20, 2.4, 4)]:
        for k in range(n):
            topo += f'<path d="{blob(cx, cy, base + k * 21, ph + k * .25, .1 + k * .012, .05)}" class="tp" style="opacity:{.55 - k * .06:.2f}"/>'
    river = '<path class="rv-l" d="M-10 250 C80 230 120 300 210 290 S330 230 380 260 S470 320 520 300 S600 250 660 270"/>'
    road = '<path class="rd" d="M40 470 C120 400 160 330 250 320 S360 340 420 260 S560 200 640 160"/>'
    # pueblo: cuadritos
    town = ''.join(f'<rect x="{222 + (i % 4) * 11 + (i // 4) * 3}" y="{392 + (i // 4) * 11}" width="7" height="7" rx="1.5" class="tw"/>' for i in range(11))
    pts = [(x / 100 * W, y / 100 * H) for (_, _, _, x, y) in stops]
    route = 'M' + ' '.join(f'{x:.0f},{y:.0f}' for x, y in pts)
    return f'''<svg viewBox="0 0 {W} {H}" class="map" aria-hidden="true" fill="none">{topo}{river}{road}{town}
<path d="{route}" class="route"/><path d="{route}" class="route-on" pathLength="100"/>
<text x="214" y="380" class="mlab">{place.upper()}</text><text x="214" y="364" class="msub">Oaxaca, México</text>
<g class="ns" transform="translate(600 430)"><path d="M0 -18 L6 4 L0 0 L-6 4Z"/><text y="18" text-anchor="middle">N</text></g>
<text x="20" y="28" class="msub">Mapa ilustrado · no está a escala</text></svg>'''

# ---- v11: logo real (trazado de la caja), botellas en foto, estrellas ----
import json as _json, os as _os
_L = _json.load(open(_os.path.join(_os.path.dirname(__file__), 'logo.json')))

def logo(cls='lg', label='Los Muertos Mezcal'):
    return f'<svg viewBox="{_L["vb"]}" class="{cls}" role="img" aria-label="{label}"><use href="/assets/img/logo.svg#lm"/></svg>'

def logo_pieces():
    ps = ''.join(f'<path d="{d}"/>' for d in _L['paths'])
    return f'<svg viewBox="{_L["vb"]}" class="glogo" aria-hidden="true"><defs><filter id="gb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter></defs><path class="glow" filter="url(#gb)" fill-rule="evenodd" d="{"".join(_L["paths"])}"/><g class="crisp">{ps}</g></svg>'

def bottle_img(pid, cls='bimg', alt=''):
    a = alt or ('Botella de Mezcal Los Muertos ' + ('Etiqueta Blanca, Cuishé' if pid == 'blanca' else 'Etiqueta Negra, Espadín'))
    return f'<img class="{cls}" src="/assets/img/bottle-{pid}.webp" width="334" height="1154" alt="{a}" decoding="async">'

def photo(name, alt='', cls='cover', lazy=True, thumb=False):
    src = f'/assets/img/ph/t/{name}.webp' if thumb else f'/assets/img/ph/{name}.webp'
    return f'<img class="{cls}" src="{src}" alt="{alt}" {"loading=\"lazy\" " if lazy else ""}decoding="async">'

def video(name, cls='cover'):
    poster = {'mural': 'mural-v.jpg'}.get(name, name + '.jpg')
    return f'<video class="{cls}" data-src="/assets/media/{name}.mp4" data-poster="/assets/media/{poster}" muted loop playsinline preload="none" data-autoplay aria-label="Video"></video>'

def stars(v, cls='stars'):
    out = ''
    for i in range(5):
        f = max(0, min(1, v - i))
        out += f'<i style="--f:{f * 100:.0f}%"></i>'
    return f'<span class="{cls}" role="img" aria-label="{v:.1f} de 5 estrellas">{out}</span>'

ICONS.update({
    'gota': '<path d="M32 8C24 22 16 32 16 40a16 16 0 0 0 32 0c0-8-8-18-16-32z"/><path d="M24 42a8 8 0 0 0 8 8"/>',
    'copa': '<path d="M18 14h28l-4 34a6 6 0 0 1-6 5h-8a6 6 0 0 1-6-5z"/><path d="M20 26h24M26 58h12"/>',
})

def maguey(stops):
    """Maguey en línea (vista lateral) con raíces, piña en corte, gota y copita. Los puntos van encima en HTML."""
    import math
    W, H, gy = 640, 520, 392
    cx = 270
    leaves = []
    specs = [(-78, 250, 34), (-62, 290, 36), (-46, 320, 38), (-30, 330, 38), (-15, 300, 34), (0, 280, 32), (14, 310, 34), (29, 335, 38), (44, 318, 38), (60, 286, 36), (76, 246, 34)]
    for ang, L, w in sorted(specs, key=lambda s: -abs(s[0])):
        L = L * .8
        a = math.radians(ang)
        bx, by = cx + math.sin(a) * 34, gy - 26 + abs(math.sin(a)) * 10
        bend = math.radians(ang * .28)
        dx, dy = math.sin(a), -math.cos(a)
        tx, ty = bx + math.sin(a + bend) * L, by - math.cos(a + bend) * L
        nx, ny = -dy, dx
        c = lambda t, off: (bx + dx * L * t + nx * off, by + dy * L * t + ny * off)
        l1, l2, r1, r2 = c(.38, w * .62), c(.75, w * .22), c(.38, -w * .62), c(.75, -w * .22)
        bl, br = (bx + nx * w / 2, by + ny * w / 2), (bx - nx * w / 2, by - ny * w / 2)
        d = (f'M{bl[0]:.0f} {bl[1]:.0f} C{l1[0]:.0f} {l1[1]:.0f} {l2[0]:.0f} {l2[1]:.0f} {tx:.0f} {ty:.0f} '
             f'C{r2[0]:.0f} {r2[1]:.0f} {r1[0]:.0f} {r1[1]:.0f} {br[0]:.0f} {br[1]:.0f}Z')
        mid = f'M{bx:.0f} {by:.0f} Q{c(.5, 0)[0]:.0f} {c(.5, 0)[1]:.0f} {bx + (tx - bx) * .86:.0f} {by + (ty - by) * .86:.0f}'
        teeth = ''.join(f'<circle cx="{c(t, w * (.5 - t * .42))[0]:.0f}" cy="{c(t, w * (.5 - t * .42))[1]:.0f}" r="1.4" class="th"/>' for t in (.2, .4, .6))
        leaves.append(f'<g class="lf"><path d="{d}"/><path d="{mid}" class="mr"/>{teeth}</g>')
    roots = ''.join(f'<path class="rt" d="M{cx + o} {gy + 18} C{cx + o * 1.6} {gy + 50} {cx + o * 2.4} {gy + 70} {cx + o * 3.2 + k} {gy + 108}"/>' for o, k in [(-34, -10), (-16, 6), (0, 0), (18, -4), (36, 12)])
    pina = (f'<ellipse cx="{cx}" cy="{gy + 2}" rx="78" ry="44" class="pn"/>'
            + ''.join(f'<path class="pnl" d="M{cx - 70 + i * 20} {gy - 30 + abs(i - 3.5) * 4} Q{cx - 62 + i * 18} {gy + 4} {cx - 70 + i * 20} {gy + 38 - abs(i - 3.5) * 4}"/>' for i in range(8)))
    ground = f'<path class="gr" d="M20 {gy} H{W - 20}"/>' + ''.join(f'<path class="gr2" d="M{x} {gy + 8} l10 -6"/>' for x in range(40, W - 40, 46))
    gota = '<path class="dr" d="M566 196 C556 214 548 224 548 234 a18 18 0 0 0 36 0 c0-10-8-20-18-38z"/>'
    copa = '<g class="cp"><path d="M546 344h40l-6 46a8 8 0 0 1-8 7h-12a8 8 0 0 1-8-7z"/><path d="M549 362h34"/></g>'
    pts = [(x / 100 * W, y / 100 * H) for (_, _, _, x, y) in stops]
    route = 'M' + ' '.join(f'{x:.0f},{y:.0f}' for x, y in pts)
    return f'''<svg viewBox="0 0 {W} {H}" class="map mg" aria-hidden="true" fill="none">{roots}{ground}{''.join(leaves)}{pina}{gota}{copa}
<path d="{route}" class="route"/><path d="{route}" class="route-on" pathLength="100"/></svg>'''

SOCIAL = {
    'spotify': '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M7 9.2c3.6-1 7.4-.6 10.4 1.1M7.6 12.3c3-.8 6-.4 8.6 1M8.2 15.2c2.4-.6 4.6-.3 6.6.8" fill="none" stroke="var(--sbg,#D91E18)" stroke-width="1.6" stroke-linecap="round"/>',
    'youtube': '<rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor"/><path d="M10 9l5 3-5 3z" fill="var(--sbg,#D91E18)"/>',
    'instagram': '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/>',
    'tiktok': '<path d="M14 3h3c.3 2 1.6 3.4 4 3.6v3c-1.6 0-3-.5-4-1.2V15a6 6 0 1 1-6-6v3.1A2.9 2.9 0 1 0 14 15z" fill="currentColor"/>',
    'blog': '<path d="M5 3h10l4 4v14H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 11h8M8 15h8M8 7h5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
}

def social(name):
    return f'<svg viewBox="0 0 24 24" class="si" aria-hidden="true">{SOCIAL[name]}</svg>'

# ---------- Mascotas: catrín y catrina estilo emoji 3D (volumen con degradados, brillo y sombra) ----------
def _petals(cx, cy, r, n, rr, colors):
    import math
    out = ''
    for i in range(n):
        a = i / n * math.pi * 2
        out += f'<circle cx="{cx + math.cos(a) * r:.1f}" cy="{cy + math.sin(a) * r:.1f}" r="{rr}" fill="{colors[i % len(colors)]}"/>'
    return out

def _flower(cx, cy, r, c1, c2, uid):
    import math
    pet = ''.join(f'<ellipse cx="{cx + math.cos(i / 8 * math.pi * 2) * r * .55:.1f}" cy="{cy + math.sin(i / 8 * math.pi * 2) * r * .55:.1f}" rx="{r * .52:.1f}" ry="{r * .34:.1f}" transform="rotate({i * 45} {cx + math.cos(i / 8 * math.pi * 2) * r * .55:.1f} {cy + math.sin(i / 8 * math.pi * 2) * r * .55:.1f})" fill="url(#{uid})"/>' for i in range(8))
    return pet + f'<circle cx="{cx}" cy="{cy}" r="{r * .42:.1f}" fill="{c2}"/><circle cx="{cx - r * .12:.1f}" cy="{cy - r * .14:.1f}" r="{r * .14:.1f}" fill="#fff" opacity=".55"/>'

def mascot(kind='catrina', cls='mascot'):
    k = kind
    defs = f'''<defs>
<radialGradient id="{k}-sk" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F4EEE4"/><stop offset=".85" stop-color="#DCD1C2"/><stop offset="1" stop-color="#C7BAA8"/></radialGradient>
<radialGradient id="{k}-ey" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#4A3238"/><stop offset="1" stop-color="#140B0E"/></radialGradient>
<linearGradient id="{k}-hat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3A3A40"/><stop offset=".5" stop-color="#16161A"/><stop offset="1" stop-color="#050506"/></linearGradient>
<radialGradient id="{k}-mg" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#FFD25A"/><stop offset=".6" stop-color="#F59E1B"/><stop offset="1" stop-color="#D9690B"/></radialGradient>
<radialGradient id="{k}-rs" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#FF6B6B"/><stop offset=".6" stop-color="#D91E18"/><stop offset="1" stop-color="#8E0D0A"/></radialGradient>
<filter id="{k}-bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
<filter id="{k}-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#2a1608" flood-opacity=".28"/></filter></defs>'''
    head = 'M100 30C150 30 176 62 176 104C176 132 165 150 152 160L150 178C150 192 139 202 125 202L75 202C61 202 50 192 50 178L48 160C35 150 24 132 24 104C24 62 50 30 100 30Z'
    face = f'''<g filter="url(#{k}-sh)"><path d="{head}" fill="url(#{k}-sk)"/></g>
<ellipse cx="74" cy="64" rx="30" ry="15" fill="#fff" opacity=".85" filter="url(#{k}-bl)" transform="rotate(-18 74 64)"/>
{_petals(72, 110, 31, 10, 5.5, ['#D91E18', '#F59E1B', '#2BA6A0', '#7B3FB8', '#F59E1B'])}{_petals(128, 110, 31, 10, 5.5, ['#F59E1B', '#D91E18', '#7B3FB8', '#2BA6A0', '#D91E18'])}
<ellipse cx="72" cy="110" rx="23" ry="25" fill="url(#{k}-ey)"/><ellipse cx="128" cy="110" rx="23" ry="25" fill="url(#{k}-ey)"/>
<circle cx="64" cy="101" r="5" fill="#fff" opacity=".9"/><circle cx="120" cy="101" r="5" fill="#fff" opacity=".9"/><circle cx="78" cy="118" r="2.4" fill="#fff" opacity=".5"/><circle cx="134" cy="118" r="2.4" fill="#fff" opacity=".5"/>
<path d="M100 138C94 130 84 136 90 146L100 156L110 146C116 136 106 130 100 138Z" fill="url(#{k}-ey)"/>
<path d="M54 142c-8 4-8 14 0 16M146 142c8 4 8 14 0 16" fill="none" stroke="#2BA6A0" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>
<rect x="72" y="166" width="56" height="24" rx="9" fill="#fff" stroke="#D8CDBE" stroke-width="2"/>
<path d="M82 166v24M91.3 166v24M100.6 166v24M110 166v24M119 166v24M72 178h56" stroke="#D8CDBE" stroke-width="2"/>'''
    if kind == 'catrin':
        extra = f'''<path d="M70 158c10-8 22-6 30 0c8-6 20-8 30 0c-6 2-10 8-20 8c-5 0-8-3-10-5c-2 2-5 5-10 5c-10 0-14-6-20-8Z" fill="#1A1418"/>
<g transform="rotate(-8 100 40)"><ellipse cx="100" cy="46" rx="74" ry="13" fill="url(#{k}-hat)"/><path d="M62 46L66 -14C66 -22 134 -22 134 -14L138 46Z" fill="url(#{k}-hat)"/>
<path d="M63.5 28L136.5 28L137.6 44L62.4 44Z" fill="url(#{k}-rs)"/><circle cx="120" cy="34" r="9" fill="url(#{k}-mg)"/>
<path d="M76 -10C78 10 78 20 76 26" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".18"/></g>'''
    else:
        extra = f'''<path d="M78 166c6 4 14 6 22 6s16-2 22-6" fill="none" stroke="#D91E18" stroke-width="3" stroke-linecap="round"/>
{_flower(48, 52, 22, '', '#8E0D0A', k + '-rs')}{_flower(100, 30, 26, '', '#B05A06', k + '-mg')}{_flower(152, 52, 22, '', '#8E0D0A', k + '-rs')}
{_flower(74, 34, 16, '', '#B05A06', k + '-mg')}{_flower(126, 34, 16, '', '#B05A06', k + '-mg')}
<path d="M30 70c-6-10-2-18 8-20M170 70c6-10 2-18-8-20" fill="none" stroke="#2E8B3E" stroke-width="5" stroke-linecap="round"/>
<circle cx="100" cy="84" r="5" fill="#2BA6A0"/><circle cx="88" cy="80" r="3" fill="#D91E18"/><circle cx="112" cy="80" r="3" fill="#D91E18"/>'''
    return f'<svg class="{cls} {kind}" viewBox="0 -30 200 240" role="img" aria-label="{"Catrín" if kind == "catrin" else "Catrina"} de Los Muertos">{defs}{face}{extra}</svg>'

def mark(cls='mk'):
    """Sello de la marca: un círculo mitad vida, mitad muerte. Sustituye a la calavera en el asistente."""
    return f'<svg class="{cls}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 5a15 15 0 0 1 0 30z" fill="var(--gold,#C8A46A)"/></svg>'

def chat_ic(cls='ci'):
    """Burbuja de conversación con tres puntos: se entiende a cualquier edad que es un chat."""
    return f'<svg class="{cls}" viewBox="0 0 28 28" aria-hidden="true"><path d="M14 4.5c6 0 10.5 3.9 10.5 8.8S20 22 14 22c-1.2 0-2.4-.15-3.5-.45L5.2 24l1.3-4.3C4.6 18.1 3.5 15.8 3.5 13.3 3.5 8.4 8 4.5 14 4.5z" fill="currentColor"/><g class="cd" fill="var(--ci-dot,#D7261E)"><circle cx="9.6" cy="13.4" r="1.55"/><circle cx="14" cy="13.4" r="1.55"/><circle cx="18.4" cy="13.4" r="1.55"/></g></svg>'

def maguey(cls='mg'):
    """Maguey de líneas: el origen del mezcal, sin calaveras."""
    return f'<svg class="{cls}" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 27V6"/><path d="M16 27c-1.5-6-5-10.5-10-13"/><path d="M16 27c1.5-6 5-10.5 10-13"/><path d="M16 27c-3-4-7.5-6-12.5-5.5"/><path d="M16 27c3-4 7.5-6 12.5-5.5"/><path d="M16 27c-.8-6.5-3-12-6.5-16"/><path d="M16 27c.8-6.5 3-12 6.5-16"/><path d="M6 28h20"/></svg>'

def logo_blur():
    """Logo del footer en piezas sueltas: cada trazo aparece y se desvanece con desenfoque, en ola de izquierda a derecha.
    Cada pieza es su propio SVG recortado para que el desenfoque sea ligero y funcione en Safari."""
    from svgpathtools import parse_path
    x0, y0, W, H = [float(v) for v in _L['vb'].split()]
    pcs = []
    for d in _L['paths']:
        a, b, c, e = parse_path(d).bbox()
        pcs.append((a, b, c, e, d))
    pcs.sort(key=lambda t: t[0])
    out = []
    for i, (a, b, c, e, d) in enumerate(pcs):
        w, h = b - a, e - c
        out.append(f'<svg class="gp" viewBox="{a:.1f} {c:.1f} {w:.1f} {h:.1f}" style="left:{(a - x0) / W * 100:.3f}%;top:{(c - y0) / H * 100:.3f}%;width:{w / W * 100:.3f}%;--i:{i}" aria-hidden="true"><path d="{d}"/></svg>')
    return f'<div class="gblur" style="aspect-ratio:{W:.0f}/{H:.0f}" data-gblur>{"".join(out)}</div>'
