"""Minifica CSS y JS ya copiados a site/assets (los originales legibles quedan en /assets). Uso: python3 build/minify.py site"""
import os, sys, rcssmin, rjsmin
root = os.path.join(sys.argv[1] if len(sys.argv) > 1 else 'site', 'assets')
before = after = 0
for d, ext, fn in (('css', '.css', rcssmin.cssmin), ('js', '.js', rjsmin.jsmin)):
    for f in os.listdir(os.path.join(root, d)):
        if not f.endswith(ext): continue
        p = os.path.join(root, d, f); s = open(p, encoding='utf-8').read(); m = fn(s)
        before += len(s.encode()); after += len(m.encode()); open(p, 'w', encoding='utf-8').write(m)
print(f'minificado: {before // 1024} KB -> {after // 1024} KB')
