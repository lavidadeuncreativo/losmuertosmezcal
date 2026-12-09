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
