"""Genera las imágenes para compartir en redes (1200x630 JPG). Uso: python3 build/og.py"""
import io, os, sys
from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(R, 'build'))
from blog import A as ARTICLES

def ttf(name):
    f = TTFont(os.path.join(R, 'assets/fonts', name)); f.flavor = None; b = io.BytesIO(); f.save(b); b.seek(0); return b

SERIF = ttf('instrument-serif-latin-400-normal.woff2').getvalue()
SERIF_I = ttf('instrument-serif-latin-400-italic.woff2').getvalue()
SANS = ttf('inter-tight-latin-500-normal.woff2').getvalue()
font = lambda data, size: ImageFont.truetype(io.BytesIO(data), size)

def cover(img, W=1200, H=630, fy=.45):
    s = max(W / img.width, H / img.height); im = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    x = (im.width - W) // 2; y = int((im.height - H) * fy); return im.crop((x, y, x + W, y + H))

def make(out, photo, title, italic='', kick='Los Muertos Mezcal', fy=.45):
    im = cover(Image.open(os.path.join(R, 'assets/img/ph', photo + '.webp')).convert('RGB'), fy=fy)
    g = Image.new('L', (1, 630)); [g.putpixel((0, y), int(235 * max(0, (y - 170) / 460) ** 1.25)) for y in range(630)]
    shade = Image.new('RGB', im.size, (12, 11, 13)); im = Image.composite(shade, im, g.resize(im.size))
    d = ImageDraw.Draw(im)
    size = 74
    while True:
        f1, f2 = font(SERIF, size), font(SERIF_I, size)
        lines = []  # (texto, fuente)
        if italic and d.textlength(title + ' ' + italic, font=f1) <= 1076:
            lines = [[(title + ' ', f1), (italic, f2)]]
        else:
            for txt, f in ((title, f1), (italic, f2)):
                cur = ''
                for wd in txt.split():
                    t = (cur + ' ' + wd).strip()
                    if d.textlength(t, font=f) > 1076 and cur: lines.append([(cur, f)]); cur = wd
                    else: cur = t
                if cur: lines.append([(cur, f)])
        if len(lines) <= 2 or size <= 54: break
        size -= 6
    y0 = 566 - size * .95 * len(lines)
    d.text((64, y0 - 44), kick.upper(), font=font(SANS, 22), fill=(232, 200, 140))
    for i, parts in enumerate(lines):
        x = 62
        for txt, f in parts:
            d.text((x, y0 + i * size * .95), txt, font=f, fill=(244, 241, 236)); x += d.textlength(txt, font=f)
    im.save(os.path.join(R, 'assets/img/og', out + '.jpg'), 'JPEG', quality=84, optimize=True, progressive=True)

if __name__ == '__main__':
    make('home', 'catrinas', 'Por los que estamos,', 'por los que se adelantaron.', fy=.08)
    make('negra', 'card-negra', 'Etiqueta Negra.', 'Espadín de Oaxaca.', kick='Los Muertos Mezcal · 750 ml · 40%')
    make('blanca', 'card-blanca', 'Etiqueta Blanca.', 'Cuishé de Oaxaca.', kick='Los Muertos Mezcal · 750 ml · 40%')
    make('ceramica', 'card-cer', 'Cerámica pintada a mano,', 'con tu dedicatoria.', kick='Los Muertos Mezcal · Botella personalizada')
    make('blog', 'pinas', 'Todo sobre el mezcal.', 'Guías cortas.', kick='Los Muertos Mezcal · Blog')
    make('expedientes', 'mural-bn', 'Cuéntanos tu historia', 'de miedo.', kick='Entre Vivos y Muertos')
    for a in ARTICLES:
        t = a['title']; make('b-' + a['slug'], a['img'], t, '', kick='Los Muertos Mezcal · Blog')
    print('ok', len(os.listdir(os.path.join(R, 'assets/img/og'))))
